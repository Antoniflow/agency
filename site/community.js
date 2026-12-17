// The forum (GitHub Discussions shown through giscus), the waitlist form and the copy buttons of the home page.
(function () {
  // Copy buttons on the install steps.
  document.querySelectorAll(".onboard pre").forEach(function (pre) {
    var b = document.createElement("button"); b.type = "button"; b.className = "copy"; b.textContent = "Copy";
    b.addEventListener("click", function () {
      var text = pre.innerText.split("\n").filter(function (l) { return l.trim() && l.trim().charAt(0) !== "#"; }).join("\n");
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () {
        b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1600);
      }, function () { b.textContent = "Select and copy"; });
    });
    pre.parentNode.insertBefore(b, pre);
  });

  // The forum: one thread per tab, loaded when the forum comes near the screen. Without its ids, the forum box stays
  // hidden and the cards above still lead to the proposal page.
  var forum = document.getElementById("forum");
  if (forum) {
    var repoId = forum.getAttribute("data-repo-id"), catId = forum.getAttribute("data-category-id");
    var tabs = forum.querySelectorAll("[data-term]"), slot = forum.querySelector(".giscus"), loaded = false, current = tabs[0];
    if (!repoId || !catId) {
      forum.hidden = true;
      document.querySelectorAll("[data-forum-tab]").forEach(function (a) { a.setAttribute("href", "improve"); });
    } else {
      var load = function (tab) {
        current = tab; loaded = true;
        tabs.forEach(function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
        slot.innerHTML = "";
        var s = document.createElement("script"); s.src = "https://giscus.app/client.js"; s.async = true; s.crossOrigin = "anonymous";
        var a = { repo: forum.getAttribute("data-repo"), "repo-id": repoId, category: forum.getAttribute("data-category"),
          "category-id": catId, mapping: "specific", term: tab.getAttribute("data-term"), strict: "1", "reactions-enabled": "1",
          "emit-metadata": "0", "input-position": "top", theme: "light", lang: "en" };
        Object.keys(a).forEach(function (k) { s.setAttribute("data-" + k, a[k]); });
        slot.appendChild(s);
      };
      tabs.forEach(function (t) { t.addEventListener("click", function () { load(t); }); });
      document.querySelectorAll("[data-forum-tab]").forEach(function (a) {
        a.addEventListener("click", function () {
          var t = forum.querySelector('[data-tab="' + a.getAttribute("data-forum-tab") + '"]');
          if (t && (t !== current || !loaded)) load(t);
        });
      });
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); if (!loaded) load(current); } }, { rootMargin: "400px" });
        io.observe(forum);
      } else { load(current); }
    }
  }

  // The waitlist.
  var form = document.querySelector(".join-form");
  if (form) {
    var status = form.querySelector(".join-status"), btn = form.querySelector("button[type=submit]");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = form.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { status.textContent = "That e-mail does not look right."; form.email.focus(); return; }
      btn.disabled = true; status.textContent = "Joining...";
      fetch(form.getAttribute("action"), { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, building: form.building.value.trim(), company: form.company.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (r) {
          if (r.ok) { form.classList.add("done"); status.textContent = "You are on the list. Welcome in."; form.reset(); }
          else { status.textContent = r.j.error || "Something went wrong. Try again in a moment."; }
        }, function () { status.textContent = "Something went wrong. Try again in a moment."; })
        .then(function () { btn.disabled = false; });
    });
  }
})();
