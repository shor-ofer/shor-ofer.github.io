# Educational videos: source

Each folder holds one video: `page.html` draws every frame on a canvas, `render.py` films it, `music.py` makes the soundtrack (`a.wav`).

Needs Python with playwright (Chromium), numpy and scipy, plus ffmpeg and npm. Run inside `water/` or `dna/`:

    npm install @fontsource/rubik
    python3 music.py
    python3 render.py r 0,110 video.mp4        # water: 0,72
    ffmpeg -i video.mp4 -i a.wav -map 0:v -map 1:a -c:v copy -c:a aac -shortest final.mp4

For the Italian DNA video, run render.py with `LG=1` in front.
Still frames at chosen seconds: `python3 render.py s 4,29,86`
