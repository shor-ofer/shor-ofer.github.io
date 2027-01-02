# FilmEngine

Explainer films drawn live in the browser from a small JSON script. No MP4, no heavy images.

**idea** (free text) → **film.json** (title, actors, order of scenes) → **scenes/*.json** (one small file per scene) → the film

- `index.html`: write an idea, edit the script, watch the film
- `play.html?film=hemoglobin`: one film, full screen. `&lang=en` picks a language
- `films/<name>/`: one folder per film: `film.json`, `scenes/`, and light drawings (`art/*.svg`) that a film loads once and uses many times
- `guide.txt`: the whole script format, also sent to an AI that writes films

To add a film, copy a folder in `films/`, change it, and add a line to `films/index.json`.

On your own page:

    <link rel="stylesheet" href="film.css"><div id="f" style="height:400px"></div>
    <script type="module">import {play} from './engine.js'; play(document.getElementById('f'), 'films/dna/film.json')</script>

Files: `engine.js` timeline, camera, transitions, captions, narration. `actors.js` what can appear. `molecules.js` molecules and proteins. `music.js` live music. `idea.js` text to a draft script. `share.js` a film inside a link.

Pictures: three.js (MIT, `vendor/`). Hemoglobin: PDB 4HHB. Other molecules load from PubChem and other proteins from RCSB PDB when a film asks for them.
