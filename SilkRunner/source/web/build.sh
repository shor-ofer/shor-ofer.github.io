#!/bin/sh
# Compile the Blood game to WebAssembly and fold it into one HTML page.
set -eu
cd "$(dirname "$0")/.."
blood build silk.root --target wasm32-unknown-unknown --emit cdylib -o silk.wasm
node -e '
const fs=require("fs");
fs.writeFileSync("web/index.html",fs.readFileSync("web/shell.html","utf8").replace("@@WASM@@",()=>fs.readFileSync("silk.wasm").toString("base64")))'
