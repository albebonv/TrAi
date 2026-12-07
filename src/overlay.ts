import { listen } from "@tauri-apps/api/event";
import {
  getStrings,
  resolveLanguageDisplayName,
} from "./i18n/translations";
import { translateSimultaneously } from "./services/aiProviders";
import {
  closeQuickOverlay,
  getOverlayClipboardText,
  isTauriRuntime,
  openMainSettingsFromOverlay,
  writeClipboardText,
} from "./services/httpClient";
import {
  applyMetaColorScheme,
  COLOR_SCHEME_STORAGE_KEY,
  getStoredThemeOverride,
  isProviderApiKeyMissing,
  loadSettings,
  PROVIDER_CATALOG,
} from "./services/storage";
import type { AppSettings, LanguageConfig } from "./types";
import {
  detectInputFormat,
  getFormatBadgeLabel,
} from "./utils/formatDetector";

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element #${id}`);
  }
  return el as T;
}

type OverlayPhase = "picker" | "loading" | "success" | "error";

let settings: AppSettings = loadSettings();
let clipboardText = "";
let phase: OverlayPhase = "picker";
let abortController: AbortController | null = null;
let autoCloseTimer: number | null = null;
let lastOpenedAt = 0;

const overlayTitle = getEl<HTMLHeadingElement>("overlay-title");
const overlayFormatBadge = getEl<HTMLSpanElement>("overlay-format-badge");
const overlayCloseBtn = getEl<HTMLButtonElement>("overlay-close-btn");
const overlaySourcePreview = getEl<HTMLDivElement>("overlay-source-preview");

const pickerView = getEl<HTMLElement>("overlay-picker-view");
const overlayMenu = getEl<HTMLDivElement>("overlay-menu");
const emptyBox = getEl<HTMLDivElement>("overlay-empty-box");
const emptyText = getEl<HTMLParagraphElement>("overlay-empty-text");
const openSettingsBtn = getEl<HTMLButtonElement>("overlay-open-settings-btn");

const loadingView = getEl<HTMLElement>("overlay-loading-view");
const loadingText = getEl<HTMLParagraphElement>("overlay-loading-text");
const cancelBtn = getEl<HTMLButtonElement>("overlay-cancel-btn");

const successView = getEl<HTMLElement>("overlay-success-view");
const successTitle = getEl<HTMLParagraphElement>("overlay-success-title");
const resultPreview = getEl<HTMLParagraphElement>("overlay-result-preview");

const errorView = getEl<HTMLElement>("overlay-error-view");
const errorText = getEl<HTMLParagraphElement>("overlay-error-text");
const backBtn = getEl<HTMLButtonElement>("overlay-back-btn");
const errorSettingsBtn = getEl<HTMLButtonElement>("overlay-error-settings-btn");

function clearAutoCloseTimer(): void {
  if (autoCloseTimer !== null) {
    window.clearTimeout(autoCloseTimer);
    autoCloseTimer = null;
  }
}

function setPhase(next: OverlayPhase): void {
  phase = next;
  pickerView.hidden = next !== "picker";
  loadingView.hidden = next !== "loading";
  successView.hidden = next !== "success";
  errorView.hidden = next !== "error";
}

function dismissOverlay(): void {
  clearAutoCloseTimer();
  abortController?.abort();
  abortController = null;
  void closeQuickOverlay();
}

function installFocusgroupFallback(group: HTMLElement): void {
  if ("focusGroup" in HTMLElement.prototype) return;

  group.setAttribute("role", "menu");
  group.addEventListener(
    "keydown",
    (event) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      const items = Array.from(
        group.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
      );
      if (items.length === 0) return;

      const current = items.indexOf(
        document.activeElement as HTMLButtonElement,
      );
      const idx = current < 0 ? 0 : current;
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? items.length - 1
            : (idx + (event.key === "ArrowUp" ? -1 : 1) + items.length) %
              items.length;

      event.preventDefault();
      event.stopImmediatePropagation();
      items[next].focus({ preventScroll: true });
    },
    true,
  );
}

async function selectLanguageAndTranslate(lang: LanguageConfig): Promise<void> {
  if (phase === "loading") return;

  const t = getStrings(settings.uiLanguage);
  const displayName = resolveLanguageDisplayName(
    lang.code,
    lang.name,
    settings.uiLanguage,
  );

  abortController = new AbortController();
  loadingText.textContent = t.overlayTranslatingTo(displayName);
  setPhase("loading");

  const format = detectInputFormat(clipboardText);
  let translatedOutput = "";
  let errorMsg = "";

  try {
    await translateSimultaneously({
      settings,
      sourceText: clipboardText,
      format,
      targetLanguages: [lang],
      signal: abortController.signal,
      callbacks: {
        onCardRetry: (_code, attempt) => {
          const curT = getStrings(settings.uiLanguage);
          loadingText.textContent = `${curT.overlayTranslatingTo(displayName)} (${curT.cardRetry(attempt)})`;
        },
        onCardSuccess: ({ output }) => {
          translatedOutput = output;
        },
        onCardError: (_code, message) => {
          errorMsg = message;
        },
      },
    });

    if (errorMsg || !translatedOutput) {
      throw new Error(errorMsg || "Translation failed.");
    }

    await writeClipboardText(translatedOutput);

    const curT = getStrings(settings.uiLanguage);
    successTitle.textContent = curT.overlaySuccessTitle;
    resultPreview.textContent = translatedOutput.replace(/\s+/g, " ").trim();
    setPhase("success");

    clearAutoCloseTimer();
    autoCloseTimer = window.setTimeout(() => {
      dismissOverlay();
    }, 1150);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      setPhase("picker");
      focusFirstMenuItem();
      return;
    }

    const msg = err instanceof Error ? err.message : String(err);
    errorText.textContent = msg;
    errorSettingsBtn.hidden = !/401|403|API Key/i.test(msg);
    setPhase("error");
    backBtn.focus();
  } finally {
    abortController = null;
  }
}

function focusFirstMenuItem(): void {
  const firstBtn = overlayMenu.querySelector<HTMLButtonElement>("button");
  firstBtn?.focus();
}

function renderPickerForClipboard(rawClipboard: string): void {
  lastOpenedAt = performance.now();
  clearAutoCloseTimer();
  abortController?.abort();
  abortController = null;

  settings = loadSettings();
  applyMetaColorScheme(getStoredThemeOverride());

  const t = getStrings(settings.uiLanguage);
  document.documentElement.lang = settings.uiLanguage;
  document.documentElement.dir = t.dir;

  overlayTitle.textContent = t.overlayTitle;
  overlayCloseBtn.setAttribute("aria-label", t.closeEsc);
  cancelBtn.textContent = t.cancel;
  backBtn.textContent = t.overlayBackBtn;
  openSettingsBtn.textContent = t.settings;
  errorSettingsBtn.textContent = t.settings;

  clipboardText = rawClipboard;
  const format = detectInputFormat(clipboardText);
  overlayFormatBadge.dataset.format = format;
  overlayFormatBadge.textContent = getFormatBadgeLabel(
    format,
    settings.uiLanguage,
  );

  const trimmed = clipboardText.trim();
  if (!trimmed) {
    overlaySourcePreview.hidden = true;
    overlayMenu.hidden = true;
    emptyText.textContent = t.emptyClipboardError;
    openSettingsBtn.hidden = true;
    emptyBox.hidden = false;
    setPhase("picker");
    overlayCloseBtn.focus();
    return;
  }

  overlaySourcePreview.hidden = false;
  overlaySourcePreview.textContent = trimmed.replace(/\s+/g, " ");

  const providerId = settings.activeProvider;
  if (isProviderApiKeyMissing(settings, providerId)) {
    overlayMenu.hidden = true;
    emptyText.textContent = t.missingApiKeyError(
      PROVIDER_CATALOG[providerId].keyLabel,
    );
    openSettingsBtn.hidden = false;
    emptyBox.hidden = false;
    setPhase("picker");
    openSettingsBtn.focus();
    return;
  }

  const activeLanguages = settings.languages.filter(
    (l) => l.visible && l.active,
  );
  if (activeLanguages.length === 0) {
    overlayMenu.hidden = true;
    emptyText.textContent = t.overlayNoActiveLangs;
    openSettingsBtn.hidden = false;
    emptyBox.hidden = false;
    setPhase("picker");
    openSettingsBtn.focus();
    return;
  }

  emptyBox.hidden = true;
  overlayMenu.hidden = false;
  overlayMenu.replaceChildren();

  const needsExplicitRole = !("focusGroup" in HTMLElement.prototype);

  activeLanguages.forEach((lang, index) => {
    const displayName = resolveLanguageDisplayName(
      lang.code,
      lang.name,
      settings.uiLanguage,
    );

    const btn = document.createElement("button");
    btn.type = "button";
    if (needsExplicitRole) {
      btn.setAttribute("role", "menuitem");
    }

    const codeSpan = document.createElement("span");
    codeSpan.className = "overlay-lang-code";
    codeSpan.textContent = lang.code;

    const nameSpan = document.createElement("span");
    nameSpan.className = "overlay-lang-name";
    nameSpan.textContent = displayName;

    btn.append(codeSpan, nameSpan);

    if (index < 9) {
      const hint = document.createElement("span");
      hint.className = "hint";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = String(index + 1);
      btn.appendChild(hint);
    }

    btn.addEventListener("pointermove", () => {
      if (document.activeElement !== btn) {
        btn.focus({ preventScroll: true });
      }
    });

    btn.addEventListener("click", () => {
      void selectLanguageAndTranslate(lang);
    });

    overlayMenu.appendChild(btn);
  });

  setPhase("picker");
  window.requestAnimationFrame(() => {
    focusFirstMenuItem();
  });
}

async function initOverlay(): Promise<void> {
  installFocusgroupFallback(overlayMenu);

  window.addEventListener("storage", (e) => {
    if (e.key === COLOR_SCHEME_STORAGE_KEY) {
      applyMetaColorScheme(getStoredThemeOverride());
    }
  });

  overlayCloseBtn.addEventListener("click", dismissOverlay);
  cancelBtn.addEventListener("click", () => {
    abortController?.abort();
  });
  backBtn.addEventListener("click", () => {
    setPhase("picker");
    focusFirstMenuItem();
  });

  const jumpToSettings = () => {
    clearAutoCloseTimer();
    void openMainSettingsFromOverlay();
  };
  openSettingsBtn.addEventListener("click", jumpToSettings);
  errorSettingsBtn.addEventListener("click", jumpToSettings);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (phase === "loading") {
        abortController?.abort();
      } else {
        dismissOverlay();
      }
      return;
    }

    // Numeric quick selection 1..9 while in picker view
    if (phase === "picker" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const digit = Number(e.key);
      if (digit >= 1 && digit <= 9) {
        const buttons = overlayMenu.querySelectorAll<HTMLButtonElement>("button");
        const target = buttons[digit - 1];
        if (target) {
          e.preventDefault();
          target.click();
        }
      }
    }
  });

  // Auto-dismiss when clicking outside the floating overlay while idle in picker mode
  window.addEventListener("blur", () => {
    if (phase === "picker" && performance.now() - lastOpenedAt > 250) {
      dismissOverlay();
    }
  });

  if (isTauriRuntime()) {
    await listen<{ text: string }>("overlay:open", (event) => {
      renderPickerForClipboard(event.payload?.text ?? "");
    });
  }

  const initialText = await getOverlayClipboardText();
  renderPickerForClipboard(initialText);
}

void initOverlay();
