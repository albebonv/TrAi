# TrAi — Tray Bar AI Translator

**TrAi** (*Tray Bar AI Translator*) is a lightweight cross-platform desktop application built with **Tauri v2**, **Vanilla TypeScript**, and **Modern CSS** for simultaneous multi-language text translation powered by AI APIs. It lives quietly in your system tray / menu bar across **macOS, Windows, and Linux**.

[![Buy Me A Coffee](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://paypal.me/albebonv)

## Installation

Download the latest installer for your operating system from the [GitHub Releases](https://github.com/albebonv/TrAi/releases) page:

- **macOS**:
  - `TrAi_*_aarch64.dmg` for **Apple Silicon** (M1 / M2 / M3 / M4)
  - `TrAi_*_x64.dmg` for **Intel** Macs
  - **First-launch note (macOS Gatekeeper)**: TrAi is distributed as free open-source software without a paid Apple Developer notarization certificate. After dragging **TrAi.app** into `/Applications`, run this one-time command in Terminal to clear the browser download quarantine flag (otherwise macOS Apple Silicon reports *"TrAi is damaged and can't be opened"*):
    ```bash
    xattr -cr /Applications/TrAi.app
    ```
- **Windows**: `TrAi_*_x64-setup.exe` (NSIS) or `TrAi_*_x64_en-US.msi` (if SmartScreen prompts on first run, click **More info → Run anyway**).
- **Linux**: `.deb` (Debian/Ubuntu), `.rpm` (Fedora/RHEL), or `.AppImage` (`chmod +x TrAi_*.AppImage`).

## Features

- **Native System Tray Integration (macOS, Windows, Linux)**:
  - Left-click the tray icon to show or hide the translator window instantly.
  - Right-click to open the native tray menu (`Show / Hide TrAi`, `Settings…`, `Quit TrAi`).
  - Closing the main window keeps TrAi running in the background in the tray bar.
- **Multi-Provider AI Support**:
  - **Google Gemini** (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.5-flash-lite`, plus live model loading via `/v1beta/models`)
  - **OpenAI** (`gpt-4.1-mini`, `gpt-4.1`, `gpt-4o`, etc.)
  - **Anthropic Claude** (`claude-sonnet-4-5`, `claude-haiku-4-5`, etc.)
  - **OpenAI-Compatible / Ollama** (built-in presets for local Ollama `http://localhost:11434/v1`, OpenRouter, Groq, and LM Studio)
- **Simultaneous Multi-Language Translation**:
  - Translates source text into all active target languages in parallel.
  - Automatic **exponential backoff with jitter** on rate limits (`429`) and transient server/network errors (`5xx`).
- **Real-Time Format Detection (`HTML` / `Markdown` / `Plain text`)**:
  - Automatically detects HTML markup, Markdown syntax, or plain text as you type.
  - Strictly preserves HTML tags, attributes, classes, and Markdown structure—or outputs pure plain text without adding extra markup.
- **Editable Raw Output & One-Click Copy**:
  - Dedicated card per target language with a resizable, editable `<textarea>` (displaying raw HTML/Markdown code without rendering), per-card latency, and quick copy with visual confirmation.
  - Displays translation run metadata (model used, total response time, detected format).
- **Output Formality Slider & Recurring Rules**:
  - 5-step output formality control (`Very formal`, `Formal`, `Match input` [center default], `Informal`, `Very informal`).
  - Persistent **Additional Instructions** in Settings for recurring translation rules (brand glossary, placeholders), alongside optional one-off instructions in the main composer.
- **Multilingual UI (9 Interface Languages)**:
  - English (default), Italian, German, Spanish, French, Russian, Chinese, Japanese, and Arabic (with automatic RTL layout).
- **Local Persistence & Keyboard Shortcuts**:
  - Configurable **system-wide global shortcut** (default `Ctrl + Shift + C`) that works from any application to grab the current clipboard text, bring TrAi to the front, and translate it simultaneously into all active languages.
  - Configurable **Quick-Translate Overlay shortcut** (default `Ctrl + Alt + Shift + C`) that pops up a compact floating language picker over any application, translates the clipboard into the chosen language, replaces the clipboard directly with the translated text, shows loading & completion confirmation, and restores focus to your app.
  - Automatically saves API keys (with show/hide toggle and missing-key indicator badge), active AI provider, selected model, configured languages (`IT, DE, EN, FR, ES` defaults + custom languages), recurring instructions, formality, UI language, and Light/Dark theme.
  - `Cmd/Ctrl + Enter` to translate inside TrAi; `Esc` (or backdrop click) to close Settings.

## Development

### Prerequisites

- **Node.js** 20+
- **Rust** (`rustup` / `cargo`)

### Setup & Run

```bash
# Install dependencies
npm install

# Start the Tauri desktop app in development mode with hot reload
npm run tauri dev

# Run unit tests and TypeScript / Vite production build check
npm test
npm run build
```

## Building Desktop Packages (macOS, Windows, Linux)

```bash
npm run tauri build
```

Platform installers and bundles (`.app` / `.dmg` on macOS, `.msi` / `.exe` on Windows, `.deb` / `.AppImage` / `.rpm` on Linux) are generated under `src-tauri/target/release/bundle/`.

## License

Released under the [MIT License](./LICENSE).
