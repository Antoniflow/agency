# Masters a render for the page: two-pass loudnorm to -16 LUFS (true peak -1.5 dB), picture copied untouched.
# python3 tools/master.py out/agency_raw.mp4 ../site/media/agency.mp4
import json, re, subprocess, sys
src, dst = sys.argv[1], sys.argv[2]
target = "I=-16:TP=-1.5:LRA=11"
first = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"loudnorm={target}:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
m = json.loads(re.findall(r"\{[^{}]*\}", first)[-1])
second = (f"loudnorm={target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", second, "-ar", "48000", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart", dst], check=True)
check = subprocess.run(["ffmpeg", "-hide_banner", "-i", dst, "-af", f"loudnorm={target}:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
print(dst, "measured", json.loads(re.findall(r"\{[^{}]*\}", check)[-1])["input_i"], "LUFS")
