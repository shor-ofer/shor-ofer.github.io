# Silk Runner

A Temple Run style game about a spider on silk ropes, written in [Blood](https://blood-lang.org) 0.0.25.

| File | What it does |
|---|---|
| `vec.blood` | Vectors, frames, deterministic random numbers |
| `world.blood` | Rope shapes, bends, crossings, obstacles, coins: a pure function of seed and distance |
| `game.blood` | Movement, turning, collisions, scoring, autopilot |
| `mesh.blood` | Builds every triangle each frame around a spider fixed at the origin |
| `web.blood` | The four functions exported to WebAssembly |
| `game_tests.blood` | Tests, including an autopilot that plays 40 random worlds |
| `web/shell.html` | WebGL shaders, input, sound, HUD (JavaScript) |

    blood test
    sh web/build.sh      # needs wasm-ld (LLVM lld) and node; writes web/index.html

`web/index.html` is self-contained. Copy it over `../index.html` to update the live game, and raise the number in `CACHE` in `../sw.js`.
