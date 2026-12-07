export const DEFAULT_CLIPBOARD_SHORTCUT = "Control+Shift+C";
export const DEFAULT_QUICK_OVERLAY_SHORTCUT = "Control+Alt+Shift+C";

const MODIFIER_CODES = new Set([
  "ControlLeft",
  "ControlRight",
  "ShiftLeft",
  "ShiftRight",
  "AltLeft",
  "AltRight",
  "MetaLeft",
  "MetaRight",
]);

const SPECIAL_CODE_MAP: Record<string, string> = {
  Space: "Space",
  Enter: "Enter",
  Tab: "Tab",
  Backspace: "Backspace",
  Delete: "Delete",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  PageUp: "PageUp",
  PageDown: "PageDown",
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  Minus: "Minus",
  Equal: "Equal",
  BracketLeft: "BracketLeft",
  BracketRight: "BracketRight",
  Backslash: "Backslash",
  Semicolon: "Semicolon",
  Quote: "Quote",
  Backquote: "Backquote",
  Comma: "Comma",
  Period: "Period",
  Slash: "Slash",
};

const DISPLAY_TOKEN_MAP: Record<string, string> = {
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  Comma: ",",
  Period: ".",
  Slash: "/",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};

export interface ParsedShortcutAttempt {
  shortcut?: string;
  isModifierOnly?: boolean;
  missingModifier?: boolean;
}

function mapEventCodeToKeyToken(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) {
    return code.slice(3);
  }
  if (/^Digit[0-9]$/.test(code)) {
    return code.slice(5);
  }
  if (/^F(?:[1-9]|1[0-9]|2[0-4])$/.test(code)) {
    return code;
  }
  return SPECIAL_CODE_MAP[code] ?? null;
}

/**
 * Converts a browser KeyboardEvent into a canonical Tauri global-shortcut string
 * (e.g. "Control+Shift+C", "Super+Shift+T", "Alt+F2").
 */
export function keyboardEventToShortcut(
  event: Pick<
    KeyboardEvent,
    "code" | "key" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey"
  >,
): ParsedShortcutAttempt {
  if (
    MODIFIER_CODES.has(event.code) ||
    event.key === "Control" ||
    event.key === "Shift" ||
    event.key === "Alt" ||
    event.key === "Meta"
  ) {
    return { isModifierOnly: true };
  }

  const keyToken = mapEventCodeToKeyToken(event.code);
  if (!keyToken) {
    return {};
  }

  const isFunctionKey = /^F\d+$/.test(keyToken);
  const hasPrimaryModifier = event.ctrlKey || event.metaKey || event.altKey;

  if (!hasPrimaryModifier && !isFunctionKey) {
    return { missingModifier: true };
  }

  const parts: string[] = [];
  if (event.ctrlKey) parts.push("Control");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (event.metaKey) parts.push("Super");
  parts.push(keyToken);

  return { shortcut: parts.join("+") };
}

export function formatShortcutForDisplay(
  shortcut: string,
  isMac: boolean,
  disabledLabel = "Disabled",
): string {
  const trimmed = shortcut.trim();
  if (!trimmed) {
    return disabledLabel;
  }

  return trimmed
    .split("+")
    .map((raw) => {
      const part = raw.trim();
      const lower = part.toLowerCase();
      if (lower === "control" || lower === "ctrl") {
        return "Ctrl";
      }
      if (lower === "super" || lower === "meta" || lower === "command" || lower === "cmd") {
        return isMac ? "⌘" : "Win";
      }
      if (lower === "alt" || lower === "option") {
        return isMac ? "⌥" : "Alt";
      }
      if (lower === "shift") {
        return "Shift";
      }
      return DISPLAY_TOKEN_MAP[part] ?? part;
    })
    .join(" + ");
}
