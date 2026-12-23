"""Cobra banner, all from OneLaser's official film "Meet the COBRA" (F1ZJvoeANgk): the machine, making, finished pieces."""
import subprocess, imageio_ffmpeg, concurrent.futures as cf, sys
FF = imageio_ffmpeg.get_ffmpeg_exe()
# start, length, desktop crop top (1920x827), phone crop left, top (691x885)
SHOTS = [
    (169.0, 3.4, None, 0, 0),   # the host and the whole Cobra 10
    (2.05, 2.1, 120, 850, 96),     # the head over a sheet on the bed
    (104.0, 1.45, 130, 430, 96),   # bed, head and lid
    (140.8, 1.4, 120, 520, 96),    # the touch screen
    (8.0, 1.7, 100, 560, 96),      # engraving names on leatherette
    (23.82, 1.05, 130, 500, 96),   # engraving a patch
    (25.0, 1.0, 130, 540, 96),
    (124.12, 3.9, 130, 420, 96),   # finished park patches: on phones whole ones, below the headline
]
LOW = {0: (1350, 490), 7: (1230, 510)}  # phone shots that stand whole below the headline, on the dark of the banner: crop width, left
def part(k, i):
    s, d, top, px, py = SHOTS[i]
    if k == "phone" and i in LOW:
        vf = ("setpts=PTS-STARTPTS,fps=30,crop=%d:980:%d:0,scale=750:-2:flags=lanczos,setsar=1,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*pow(min(1,Y/90),1.3)'[s];"
              "color=c=0x14191c:s=750x960:r=30[bg];[bg][s]overlay=0:H-h:shortest=1,setsar=1") % LOW[i]
    elif k == "phone":
        vf = f"crop=691:885:{px}:{py},scale=750:960:flags=lanczos,setsar=1"
    elif top is None:  # only the empty wall left of the host is drawn wider: the headline stands on it, clear of her
        vf = ("crop=1680:980:240:0,scale=1512:882:flags=lanczos,setsar=1,split[a][b];[a]crop=130:882:0:0,scale=780:882:flags=bicubic,gblur=sigma=14:sigmaV=0.6,noise=alls=5:allf=t[l];"
              "[b]crop=1382:882:130:0[r];[l][r]hstack,crop=2048:882:0:0,setsar=1")
    else:
        vf = f"crop=1920:827:0:{top},scale=2048:882:flags=lanczos,setsar=1"
    out = f"p_{k}_{i}.mp4"
    subprocess.run([FF, "-v", "error", "-y", "-ss", str(s), "-t", str(d), "-i", "src.mp4", "-an", "-filter_complex", f"[0:v]{vf},fps=30,format=yuv420p[v]", "-map", "[v]", "-c:v", "libx264", "-crf", "12", "-preset", "fast", out], check=True)
    return out
def film(k, rate):
    with cf.ThreadPoolExecutor(3) as e: parts = list(e.map(lambda i: part(k, i), range(len(SHOTS))))
    open(f"{k}.txt", "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{k}.txt", "-an", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20", "-maxrate", rate, "-bufsize", "8M", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"os26-hero-cobra-v4-{k}.mp4"], check=True)
film("desktop", "4500k"); film("phone", "1800k")
# the buy pages: the film itself, with sound, without its last card (a monthly price of the launch); and ten silent seconds for the small capsule
END = 218.8
if "film" in sys.argv:
    a = subprocess.Popen([FF, "-v", "error", "-y", "-i", "src.mp4", "-t", str(END), "-vf", f"fade=t=out:st={END-0.5}:d=0.5", "-af", f"afade=t=out:st={END-0.6}:d=0.6", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "os26-gallery-cobra-official.mp4"])
    b = subprocess.Popen([FF, "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "desktop.txt", "-t", "16", "-an", "-vf", "crop=1568:882:480:0,scale=480:270:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "os26-gallery-cobra-chip.mp4"])
    if any([p.wait() for p in (a, b)]): sys.exit('ffmpeg failed')
