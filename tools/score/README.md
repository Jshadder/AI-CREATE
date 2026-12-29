# Offline stereo decoder

The score worker only reads the game's 48 kHz stereo masters. It can seek to a scene cue, send the opening, then send the entire recording in small transferable blocks. Unsupported files, unavailable WebAssembly and unavailable workers fall back to the browser's own decoder. The player neither loads a codec from the internet nor compiles a C library during installation.

The unmodified [minimp3.h](https://github.com/lieff/minimp3/blob/928adbca79502dbeb4cd6dc8194c31c36228e221/minimp3.h) by lieff and contributors is from commit `928adbca79502dbeb4cd6dc8194c31c36228e221`, licensed under [CC0 1.0](CC0.txt). SHA-256 of the header is `fd0653dd2fc64a508013bf1069259a1d83dd225ebbebc2971295f1249603bd4e`. The two local headers under `include` let Clang target freestanding WebAssembly. The game-specific bridge in `reel.c` has no imports, heap allocator or file access.

Rebuild from this directory using Zig 0.14.1

```sh
zig cc -target wasm32-freestanding -Iinclude -O3 -mbulk-memory -nostdlib \
  -Wl,--no-entry -Wl,--export=begin -Wl,--export=frame \
  -Wl,--export-memory -Wl,--strip-all reel.c -o score.wasm
sha256sum score.wasm
```

The checked-in 27,102-byte binary has SHA-256 `dbf916c630c58488f707284d8abf251f40e500114aecdcda00bdfd50242a5a87`. It is embedded by `tools/build.mjs`. After `npm run dev`, run `node tools/mixcheck.cjs` to compare all stereo samples and scene seeks with the browser and `node tools/splice.cjs` to render transitions with four different output clocks in Chromium. See `tests/score.test.ts` for the index checks.
