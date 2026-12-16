// The launch page's side of the demos: the tabs, the controls, the hint and the readout. Each scene runs in its own
// frame (demos/stage.html?demo=<id>&embed=1), on a clock of its own, so pausing a scene never freezes this page.
// build.mjs writes this file to demos/host.js with META filled in from src/meta.ts. No framework, no dependency.
(function () {
  var META = /*META*/ null;
  var root = document.getElementById("demos");
  if (!root || !META) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var byId = {};
  META.demos.forEach(function (m) { byId[m.id] = m; });

  // Tabs: arrows, Home and End move between them; the chosen one shows its panel.
  var tabs = [].slice.call(root.querySelectorAll('[role="tab"]'));
  function choose(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    cards.forEach(function (c) { c.check(); });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { choose(t, false); });
    t.addEventListener("keydown", function (e) {
      var j = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
      if (j === null) return;
      e.preventDefault();
      choose(tabs[(j + tabs.length) % tabs.length], true);
    });
  });

  var cards = [].slice.call(root.querySelectorAll(".demo-card[data-demo]")).map(card);

  function card(el) {
    var m = byId[el.getAttribute("data-demo")];
    var box = el.querySelector("[data-stage]");
    var readout = el.querySelector("[data-readout]");
    var stepEl = el.querySelector("[data-step]");
    var bar = el.querySelector("[data-bar]");
    var playBtn = el.querySelector('[data-act="play"]');
    var frame = null, ready = false, seen = false, userPaused = false, autoPaused = false;
    var st = { t: 0, step: 0, playing: false, ended: false };
    var marks = m.beats.map(function (b) { return b.at / 1000; });
    var dur = m.duration / 1000;

    if (still) {
      // Reduced motion: the scene opens on its last frame; Back and Next show each step as a still, nothing plays
      playBtn.hidden = true;
      show({ t: dur, step: m.beats.length - 1, playing: false, ended: true });
    }

    function size() {
      if (!frame) return;
      var cw = box.clientWidth;
      var compact = cw < META.compactBelow;
      var d = compact ? META.compact : META.wide;
      var w = Math.floor(compact ? Math.min(cw, 460) : Math.min(cw, d.width * 1.15));
      frame.style.width = w + "px";
      frame.style.height = Math.round((d.height * w) / d.width) + "px";
    }

    function load() {
      if (frame) return;
      frame = document.createElement("iframe");
      frame.title = m.label;
      frame.setAttribute("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.src = "demos/stage.html?demo=" + m.id + "&embed=1";
      box.appendChild(frame);
      size();
    }

    function send(msg) {
      if (frame && frame.contentWindow && ready) { msg.agd = "cmd"; frame.contentWindow.postMessage(msg, "*"); }
    }

    function show(s) {
      st = s;
      readout.textContent = m.beats[Math.min(s.step, m.beats.length - 1)].readout;
      stepEl.textContent = s.step + 1 + " / " + m.beats.length;
      bar.style.setProperty("--at", Math.min(1, s.t / dur).toFixed(4));
      playBtn.textContent = s.playing ? "Pause" : s.ended ? "Replay" : "Play";
      playBtn.setAttribute("aria-label", s.playing ? "Pause the demo" : s.ended ? "Replay the demo" : "Play the demo");
    }

    function visible() {
      var panel = el.closest("[role=tabpanel]");
      if (panel && panel.hidden) return false;
      var r = el.getBoundingClientRect();
      var h = window.innerHeight || document.documentElement.clientHeight;
      return r.bottom > h * 0.25 && r.top < h * 0.75 && r.width > 0;
    }

    function check() {
      if (still) { if (visible() || seen) { seen = true; load(); } return; }
      var near = el.closest("[role=tabpanel]").hidden ? false : el.getBoundingClientRect().top < (window.innerHeight || 800) * 2;
      if (near) load();
      if (!ready) return;
      if (visible()) {
        if (!seen) { seen = true; send({ cmd: "play" }); }
        else if (autoPaused && !userPaused) { autoPaused = false; send({ cmd: "play" }); }
      } else if (st.playing) {
        autoPaused = true;
        send({ cmd: "pause" });
      }
    }

    // A step: from the start of step i to just before the next, then it holds on step i
    function step(i) {
      i = Math.max(0, Math.min(marks.length - 1, i));
      userPaused = false;
      seen = true;
      var end = i + 1 < marks.length ? marks[i + 1] - 0.05 : dur;
      if (still) send({ cmd: "seek", t: end });
      else send({ cmd: "step", t: marks[i], until: end });
    }

    el.querySelector(".demo-ctl").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      var act = b.getAttribute("data-act");
      seen = true;
      if (act === "play") {
        if (st.playing) { userPaused = true; send({ cmd: "pause" }); }
        else { userPaused = false; autoPaused = false; send({ cmd: st.ended ? "replay" : "play" }); }
      } else if (act === "next") {
        step(st.ended ? marks.length - 1 : st.step + 1);
      } else if (act === "back") {
        step(!still && st.t - marks[st.step] > 0.8 && !st.ended ? st.step : st.step - 1);
      }
    });

    window.addEventListener("message", function (e) {
      if (!frame || e.source !== frame.contentWindow || !e.data || e.data.agd !== "state") return;
      var first = !ready;
      ready = true;
      show(e.data);
      if (first) check();
    });

    window.addEventListener("resize", size);
    return { check: check };
  }

  var queued = false;
  function checkAll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; cards.forEach(function (c) { c.check(); }); });
  }
  window.addEventListener("scroll", checkAll, { passive: true });
  window.addEventListener("resize", checkAll);
  checkAll();
})();
