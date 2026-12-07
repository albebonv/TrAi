import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

// Ensure ~/.cargo/bin (macOS/Linux/Windows) is always in PATH even when launched from IDEs like PhpStorm
const cargoBin = path.join(os.homedir(), ".cargo", "bin");
const currentPath = process.env.PATH ?? "";
const pathEntries = currentPath.split(path.delimiter);

if (fs.existsSync(cargoBin) && !pathEntries.includes(cargoBin)) {
  process.env.PATH = [cargoBin, currentPath].filter(Boolean).join(path.delimiter);
}

const require = createRequire(import.meta.url);
const tauriCliPath = require.resolve("@tauri-apps/cli/tauri.js");

const child = spawn(
  process.execPath,
  [tauriCliPath, ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: process.env,
  },
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
