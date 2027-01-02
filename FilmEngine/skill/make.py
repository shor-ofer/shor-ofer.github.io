# Builds llm.txt (any AI) and skill/film-maker/SKILL.md (Claude) from one source. Run from FilmEngine/: python3 skill/make.py
HEAD='''# Make a live film and send a working link

The user names a subject. You write a short explainer film as JSON and answer with a link that plays it in the browser. The player is at https://shor-ofer.github.io/FilmEngine/ . Nothing is uploaded: the whole film is inside the link.

## Steps
1. Decide what matters most about the subject. Plan 5 to 7 scenes that tell it correctly. Do not ask questions first unless the subject itself is unclear.
2. Write the film in the FILM FORMAT below, and follow DIRECTING at its end: the film should look like the work of a professional studio, in the user's language only. Keep it compact: under 4500 characters. Do not use "svg" or line breaks in a link.
3. Check it: every id in "show", "labels", "links", "glow" and "camera" is in "actors"; brackets close; numbers have no units.
4. Write the link.

## The link
https://shor-ofer.github.io/FilmEngine/play.html#j= followed by the JSON on one line, changed in this way only:
- every double quote " becomes ~
- every space becomes _
- a percent sign in a text becomes %25
Leave everything else as it is, Hebrew and other letters included. Use no _ and no ~ in ids or texts. Write round brackets only in pairs. Never write base64 and never shorten the link.

This JSON:
{"title":"Rain","theme":"sky","sky":"day","actors":{"land":{"terrain":"coast"},"cloud":{"cloud":1,"size":3,"at":[6,10,0]}},"scenes":[{"say":"Clouds carry water","show":{"land":{},"cloud":{}}}]}
becomes:
https://shor-ofer.github.io/FilmEngine/play.html#j={~title~:~Rain~,~theme~:~sky~,~sky~:~day~,~actors~:{~land~:{~terrain~:~coast~},~cloud~:{~cloud~:1,~size~:3,~at~:[6,10,0]}},~scenes~:[{~say~:~Clouds_carry_water~,~show~:{~land~:{},~cloud~:{}}}]}

If you can run code, build it there and copy the printed line exactly:
import json
film = {...}
assert all(k in film["actors"] for s in film["scenes"] for k in s.get("show", {}))
t = json.dumps(film, ensure_ascii=False, separators=(",", ":"))
print("https://shor-ofer.github.io/FilmEngine/play.html#j=" + t.replace("%", "%25").replace("_", "%5F").replace('"', "~").replace(" ", "_"))

## The answer
One line on what the film shows, then the link as a Markdown link with the film's title as its text, then the same link once more in a code block, for copying. Say nothing about the format. If the user asks for a change, send a whole new link.
If the user says the link does not open, send the plain JSON in a code block. It can be pasted at https://shor-ofer.github.io/FilmEngine/ under "התסריט (JSON)".

'''
g=open('guide.txt').read().strip()+'\n'
open('llm.txt','w').write(HEAD+g)
open('skill/film-maker/SKILL.md','w').write('---\nname: film-maker\ndescription: Makes a short live explainer film on any subject and answers with a working link. Use when the user asks for a film, video or animation made with FilmEngine, or says "תכין סרט על".\n---\n\n'+HEAD+'```\n'+g+'```\n')
