"""Cobra banner, all from OneLaser's official film "Meet the COBRA" (F1ZJvoeANgk): the machine, making, finished pieces."""
import subprocess, imageio_ffmpeg, concurrent.futures as cf, sys
FF = imageio_ffmpeg.get_ffmpeg_exe()
# start, length, desktop crop top (1920x827), phone crop left, top (691x885)
SHOTS = [
    (169.0, 3.4, None, 524, 96),   # the host and the whole Cobra 10
    (2.05, 2.1, 120, 850, 96),     # the head over a sheet on the bed
    (104.0, 1.45, 130, 430, 96),   # bed, head and lid
    (140.8, 1.4, 120, 520, 96),    # the touch screen
    (8.0, 1.7, 100, 560, 96),      # engraving names on leatherette
    (23.82, 1.05, 130, 500, 96),   # engraving a patch
    (25.0, 1.0, 130, 540, 96),
    (124.12, 3.9, 130, 420, 96),   # finished park patches
]
def part(k, i):
    s, d, top, px, py = SHOTS[i]
    if k == "phone":
        vf = f"crop=691:885:{px}:{py},scale=750:960:flags=lanczos,setsar=1"
    elif top is None:  # the wall left of the host is drawn 128 px wider: "COBRA" is whole and she stands clear of the headline's start
        vf = "crop=1920:882:0:104,split[a][b];[a]crop=500:882:0:0,scale=628:882:flags=lanczos[l];[b]crop=1420:882:500:0[r];[l][r]hstack,setsar=1"
    else:
        vf = f"crop=1920:827:0:{top},scale=2048:882:flags=lanczos,setsar=1"
    out = f"p_{k}_{i}.mp4"
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(s), "-t", str(d), "-i", "src.mp4", "-an", "-filter_complex", f"[0:v]{vf},fps=30,format=yuv420p[v]", "-map", "[v]", "-c:v", "libx264", "-crf", "12", "-preset", "fast", out], check=True)
    return out
def film(k, rate):
    with cf.ThreadPoolExecutor(3) as e: parts = list(e.map(lambda i: part(k, i), range(len(SHOTS))))
    open(f"{k}.txt", "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{k}.txt", "-an", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20", "-maxrate", rate, "-bufsize", "8M", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"os26-hero-cobra-v2-{k}.mp4"], check=True)
film("desktop", "4500k"); film("phone", "1800k")
# the buy pages: the film itself, with sound, without its last card (a monthly price of the launch); and ten silent seconds for the small capsule
END = 218.8
if "film" in sys.argv:
    a = subprocess.Popen([FF, "-v", "error", "-y", "-i", "src.mp4", "-t", str(END), "-vf", f"fade=t=out:st={END-0.5}:d=0.5", "-af", f"afade=t=out:st={END-0.6}:d=0.6", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "os26-gallery-cobra-official.mp4"])
    b = subprocess.Popen([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "desktop.txt", "-t", "16", "-an", "-vf", "crop=1568:882:480:0,scale=480:270:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "os26-gallery-cobra-chip.mp4"])
    assert a.wait() == 0 and b.wait() == 0
