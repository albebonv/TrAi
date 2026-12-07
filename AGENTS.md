# AGENTS.md

Operational guide for AI coding agents working on **TrAi** (*Tray Bar AI Translator*).

## Project Architecture

- **Runtime**: Tauri v2 (`src-tauri/`) + Vite multi-page Vanilla TypeScript (`src/`, zero frontend frameworks).
- **Dual-Window Setup** (`src-tauri/tauri.conf.json`, `vite.config.ts`):
  - `main` (`index.html` + `src/main.ts`): Main desktop window with simultaneous multi-language translation, 5-step formality slider, format badge, editable raw output cards, and `<dialog>` Settings modal. Closing the window hides it to the system tray (`CloseRequested` -> `prevent_close()` + `hide()`).
  - `quick-overlay` (`overlay.html` + `src/overlay.ts`): Frameless, transparent, always-on-top floating picker triggered globally (`Ctrl+Alt+Shift+C` by default). Translates clipboard text into one chosen active language, writes the result directly back to the OS clipboard, and restores focus to the previous app.
- **Native Rust Layer** (`src-tauri/src/lib.rs`):
  - System tray (`tray-icon`), global hotkeys (`tauri-plugin-global-shortcut`), and native clipboard (`tauri-plugin-clipboard-manager`).
  - `ai_http_request` IPC command (`reqwest` + `rustls-tls`): **Always route external AI HTTP calls through `performHttpRequest` (`src/services/httpClient.ts`)** rather than raw browser `fetch` so requests never fail due to WebView CORS policies (e.g. Anthropic, OpenAI, or local Ollama).

## Verification Commands

Run all three checks before concluding any code change:

```bash
npm test
npm run build
cd src-tauri && cargo test
```

*(Note: `npm run tauri ...` uses `scripts/run-tauri.mjs`, which automatically adds `~/.cargo/bin` to `PATH` across IDEs and shells.)*

## Coding & UI Conventions

- **Language**: Keep all source code, comments, identifiers, commit messages, tests, and documentation in **English**.
- **i18n (9 UI Languages)**: Every user-facing string MUST be added to all 9 locales in `src/i18n/translations.ts` (`en`, `it`, `de`, `es`, `fr`, `ru`, `zh`, `ja`, `ar`). Arabic (`ar`) switches `<html dir="rtl">`, so always use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline-end`, `text-align: start`) for layout alignment, and `dir="auto"` on user text fields.
- **Security & DOM**: Never inject untrusted text or translated HTML via `innerHTML`. Render translations exclusively as raw text inside `<textarea>` values or `textContent`. Keep API keys strictly in local device storage (`localStorage`) and pass Gemini keys via the `x-goog-api-key` header (never URL query strings).
- **Browser / WebView Support Policy**: Target desktop WebViews (macOS `WKWebView`, Windows `WebView2`, Linux `WebKitGTK`). Newly Available CSS/HTML features (`<dialog closedby="any">`, `light-dark()`, `field-sizing: content`, `appearance: base-select`, `focusgroup`) are allowed when paired with lightweight, zero-dependency fallbacks (`<= 25` lines).

## Platform Gotchas (Do Not Regress)

1. **macOS `WKWebView` `<select>` Serif Fallback Bug**: Never pair `-apple-system` with intermediate font weights (`500`/`600`) on `<select>` or `<option>`—macOS `NSPopUpButtonCell` fails to resolve `.AppleSystemUIFont` across IPC and falls back to `Times` (serif). Always keep `font-family: var(--font-select)` and `font-weight: 400` on `select`, `option`, and `optgroup`.
2. **Transparent `quick-overlay` Shadow Clipping**: `quick-overlay` uses `"transparent": true` and `"shadow": false`. Keep `.overlay-body` padding larger than `.overlay-shell`'s `box-shadow` blur + offset so the shadow never clips against the native window bounds.
3. **Global Shortcut Recording inside `<dialog>`**: While recording a hotkey in Settings, pause registered global shortcuts (`syncGlobalShortcuts("", "")`) and intercept `Escape` in capture phase + the dialog `cancel` event so `Esc` cancels recording without closing the Settings modal.
