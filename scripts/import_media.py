import os, shutil, subprocess, sys
from pathlib import Path

SRC = Path("D:/英语期末考试/英语视听说Unit1-4听力素材")
ROOT = Path("D:/orca/工作区/英语期末复习/英语期末复习小程序")
AUDIO = ROOT / "assets/audio"
VIDEO = ROOT / "assets/video"
AUDIO.mkdir(parents=True, exist_ok=True)
VIDEO.mkdir(parents=True, exist_ok=True)

AUDIO_MAP = [
    ("1-1 How to apologize - Listening and understanding-1.mp3", "u1-1-lu1.mp3"),
    ("1-1 How to apologize - Listening and understanding-2.mp3", "u1-1-lu2.mp3"),
    ("1-2 Making new friends - Listening and understanding-1.mp3", "u1-2-lu1.mp3"),
    ("1-2 Making new friends - Listening and understanding-2.mp3", "u1-2-lu2.mp3"),
    ("1-3 Family relationship.mp3", "u1-3.mp3"),
    ("2-1 Genetically modified food.mp3", "u2-1.mp3"),
    ("2-2 Truth about organic food labels.mp3", "u2-2.mp3"),
    ("2-3 Meat or not – Four types of vegetarians.mp3", "u2-3.mp3"),
    ("3-1 Technology at the Winter Olympics.mp3", "u3-1.mp3"),
    ("3-2 Epidemic of cheating in sports.mp3", "u3-2.mp3"),
    ("3-3 Sports that haven't made it into the Olympics - Listening and understanding-1.mp3", "u3-3-lu1.mp3"),
    ("3-3 Sports that haven't made it into the Olympics - Listening and understanding-2.mp3", "u3-3-lu2.mp3"),
    ("4-1 What is mass media.mp3", "u4-1.mp3"),
    ("4-2 Social media users are happier and more engaged.mp3", "u4-2.mp3"),
    ("4-3 The era of we-media.mp3", "u4-3.mp3"),
]
VIDEO_MAP = [
    ("1-4 My long-distance relationship story.mp4", "u1-4.mp4"),
    ("1-5 Should we trust our first impression.mp4", "u1-5.mp4"),
    ("2-4 How to avoid processed foods in a healthy diet.mp4", "u2-4.mp4"),
    ("2-5 What's wrong with our food system.mp4", "u2-5.mp4"),
    ("3-4 Free solo climbing – An extreme sport.mp4", "u3-4.mp4"),
    ("3-5 How video games became a spectator sport.mp4", "u3-5.mp4"),
    ("4-4 Cyberbullying.mp4", "u4-4.mp4"),
    ("4-5 Dangers of oversharing.mp4", "u4-5.mp4"),
]

index = {}
for root, dirs, files in os.walk(SRC):
    for f in files:
        index[f] = Path(root) / f

for src_name, dst in AUDIO_MAP:
    if src_name not in index:
        print("MISSING AUDIO", src_name, flush=True); sys.exit(1)
    shutil.copy2(index[src_name], AUDIO / dst)
    print("audio", dst, (AUDIO / dst).stat().st_size, flush=True)

for src_name, dst in VIDEO_MAP:
    if src_name not in index:
        print("MISSING VIDEO", src_name, flush=True); sys.exit(1)
    out = VIDEO / dst
    if out.exists() and out.stat().st_size > 100000:
        print("video exists", dst, flush=True); continue
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(index[src_name]),
           "-vf", "scale=-2:480", "-c:v", "libx264", "-preset", "veryfast", "-crf", "29",
           "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart", str(out)]
    subprocess.run(cmd, check=True)
    print("video", dst, out.stat().st_size, flush=True)

print("ALL DONE", flush=True)
