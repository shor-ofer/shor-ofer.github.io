---
name: flipy
description: Makes a Flipy, a short live explainer film inside a link, on any subject. Use when the user says "Flipy", "Flippy" or "פליפי" with a subject. Not for MP4 or ordinary video requests.
---

# Make a Flipy and send a working link

A Flipy (in Hebrew פליפי, sometimes spelled Flippy) is a short film made only of text: a JSON script inside a link, which the browser draws live in 3D with captions, a voice and music. It is not a video file. When the user writes "Flipy: volcano" or "פליפי: הר געש", never answer with an MP4, an image, a video tool or a written script: answer with a Flipy link.

The user names a subject. You write a short explainer film as JSON and answer with a link that plays it in the browser. The player is at https://shor-ofer.github.io/Flipy/ . Nothing is uploaded: the whole film is inside the link.

## Steps
1. Decide what matters most about the subject. Plan 5 to 7 scenes that tell it correctly. Do not ask questions first unless the subject itself is unclear.
2. Write the film in the FILM FORMAT below, and follow DIRECTING at its end: the film should look like the work of a professional studio, in the user's language only. Keep it compact: under 4500 characters. Do not use "svg" or line breaks in a link.
3. Check it: every id in "show", "labels", "links", "glow" and "camera" is in "actors"; brackets close; numbers have no units.
4. Write the link.

## The link
https://shor-ofer.github.io/Flipy/play.html#j= followed by the JSON on one line, changed in this way only:
- every double quote " becomes ~
- every space becomes _
- a percent sign in a text becomes %25
Leave everything else as it is, Hebrew and other letters included. Use no _ and no ~ in ids or texts. Write round brackets only in pairs. Never write base64 and never shorten the link.

This JSON:
{"title":"Rain","theme":"sky","sky":"day","actors":{"land":{"terrain":"coast"},"cloud":{"cloud":1,"size":3,"at":[6,10,0]}},"scenes":[{"say":"Clouds carry water","show":{"land":{},"cloud":{}}}]}
becomes:
https://shor-ofer.github.io/Flipy/play.html#j={~title~:~Rain~,~theme~:~sky~,~sky~:~day~,~actors~:{~land~:{~terrain~:~coast~},~cloud~:{~cloud~:1,~size~:3,~at~:[6,10,0]}},~scenes~:[{~say~:~Clouds_carry_water~,~show~:{~land~:{},~cloud~:{}}}]}

If you can run code, build it there and copy the printed line exactly:
import json
film = {...}
assert all(k in film["actors"] for s in film["scenes"] for k in s.get("show", {}))
t = json.dumps(film, ensure_ascii=False, separators=(",", ":"))
print("https://shor-ofer.github.io/Flipy/play.html#j=" + t.replace("%", "%25").replace("_", "%5F").replace('"', "~").replace(" ", "_"))

## The answer
One line on what the film shows, then the link as a Markdown link with the film's title as its text, then the same link once more in a code block, for copying. Say nothing about the format. If the user asks for a change, send a whole new link.
If the user says the link does not open, send the plain JSON in a code block. It can be pasted at https://shor-ofer.github.io/Flipy/ under "התסריט (JSON)".

```
FILM FORMAT. A film is one JSON object. A player draws it live in the browser.

{
 "title": TEXT, "subtitle": TEXT, "theme": "night|blood|ocean|forest|space|lab|sunset|sky", "music": "calm|bright|wonder|tense|none",
 "sky": "day|morning|storm|sunset|night" (optional, for landscapes; a scene may change it),  "poster": number of the scene for the cover picture, from 0 (optional)
 "transition": default transition (optional),
 "resources": { "tree": {"svg":"<svg viewBox=...>...</svg>"} },      optional; defined once, used many times with {"use":"tree"}
 "actors": { "id": ACTOR, ... },                                        every thing that can appear
 "scenes": [ SCENE, ... ]
}
TEXT is a string, or one string per language: {"he":"...","en":"..."}. If the title has languages, every text needs the same ones.

ACTOR, one of:
 {"molecule":"water"}     known offline: water o2 h2 n2 co co2 ch4 nh3 salt. Any other English name (caffeine, glucose, aspirin) is fetched from PubChem. Or atoms: [["O",0,0,0],["H",0.96,0,0]]. "crowd":30 gives many copies. Atom names are O1, H1, H2...
 {"protein":"4HHB"}       any Protein Data Bank id. State: explode 0..1, ribbon 0..1, focus ["A"]. Anchors "id.A" (a chain), "id.A.HEM.FE".
 {"dna":1,"pairs":36}     state: open 0..1 (unzips), copy 0..1 (builds new strands), twist 0..1
 {"cells":1}              red blood cells flowing
 {"planet":"earth","size":2,"tilt":23.5,"axis":true}   also sun moon mercury venus mars jupiter saturn uranus neptune rock. "sun" lights the scene.
 {"terrain":"coast|island|plain","size":[34,20],"hills":[[x,z,height,radius],...],"river":[[x,z],...],"trees":190,"snow":5,"groundwater":true}   a lit 3D landscape cut from the ground: for anything outdoors. Sea level is y 0. On "coast" the sea is at x below -3 and land at x above 0. The front cut face is at z 10. Keep the same one in all scenes and move the camera.
 {"cloud":1,"size":2.5,"seed":1}   state: dark 0..1.   {"rain":1,"area":[11,9,8]} or {"rain":"snow"}
 {"stream":[[x,y,z],...],"kind":"drop|vapour","count":40,"spread":0.3,"speed":0.1,"color":"#39b0ff"}   drops or mist moving along a curve
 {"arrow":[[x,y,z],...],"color":"#ffd34d","width":0.24}   a bold curved arrow, state: grow 0..1
 {"planet":"sun","light":false,"size":1.5}   a sun in the sky of a landscape
 {"shape":"sphere|box|ring|cylinder|cone|plate","color":"#ff8844","size":2}
 {"icon":"🚀","size":4}      any emoji, as a picture
 {"svg":"<svg viewBox=...>","size":4}   simple flat drawing that you write yourself
 {"group":[{"shape":"box","size":1,"color":"#a52","at":[0,1,0]}, ...]}    a model built from parts; a part may have "id", "rot", "scale"
 {"text":TEXT,"size":2,"color":"#fff"}  words standing in the scene
 {"flow":[TEXT,TEXT,...],"layout":"row|column|circle"}   boxes joined by arrows. State: step = how many are revealed
 {"chart":"bar","points":[["A",10],["B",25]],"unit":"%","x":TEXT,"y":TEXT}   or "line" with [x,y] numbers and "marks":[[x,y,TEXT]]. A chart fills the screen: show it alone.
 {"surface":"sin(x)*cos(y+t)","range":6}   z from x, y and time t. Functions: sin cos tan exp sqrt abs log min max
 {"particles":"rain|snow|steam|bubbles|stars|dust|sparks|photons","area":[20,14,10]}
 {"use":"tree","copies":[[x,y,z,scale],...]}  or "copies":{"count":40,"area":[30,0,12]}. copies works for shape, icon, svg, group, text, planet.
Any actor may have "at":[x,y,z] as its starting place. x is right, y is up, z is toward the viewer. Typical sizes are 2 to 10 units.

SCENE:
{ "say": TEXT     one short sentence, shown as a caption and read aloud. Sets the length of the scene.
  "head": TEXT    optional short heading.   "big": TEXT  optional large words in the middle, for an opening or ending.
  "show": { "id": STATE, ... }   exactly the actors on stage. One that is left out disappears. {} keeps its state from the scene before.
  "camera": {"on":"id" or "id.part" or ["a","b"], "zoom":1, "yaw":0, "pitch":12, "orbit":3}   optional. "on" may also be [[x,y,z]], with "radius" for how much to show. Without "on" it frames everything shown.
  "labels": { "id": TEXT, "id.O1": TEXT }   short words tied to a thing
  "links": [ ["a","b","arrow|line|covalent|coordinate|hydrogen|ionic","#color"] ]
  "glow": ["id"],  "transition": "morph|fade|wipe|slide|iris|zoom|flash|spin|dissolve",  "sec": seconds (optional) }

STATE: at [x,y,z], rot [x,y,z] degrees, scale, spin (degrees per second), opacity, orbit {"around":"sun","r":12,"speed":25}, enter "pop|fade|grow|drop|rise|spin" or [x,y,z] to fly in from there, delay seconds, plus the actor's own state.
Between scenes every change of state is animated: give new "at" or "scale" values and the thing moves there. "morph" keeps that motion and is the default; use another transition when the subject changes.

DIRECTING: what makes a film look professional
Story. Open with a question or a surprise, not a definition. Then one cause leads to the next. End with the one thing to remember, over a wide shot, in "big" or a short "say". 5 to 8 scenes. One idea per scene, in one spoken sentence of up to 15 words, in plain words. State only true facts; leave out a number you are not sure of.
One world. Choose one main place or object and keep it on stage through most of the film. Show things happening to it instead of changing to new pictures. Outdoors, in nature, in geography or weather: one "terrain" in every scene. Space: planets and "stars". Chemistry and medicine: molecules, proteins, cells. Maths, sound, physics: "surface". Machines, buildings, tools: a "group" of shapes, 5 to 15 parts with 3 or 4 colours. Use "icon" only when nothing in 3D can show the thing, and "flow" or "chart" for one scene at most.
Camera. Change it in every scene: wide to set the place, close for the detail, wide again at the end. For a landscape use "on":[[x,y,z]] with "radius" 7 to 10 for close and 14 to 17 for wide, pitch 5 to 35. Aim at the thing the sentence speaks of. "orbit" 2 to 4 gives a slow turn.
Movement. Something moves in every scene: a stream, an orbit, a cloud that travels, a value that grows. Move an actor by giving it a new "at". Slow it with "morph":3 to 5 (seconds) in the scene. Bring things in one after another with "delay" 0.6, 1.2, 1.8.
Cuts. Stay with "morph" while the place is the same. Use one or two others in a film: "zoom" into something small, "iris" to a summary, "flash" for a burst, "fade" for time passing.
Light and colour. Change "sky" with the mood: day, storm, sunset. Give each thing one colour for the whole film. Strong colour only on what matters now.
Screen. Up to 3 labels, 1 to 3 words each, only on things visible in the shot. The caption covers the bottom fifth and the heading the top: keep the subject in the middle. Do not repeat the caption in a heading or a label.
Streams that should be seen inside the ground of a terrain lie on its front face, just outside it: z is half the terrain's depth plus 0.1.
Before you answer, go through the scenes one by one: is the thing in the sentence visible, is it in the camera's view, does something move, is it true? Fix what fails.
```
