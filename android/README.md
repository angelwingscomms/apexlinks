# apexlinks for android

A native app. Rust decides, Android paints.

- `core/` is the app: screens, layout, line breaking, network, cache, live socket, alerts, calls. Each screen in `core/src/screens/` follows one Svelte page and uses the same class words; `core/src/tw.rs` turns those into numbers and `core/src/ui.rs` lays them out.
- The frame is the app's own, not the site's: four tabs (find, list, chats, me) and no top bar. It is in `core/src/app.rs`, the tabs in `core/src/screens/mod.rs`. Everything inside a page follows the site.
- `app/` is one Android view that draws the numbers, plus what only Android can do: text boxes, pickers, camera, sound, notifications.
- `tools/data.mjs` and `tools/icons.py` pack the site's lists and icons into `core/src/`. Run them again when those change.

When a page on the site changes, change its screen here too. The app reads the site's own data (`<page>/__data.json` and `/api`), so removing a field from a page can empty a screen.

Build: `./gradlew assembleRelease` (needs the NDK, and the Rust targets `aarch64-linux-android` and `armv7-linux-androideabi`). On an emulator: `-Pabi=x86_64 -Prust=fast`, with the target `x86_64-linux-android`. `APEXLINKS_BASE=http://…` points a test build at another server; never publish one built with it.

Tests: `cd core && cargo test --lib`. Publish: raise `versionCode`, then `./publish apexlinks` in the fdroid repo.
