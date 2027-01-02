# Flipy

Flipy (Hebrew: פליפי) makes explainer films drawn live in the browser from a small JSON script. No MP4, no heavy images.

**idea** (free text) → **film.json** (title, actors, order of scenes) → **scenes/*.json** (one small file per scene) → the film

- `index.html`: write an idea, edit the script, watch the film
- `play.html?film=hemoglobin`: one film, full screen. `&lang=en` picks a language
- `films/<name>/`: one folder per film: `film.json`, `scenes/`, and light drawings (SVG) that a film loads once and uses many times
- `films/<name>/<name>.jpg`: the same film inside a picture. The script sits, compressed, in the JPEG's comment fields (`poster.js`). Open it with `play.html?film=films/dna/dna.jpg` or drop it on `index.html`. Apps that recompress pictures remove the film
- `guide.txt`: the whole script format, also sent to an AI that writes films

- `llm.txt`: instructions for any AI. Say: "Read https://shor-ofer.github.io/Flipy/llm.txt and make a Flipy about ..." and it answers with a working link (`play.html#j=...`, readable JSON). `skill/flipy/SKILL.md` is the same as a Claude skill. Both are built from `guide.txt` with `python3 skill/make.py`

To add a film, copy a folder in `films/`, change it, and add a line to `films/index.json`.

On your own page:

    <link rel="stylesheet" href="film.css"><div id="f" style="height:400px"></div>
    <script type="module">import {play} from './engine.js'; play(document.getElementById('f'), 'films/dna/film.json')</script>

Files: `engine.js` timeline, camera, transitions, captions, narration. `actors.js` what can appear. `nature.js` landscapes, clouds, rain, streams, arrows. `molecules.js` molecules and proteins. `music.js` live music. `idea.js` text to a draft script. `share.js` a film inside a link.

Pictures: three.js (MIT, `vendor/`). Hemoglobin: PDB 4HHB. Other molecules load from PubChem and other proteins from RCSB PDB when a film asks for them.

Flipy was first called FilmEngine. Links to `/FilmEngine/` lead here.
