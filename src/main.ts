import { listen } from "@tauri-apps/api/event";
import {
  getFormalityLabel,
  getStrings,
  resolveLanguageDisplayName,
  UI_LANGUAGE_OPTIONS,
} from "./i18n/translations";
import {
  fetchLiveModelsForProvider,
  translateSimultaneously,
} from "./services/aiProviders";
import {
  isTauriRuntime,
  syncGlobalShortcuts,
  syncNativeTrayLabels,
} from "./services/httpClient";
import {
  applyMetaColorScheme,
  COLOR_SCHEME_STORAGE_KEY,
  createDefaultLanguages,
  getCurrentlyRenderedTheme,
  getStoredThemeOverride,
  isProviderApiKeyMissing,
  loadSettings,
  PROVIDER_CATALOG,
  saveSettings,
  toggleColorScheme,
} from "./services/storage";
import type {
  AppSettings,
  DetectedFormat,
  FormalityIndex,
  ProviderId,
  TranslationCardState,
  TranslationRunMetadata,
  UiLanguage,
} from "./types";
import {
  detectInputFormat,
  getFormatBadgeLabel,
} from "./utils/formatDetector";
import {
  DEFAULT_CLIPBOARD_SHORTCUT,
  DEFAULT_QUICK_OVERLAY_SHORTCUT,
  formatShortcutForDisplay,
  keyboardEventToShortcut,
} from "./utils/shortcut";

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element #${id}`);
  }
  return el as T;
}

function isMacPlatform(): boolean {
  return /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

type ShortcutTarget = "clipboard" | "quickOverlay";

// Application State
let settings: AppSettings = loadSettings();
let currentFormat: DetectedFormat = "plain";
let isTranslating = false;
let recordingTarget: ShortcutTarget | null = null;
let activeAbortController: AbortController | null = null;
let cardStates: TranslationCardState[] = [];
let lastRunMetadata: TranslationRunMetadata | null = null;
const copyFeedbackTimers = new Map<string, number>();

function formatInt(n: number): string {
  return new Intl.NumberFormat(settings.uiLanguage).format(n);
}

function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${formatInt(ms)} ms`;
  }
  const sec = (ms / 1000).toLocaleString(settings.uiLanguage, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sec} s`;
}

// DOM References — Header & Main
const activeProviderBadge = getEl<HTMLSpanElement>("active-provider-badge");
const headerModelLabel = getEl<HTMLLabelElement>("header-model-label");
const headerModelSelect = getEl<HTMLSelectElement>("header-model-select");
const themeToggleBtn = getEl<HTMLButtonElement>("theme-toggle-btn");
const themeToggleLabel = getEl<HTMLSpanElement>("theme-toggle-label");
const openSettingsBtn = getEl<HTMLButtonElement>("open-settings-btn");
const openSettingsLabel = getEl<HTMLSpanElement>("open-settings-label");
const apiKeyWarningBadge = getEl<HTMLSpanElement>("api-key-warning-badge");
const apiKeyWarningSr = getEl<HTMLSpanElement>("api-key-warning-sr");

const errorBanner = getEl<HTMLDivElement>("error-banner");
const errorBannerText = getEl<HTMLParagraphElement>("error-banner-text");
const errorOpenSettingsBtn = getEl<HTMLButtonElement>("error-open-settings-btn");
const errorDismissBtn = getEl<HTMLButtonElement>("error-dismiss-btn");

const targetLangsHeading = getEl<HTMLHeadingElement>("target-langs-heading");
const selectedLangsCount = getEl<HTMLSpanElement>("selected-langs-count");
const selectAllLangsBtn = getEl<HTMLButtonElement>("select-all-langs-btn");
const manageLangsShortcutBtn = getEl<HTMLButtonElement>("manage-langs-shortcut-btn");
const languagePillsContainer = getEl<HTMLDivElement>("language-pills-container");

const translateForm = getEl<HTMLFormElement>("translate-form");
const sourceInputLabel = getEl<HTMLLabelElement>("source-input-label");
const sourceInput = getEl<HTMLTextAreaElement>("source-input");
const formatBadge = getEl<HTMLSpanElement>("format-badge");
const charCounter = getEl<HTMLSpanElement>("char-counter");
const clearSourceBtn = getEl<HTMLButtonElement>("clear-source-btn");
const clearSourceLabel = getEl<HTMLSpanElement>("clear-source-label");

const formalityLabel = getEl<HTMLSpanElement>("formality-label");
const formalityCurrentBadge = getEl<HTMLSpanElement>("formality-current-badge");
const formalitySlider = getEl<HTMLInputElement>("formality-slider");
const formalityStepButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>(".formality-step-btn"),
);

const customInstructionsLabel = getEl<HTMLSpanElement>("custom-instructions-label");
const savedRulesBadge = getEl<HTMLButtonElement>("saved-rules-badge");
const customInstructionsInput = getEl<HTMLInputElement>("custom-instructions");
const shortcutPrefix = getEl<HTMLSpanElement>("shortcut-prefix");
const shortcutKbd = getEl<HTMLElement>("shortcut-kbd");
const trayBackgroundHint = getEl<HTMLSpanElement>("tray-background-hint");
const translateBtn = getEl<HTMLButtonElement>("translate-btn");
const translateSpinner = getEl<HTMLSpanElement>("translate-spinner");
const translateIcon = getEl<HTMLElement>("translate-icon");
const translateBtnLabel = getEl<HTMLSpanElement>("translate-btn-label");
const cancelTranslateBtn = getEl<HTMLButtonElement>("cancel-translate-btn");

const metadataBar = getEl<HTMLDivElement>("metadata-bar");
const metaModelLabel = getEl<HTMLSpanElement>("meta-model-label");
const metaModel = getEl<HTMLElement>("meta-model");
const metaDurationLabel = getEl<HTMLSpanElement>("meta-duration-label");
const metaDuration = getEl<HTMLElement>("meta-duration");
const metaFormatLabel = getEl<HTMLSpanElement>("meta-format-label");
const metaFormat = getEl<HTMLElement>("meta-format");
const resultsHeading = getEl<HTMLHeadingElement>("results-heading");
const resultsGrid = getEl<HTMLDivElement>("results-grid");

// DOM References — Settings Dialog
const settingsDialog = getEl<HTMLDialogElement>("settings-dialog");
const settingsTitle = getEl<HTMLHeadingElement>("settings-title");
const dialogCloseXBtn = getEl<HTMLButtonElement>("dialog-close-x-btn");
const legendInterface = getEl<HTMLLegendElement>("legend-interface");
const settingsUiLangLabel = getEl<HTMLLabelElement>("settings-ui-lang-label");
const settingsUiLangSelect = getEl<HTMLSelectElement>("settings-ui-lang-select");

const legendClipboardShortcut = getEl<HTMLLegendElement>(
  "legend-clipboard-shortcut",
);
const settingsShortcutLabel = getEl<HTMLLabelElement>(
  "settings-shortcut-label",
);
const shortcutRecorderBtn = getEl<HTMLButtonElement>("shortcut-recorder-btn");
const shortcutRecorderText = getEl<HTMLSpanElement>("shortcut-recorder-text");
const resetShortcutBtn = getEl<HTMLButtonElement>("reset-shortcut-btn");
const disableShortcutBtn = getEl<HTMLButtonElement>("disable-shortcut-btn");

const settingsQuickOverlayLabel = getEl<HTMLLabelElement>(
  "settings-quick-overlay-label",
);
const quickOverlayRecorderBtn = getEl<HTMLButtonElement>(
  "quick-overlay-recorder-btn",
);
const quickOverlayRecorderText = getEl<HTMLSpanElement>(
  "quick-overlay-recorder-text",
);
const resetQuickOverlayBtn = getEl<HTMLButtonElement>("reset-quick-overlay-btn");
const disableQuickOverlayBtn = getEl<HTMLButtonElement>(
  "disable-quick-overlay-btn",
);
const shortcutError = getEl<HTMLParagraphElement>("shortcut-error");

const legendAi = getEl<HTMLLegendElement>("legend-ai");
const settingsProviderLabel = getEl<HTMLLabelElement>("settings-provider-label");
const settingsProviderSelect = getEl<HTMLSelectElement>("settings-provider-select");
const optProviderGemini = getEl<HTMLOptionElement>("opt-provider-gemini");
const optProviderOpenai = getEl<HTMLOptionElement>("opt-provider-openai");
const optProviderAnthropic = getEl<HTMLOptionElement>("opt-provider-anthropic");
const optProviderCustom = getEl<HTMLOptionElement>("opt-provider-custom");
const customBaseUrlGroup = getEl<HTMLDivElement>("custom-baseurl-group");
const settingsBaseUrlLabel = getEl<HTMLLabelElement>("settings-baseurl-label");
const settingsBaseUrl = getEl<HTMLInputElement>("settings-base-url");
const presetOllamaBtn = getEl<HTMLButtonElement>("preset-ollama-btn");
const settingsApiKeyLabel = getEl<HTMLLabelElement>("settings-api-key-label");
const settingsApiKeyInput = getEl<HTMLInputElement>("settings-api-key");
const toggleApiKeyVisibilityBtn = getEl<HTMLButtonElement>("toggle-api-key-visibility-btn");
const toggleKeyText = getEl<HTMLSpanElement>("toggle-key-text");
const toggleKeyWarning = getEl<HTMLSpanElement>("toggle-key-warning");
const settingsModelsLabel = getEl<HTMLLabelElement>("settings-models-label");
const refreshModelsBtn = getEl<HTMLButtonElement>("refresh-models-btn");
const settingsCustomModelInput = getEl<HTMLInputElement>("settings-custom-model");
const addCustomModelBtn = getEl<HTMLButtonElement>("add-custom-model-btn");
const modelsFeedback = getEl<HTMLParagraphElement>("models-feedback");

const legendSavedInstructions = getEl<HTMLLegendElement>(
  "legend-saved-instructions",
);
const settingsSavedInstructionsLabel = getEl<HTMLLabelElement>(
  "settings-saved-instructions-label",
);
const settingsSavedInstructionsInput = getEl<HTMLTextAreaElement>(
  "settings-saved-instructions",
);

const legendLanguages = getEl<HTMLLegendElement>("legend-languages");
const settingsLanguagesList = getEl<HTMLUListElement>("settings-languages-list");
const newLangCodeLabel = getEl<HTMLLabelElement>("new-lang-code-label");
const newLangCodeInput = getEl<HTMLInputElement>("new-lang-code");
const newLangNameLabel = getEl<HTMLLabelElement>("new-lang-name-label");
const newLangNameInput = getEl<HTMLInputElement>("new-lang-name");
const addLangBtn = getEl<HTMLButtonElement>("add-lang-btn");
const langFormError = getEl<HTMLParagraphElement>("lang-form-error");
const restoreDefaultLangsBtn = getEl<HTMLButtonElement>("restore-default-langs-btn");
const autosaveNote = getEl<HTMLSpanElement>("autosave-note");
const dialogCloseFooterBtn = getEl<HTMLButtonElement>("dialog-close-footer-btn");

function persistSettings(): void {
  saveSettings(settings);
  syncHeaderState();
  syncSavedRulesBadge();
}

function showInlineError(message: string, showSettingsCta = false): void {
  errorBannerText.textContent = message;
  errorOpenSettingsBtn.hidden = !showSettingsCta;
  errorBanner.hidden = false;
}

function hideInlineError(): void {
  errorBanner.hidden = true;
  errorBannerText.textContent = "";
  errorOpenSettingsBtn.hidden = true;
}

function syncSavedRulesBadge(): void {
  const t = getStrings(settings.uiLanguage);
  savedRulesBadge.textContent = t.savedRulesActiveBadge;
  savedRulesBadge.hidden = settings.savedInstructions.trim().length === 0;
}

function syncShortcutRecorderUi(): void {
  const t = getStrings(settings.uiLanguage);
  const mac = isMacPlatform();

  const recClip = recordingTarget === "clipboard";
  shortcutRecorderBtn.setAttribute("aria-pressed", String(recClip));
  if (recClip) {
    shortcutRecorderText.textContent = t.shortcutRecordingPrompt;
    delete shortcutRecorderBtn.dataset.disabled;
  } else {
    const isEmpty = settings.clipboardShortcut.trim().length === 0;
    shortcutRecorderBtn.dataset.disabled = String(isEmpty);
    shortcutRecorderText.textContent = formatShortcutForDisplay(
      settings.clipboardShortcut,
      mac,
      t.shortcutDisabled,
    );
  }
  disableShortcutBtn.disabled =
    !recClip && settings.clipboardShortcut.trim().length === 0;
  resetShortcutBtn.disabled =
    !recClip && settings.clipboardShortcut === DEFAULT_CLIPBOARD_SHORTCUT;

  const recOverlay = recordingTarget === "quickOverlay";
  quickOverlayRecorderBtn.setAttribute("aria-pressed", String(recOverlay));
  if (recOverlay) {
    quickOverlayRecorderText.textContent = t.shortcutRecordingPrompt;
    delete quickOverlayRecorderBtn.dataset.disabled;
  } else {
    const isEmpty = settings.quickOverlayShortcut.trim().length === 0;
    quickOverlayRecorderBtn.dataset.disabled = String(isEmpty);
    quickOverlayRecorderText.textContent = formatShortcutForDisplay(
      settings.quickOverlayShortcut,
      mac,
      t.shortcutDisabled,
    );
  }
  disableQuickOverlayBtn.disabled =
    !recOverlay && settings.quickOverlayShortcut.trim().length === 0;
  resetQuickOverlayBtn.disabled =
    !recOverlay &&
    settings.quickOverlayShortcut === DEFAULT_QUICK_OVERLAY_SHORTCUT;
}

async function applyShortcutChange(
  target: ShortcutTarget,
  nextShortcut: string,
): Promise<void> {
  const t = getStrings(settings.uiLanguage);
  const prevClip = settings.clipboardShortcut;
  const prevOverlay = settings.quickOverlayShortcut;

  const candidateClip = target === "clipboard" ? nextShortcut : prevClip;
  const candidateOverlay =
    target === "quickOverlay" ? nextShortcut : prevOverlay;

  if (
    candidateClip &&
    candidateOverlay &&
    candidateClip.toLowerCase() === candidateOverlay.toLowerCase()
  ) {
    recordingTarget = null;
    void syncGlobalShortcuts(prevClip, prevOverlay);
    syncShortcutRecorderUi();
    shortcutError.textContent = t.duplicateShortcutsError;
    shortcutError.hidden = false;
    return;
  }

  shortcutError.hidden = true;

  try {
    await syncGlobalShortcuts(candidateClip, candidateOverlay);
    settings.clipboardShortcut = candidateClip;
    settings.quickOverlayShortcut = candidateOverlay;
    saveSettings(settings);
    recordingTarget = null;
    syncShortcutRecorderUi();
  } catch (err) {
    recordingTarget = null;
    void syncGlobalShortcuts(prevClip, prevOverlay);
    syncShortcutRecorderUi();
    shortcutError.textContent =
      err instanceof Error ? err.message : String(err);
    shortcutError.hidden = false;
  }
}

function stopShortcutRecording(restoreNative = true): void {
  if (!recordingTarget) return;
  recordingTarget = null;
  shortcutError.hidden = true;
  if (restoreNative) {
    void syncGlobalShortcuts(
      settings.clipboardShortcut,
      settings.quickOverlayShortcut,
    );
  }
  syncShortcutRecorderUi();
}

function syncFormalityControl(): void {
  const idx = settings.formalityIndex;
  const label = getFormalityLabel(idx, settings.uiLanguage);
  const t = getStrings(settings.uiLanguage);

  formalitySlider.value = String(idx);
  formalitySlider.setAttribute("aria-valuetext", label);
  formalityCurrentBadge.textContent = label;

  const pct = (idx / 4) * 100;
  const fillStart = Math.min(50, pct);
  const fillEnd = Math.max(50, pct);
  formalitySlider.style.setProperty("--fill-start", `${fillStart}%`);
  formalitySlider.style.setProperty("--fill-end", `${fillEnd}%`);

  for (const btn of formalityStepButtons) {
    const step = Number(btn.dataset.step) as FormalityIndex;
    btn.textContent = t.formalityLevels[step];
    if (step === idx) {
      btn.dataset.active = "true";
    } else {
      delete btn.dataset.active;
    }
  }
}

function syncThemeButtonLabel(): void {
  const t = getStrings(settings.uiLanguage);
  const rendered = getCurrentlyRenderedTheme();
  themeToggleLabel.textContent =
    rendered === "dark" ? t.themeDark : t.themeLight;
  themeToggleBtn.setAttribute(
    "aria-label",
    rendered === "dark" ? t.themeSwitchToLight : t.themeSwitchToDark,
  );
}

function populateUiLanguageSelect(): void {
  settingsUiLangSelect.replaceChildren();
  for (const optInfo of UI_LANGUAGE_OPTIONS) {
    const opt = document.createElement("option");
    opt.value = optInfo.code;
    opt.textContent = optInfo.label;
    opt.selected = optInfo.code === settings.uiLanguage;
    settingsUiLangSelect.appendChild(opt);
  }
}

function applyUiLanguage(): void {
  const t = getStrings(settings.uiLanguage);

  document.documentElement.lang = settings.uiLanguage;
  document.documentElement.dir = t.dir;
  document.title = t.appTitle;

  headerModelLabel.textContent = t.activeModelAria;
  openSettingsLabel.textContent = t.settings;
  apiKeyWarningSr.textContent = t.missingApiKeyWarning;

  errorOpenSettingsBtn.textContent = t.configureApiKey;
  errorDismissBtn.setAttribute("aria-label", t.dismissErrorAria);

  targetLangsHeading.textContent = t.targetLanguages;
  manageLangsShortcutBtn.textContent = t.manageLanguages;

  sourceInputLabel.textContent = t.sourceText;
  clearSourceLabel.textContent = t.clear;
  sourceInput.placeholder = t.sourcePlaceholder;

  formalityLabel.textContent = t.formalityLabel;
  syncFormalityControl();

  customInstructionsLabel.textContent = t.customInstructionsLabel;
  customInstructionsInput.placeholder = t.customInstructionsPlaceholder;
  syncSavedRulesBadge();

  shortcutPrefix.textContent = t.shortcutPrefix;
  shortcutKbd.textContent = `${isMacPlatform() ? "⌘" : "Ctrl"} + ${t.enterKey}`;
  trayBackgroundHint.textContent = t.trayBackgroundHint;
  cancelTranslateBtn.textContent = t.cancel;

  metaModelLabel.textContent = t.metaModel;
  metaDurationLabel.textContent = t.metaResponseTime;
  metaFormatLabel.textContent = t.metaDetectedFormat;
  resultsHeading.textContent = t.generatedTranslationsHeading;

  // Settings Modal
  settingsTitle.textContent = t.settings;
  dialogCloseXBtn.setAttribute("aria-label", t.closeSettingsAria);
  legendInterface.textContent = t.interfaceSection;
  settingsUiLangLabel.textContent = t.interfaceLanguage;
  settingsUiLangSelect.value = settings.uiLanguage;

  legendClipboardShortcut.textContent = t.clipboardShortcutSection;
  settingsShortcutLabel.textContent = t.clipboardShortcutLabel;
  resetShortcutBtn.textContent = t.shortcutResetDefaultBtn;
  disableShortcutBtn.textContent = t.shortcutDisableBtn;
  settingsQuickOverlayLabel.textContent = t.quickOverlayShortcutLabel;
  resetQuickOverlayBtn.textContent = t.quickOverlayResetDefaultBtn;
  disableQuickOverlayBtn.textContent = t.shortcutDisableBtn;
  syncShortcutRecorderUi();

  legendAi.textContent = t.aiSection;
  settingsProviderLabel.textContent = t.activeAiService;
  optProviderGemini.textContent = t.providerGemini;
  optProviderOpenai.textContent = t.providerOpenAi;
  optProviderAnthropic.textContent = t.providerAnthropic;
  optProviderCustom.textContent = t.providerCustom;

  settingsBaseUrlLabel.textContent = t.baseUrlLabel;
  presetOllamaBtn.textContent = t.presetLocalOllama;
  toggleKeyWarning.textContent = t.showKeyScreenReaderWarning;

  const isKeyShown =
    toggleApiKeyVisibilityBtn.getAttribute("aria-pressed") === "true";
  toggleKeyText.textContent = isKeyShown ? t.hide : t.show;
  toggleApiKeyVisibilityBtn.setAttribute(
    "aria-label",
    isKeyShown ? t.hideApiKeyAria : t.showApiKeyAria,
  );

  settingsModelsLabel.textContent = t.headerModelsLabel;
  refreshModelsBtn.textContent = t.fetchModelsFromApi;
  settingsCustomModelInput.placeholder = t.customModelPlaceholder;
  addCustomModelBtn.textContent = t.addModel;

  legendSavedInstructions.textContent = t.savedInstructionsSection;
  settingsSavedInstructionsLabel.textContent = t.savedInstructionsLabel;
  settingsSavedInstructionsInput.placeholder = t.savedInstructionsPlaceholder;

  legendLanguages.textContent = t.languagesSection;
  newLangCodeLabel.textContent = t.langCodeLabel;
  newLangNameLabel.textContent = t.langNameLabel;
  newLangNameInput.placeholder = t.langNamePlaceholder;
  addLangBtn.textContent = t.addLanguage;
  restoreDefaultLangsBtn.textContent = t.restoreDefaults;
  autosaveNote.textContent = t.autosaveNote;
  dialogCloseFooterBtn.textContent = t.closeEsc;

  syncThemeButtonLabel();
  syncHeaderState();
  syncSettingsProviderFields();
  renderLanguagePills();
  renderSettingsLanguagesList();
  syncSourceStatsAndFormat();
  syncTranslateButtonState(cardStates.some((c) => c.status === "retrying"));
  renderMetadataBar();
  renderOutputCards();

  void syncNativeTrayLabels({
    toggle: t.trayToggle,
    settings: t.traySettings,
    quit: t.trayQuit,
    tooltip: t.trayTooltip,
  });
}

function getActiveProviderKeyLabel(providerId: ProviderId): string {
  const t = getStrings(settings.uiLanguage);
  if (providerId === "custom") {
    return t.optionalLocalKeyLabel;
  }
  return PROVIDER_CATALOG[providerId].keyLabel;
}

function syncHeaderState(): void {
  const t = getStrings(settings.uiLanguage);
  const providerId = settings.activeProvider;
  const meta = PROVIDER_CATALOG[providerId];
  const provSettings = settings.providers[providerId];

  activeProviderBadge.textContent = meta.shortName;

  headerModelSelect.replaceChildren();
  for (const modelId of provSettings.availableModels) {
    const opt = document.createElement("option");
    opt.value = modelId;
    opt.textContent = modelId;
    opt.selected = modelId === provSettings.selectedModel;
    headerModelSelect.appendChild(opt);
  }

  const missingKey = isProviderApiKeyMissing(settings, providerId);
  apiKeyWarningBadge.hidden = !missingKey;
  if (missingKey) {
    openSettingsBtn.dataset.missingKey = "true";
    openSettingsBtn.setAttribute(
      "aria-label",
      t.settingsMissingKeyAria(meta.keyLabel),
    );
  } else {
    delete openSettingsBtn.dataset.missingKey;
    openSettingsBtn.setAttribute("aria-label", t.settings);
  }
}

function renderLanguagePills(): void {
  const t = getStrings(settings.uiLanguage);
  languagePillsContainer.replaceChildren();

  const visibleLangs = settings.languages.filter((l) => l.visible);
  const activeCount = visibleLangs.filter((l) => l.active).length;

  selectedLangsCount.textContent = t.activeCount(
    activeCount,
    formatInt(activeCount),
  );

  const allSelected = visibleLangs.length > 0 && activeCount === visibleLangs.length;
  selectAllLangsBtn.textContent = allSelected ? t.deselectAll : t.selectAll;
  selectAllLangsBtn.disabled = visibleLangs.length === 0;

  if (visibleLangs.length === 0) {
    const emptyHint = document.createElement("span");
    emptyHint.className = "field-hint";
    emptyHint.textContent = t.noVisibleLanguages;
    languagePillsContainer.appendChild(emptyHint);
    return;
  }

  for (const lang of visibleLangs) {
    const displayName = resolveLanguageDisplayName(
      lang.code,
      lang.name,
      settings.uiLanguage,
    );

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "lang-pill";
    pill.setAttribute("aria-pressed", String(lang.active));

    const codeSpan = document.createElement("span");
    codeSpan.className = "lang-pill-code";
    codeSpan.textContent = lang.code;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = displayName;

    pill.append(codeSpan, nameSpan);
    pill.addEventListener("click", () => {
      lang.active = !lang.active;
      persistSettings();
      renderLanguagePills();
    });

    languagePillsContainer.appendChild(pill);
  }
}

function syncSourceStatsAndFormat(): void {
  const t = getStrings(settings.uiLanguage);
  const val = sourceInput.value;
  const len = [...val].length;

  charCounter.textContent = t.charCount(len, formatInt(len));
  clearSourceBtn.disabled = val.length === 0;

  currentFormat = detectInputFormat(val);
  formatBadge.dataset.format = currentFormat;
  formatBadge.textContent = getFormatBadgeLabel(
    currentFormat,
    settings.uiLanguage,
  );

  const isCodeLike = currentFormat === "html" || currentFormat === "markdown";
  sourceInput.dataset.codeLike = String(currentFormat === "html");
  sourceInput.spellcheck = !isCodeLike;
}

function renderMetadataBar(): void {
  if (!lastRunMetadata) {
    metadataBar.hidden = true;
    return;
  }

  metadataBar.hidden = false;
  metaModel.textContent = `${lastRunMetadata.providerName} · ${lastRunMetadata.model}`;
  metaDuration.textContent = formatDuration(lastRunMetadata.durationMs);
  metaFormat.textContent = getFormatBadgeLabel(
    lastRunMetadata.format,
    settings.uiLanguage,
  );
}

function createCopyIcon(isCheck: boolean): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "14");
  svg.setAttribute("height", "14");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2.2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  if (isCheck) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M20 6 9 17l-5-5");
    svg.appendChild(path);
  } else {
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("width", "14");
    rect.setAttribute("height", "14");
    rect.setAttribute("x", "8");
    rect.setAttribute("y", "8");
    rect.setAttribute("rx", "2");
    rect.setAttribute("ry", "2");
    const path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
    );
    svg.append(rect, path);
  }
  return svg;
}

function renderOutputCards(): void {
  const t = getStrings(settings.uiLanguage);
  resultsGrid.replaceChildren();

  if (cardStates.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = t.emptyResults;
    resultsGrid.appendChild(empty);
    return;
  }

  const outputFormat = lastRunMetadata?.format ?? currentFormat;
  const isRawMarkup = outputFormat === "html" || outputFormat === "markdown";

  for (const card of cardStates) {
    const displayName = resolveLanguageDisplayName(
      card.code,
      card.name,
      settings.uiLanguage,
    );

    const article = document.createElement("article");
    article.className = "translation-card";
    article.dataset.status = card.status;
    article.dataset.langCode = card.code;

    const header = document.createElement("div");
    header.className = "card-header";

    const langInfo = document.createElement("div");
    langInfo.className = "card-lang-info";

    const codeBadge = document.createElement("span");
    codeBadge.className = "card-lang-code";
    codeBadge.textContent = card.code;

    const textareaId = `output-textarea-${card.code.toLowerCase()}`;
    const nameLabel = document.createElement("label");
    nameLabel.className = "card-lang-name";
    nameLabel.htmlFor = textareaId;
    nameLabel.textContent = displayName;

    langInfo.append(codeBadge, nameLabel);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const statusPill = document.createElement("span");
    statusPill.className = "card-meta-pill";
    if (card.status === "loading") {
      statusPill.textContent = t.cardTranslating;
    } else if (card.status === "retrying") {
      statusPill.dataset.retrying = "true";
      statusPill.textContent = t.cardRetry(card.retryAttempt ?? 1);
    } else if (card.durationMs !== undefined) {
      statusPill.textContent = formatDuration(card.durationMs);
    }

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-btn";
    copyBtn.disabled =
      card.status === "loading" || card.status === "retrying" || !card.output;
    copyBtn.setAttribute("aria-label", t.copyLangAria(displayName));

    const copyLabel = document.createElement("span");
    copyLabel.textContent = t.copy;
    copyBtn.append(createCopyIcon(false), copyLabel);

    copyBtn.addEventListener("click", async () => {
      if (!card.output) return;
      const curT = getStrings(settings.uiLanguage);
      try {
        await navigator.clipboard.writeText(card.output);
        copyBtn.dataset.copied = "true";
        copyBtn.replaceChildren(createCopyIcon(true));
        const copiedSpan = document.createElement("span");
        copiedSpan.textContent = curT.copied;
        copyBtn.appendChild(copiedSpan);

        const prevTimer = copyFeedbackTimers.get(card.code);
        if (prevTimer) window.clearTimeout(prevTimer);

        const timer = window.setTimeout(() => {
          const resetT = getStrings(settings.uiLanguage);
          delete copyBtn.dataset.copied;
          copyBtn.replaceChildren(createCopyIcon(false));
          const resetSpan = document.createElement("span");
          resetSpan.textContent = resetT.copy;
          copyBtn.appendChild(resetSpan);
          copyFeedbackTimers.delete(card.code);
        }, 2000);
        copyFeedbackTimers.set(card.code, timer);
      } catch {
        showInlineError(curT.clipboardError);
      }
    });

    actions.append(statusPill, copyBtn);
    header.append(langInfo, actions);
    article.appendChild(header);

    if (card.status === "error" && card.errorMessage) {
      const errBox = document.createElement("div");
      errBox.className = "card-error-msg";
      errBox.textContent = card.errorMessage;
      article.appendChild(errBox);
    }

    const textarea = document.createElement("textarea");
    textarea.id = textareaId;
    textarea.className = "output-textarea";
    textarea.lang = card.code.toLowerCase();
    textarea.dir = "auto";
    textarea.rows = 4;
    textarea.spellcheck = !isRawMarkup;
    textarea.dataset.codeLike = String(outputFormat === "html");
    textarea.placeholder =
      card.status === "loading" || card.status === "retrying"
        ? t.generatingPlaceholder
        : t.noOutputPlaceholder;
    textarea.value = card.output;
    textarea.readOnly = card.status === "loading" || card.status === "retrying";

    textarea.addEventListener("input", () => {
      card.output = textarea.value;
      copyBtn.disabled = textarea.value.length === 0;
    });

    article.appendChild(textarea);
    resultsGrid.appendChild(article);
  }
}

function syncTranslateButtonState(retryingAny = false): void {
  const t = getStrings(settings.uiLanguage);
  translateBtn.disabled = isTranslating;
  translateSpinner.hidden = !isTranslating;
  translateIcon.hidden = isTranslating;
  cancelTranslateBtn.hidden = !isTranslating;

  if (!isTranslating) {
    translateBtnLabel.textContent = t.translateSimultaneously;
  } else if (retryingAny) {
    translateBtnLabel.textContent = t.retryingBackoff;
  } else {
    translateBtnLabel.textContent = t.translating;
  }
}

async function handleTranslateSubmit(): Promise<void> {
  if (isTranslating) return;
  const t = getStrings(settings.uiLanguage);

  hideInlineError();
  const sourceText = sourceInput.value;
  if (!sourceText.trim()) {
    showInlineError(t.emptySourceError);
    sourceInput.focus();
    return;
  }

  const targetLanguages = settings.languages.filter((l) => l.visible && l.active);
  if (targetLanguages.length === 0) {
    showInlineError(t.noTargetLangError);
    return;
  }

  const providerId = settings.activeProvider;
  if (isProviderApiKeyMissing(settings, providerId)) {
    showInlineError(
      t.missingApiKeyError(PROVIDER_CATALOG[providerId].keyLabel),
      true,
    );
    return;
  }

  const detectedFormat = detectInputFormat(sourceText);
  const provSettings = settings.providers[providerId];
  const providerMeta = PROVIDER_CATALOG[providerId];

  isTranslating = true;
  activeAbortController = new AbortController();
  syncTranslateButtonState(false);

  cardStates = targetLanguages.map((lang) => ({
    code: lang.code,
    name: lang.name,
    status: "loading",
    output: "",
  }));
  lastRunMetadata = null;
  renderMetadataBar();
  renderOutputCards();

  try {
    const summary = await translateSimultaneously({
      settings,
      sourceText,
      format: detectedFormat,
      targetLanguages,
      sessionInstructions: customInstructionsInput.value,
      signal: activeAbortController.signal,
      callbacks: {
        onCardRetry: (code, attempt) => {
          const target = cardStates.find((c) => c.code === code);
          if (target) {
            target.status = "retrying";
            target.retryAttempt = attempt;
          }
          syncTranslateButtonState(true);
          renderOutputCards();
        },
        onCardSuccess: ({ code, output, durationMs }) => {
          const target = cardStates.find((c) => c.code === code);
          if (target) {
            target.status = "success";
            target.output = output;
            target.durationMs = durationMs;
            target.errorMessage = undefined;
          }
          renderOutputCards();
        },
        onCardError: (code, errorMessage, durationMs) => {
          const target = cardStates.find((c) => c.code === code);
          if (target) {
            target.status = "error";
            target.errorMessage = errorMessage;
            target.durationMs = durationMs;
          }
          renderOutputCards();
        },
      },
    });

    lastRunMetadata = {
      providerId,
      providerName: providerMeta.name,
      model: provSettings.selectedModel,
      durationMs: summary.durationMs,
      format: detectedFormat,
      completedCount: summary.succeeded,
      totalCount: targetLanguages.length,
    };
    renderMetadataBar();

    if (summary.failed > 0 && summary.firstError) {
      const curT = getStrings(settings.uiLanguage);
      const missingOrInvalidKey = /401|403|API Key/i.test(summary.firstError);
      showInlineError(
        summary.failed === targetLanguages.length
          ? summary.firstError
          : curT.partialFailureError(
              summary.failed,
              targetLanguages.length,
              summary.firstError,
            ),
        missingOrInvalidKey,
      );
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      for (const c of cardStates) {
        if (c.status === "loading" || c.status === "retrying") {
          c.status = "idle";
        }
      }
      renderOutputCards();
    } else {
      const msg =
        err instanceof Error ? err.message : "Translation error.";
      showInlineError(msg, /API Key/i.test(msg));
    }
  } finally {
    isTranslating = false;
    activeAbortController = null;
    syncTranslateButtonState(false);
  }
}

/* ===========================
   Settings Modal Logic
   =========================== */

function maskApiKeyInput(): void {
  const t = getStrings(settings.uiLanguage);
  settingsApiKeyInput.type = "password";
  toggleApiKeyVisibilityBtn.setAttribute("aria-pressed", "false");
  toggleApiKeyVisibilityBtn.setAttribute("aria-label", t.showApiKeyAria);
  toggleKeyText.textContent = t.show;
}

function syncSettingsProviderFields(): void {
  const t = getStrings(settings.uiLanguage);
  const providerId = settings.activeProvider;
  const meta = PROVIDER_CATALOG[providerId];
  const prov = settings.providers[providerId];

  settingsProviderSelect.value = providerId;
  settingsApiKeyLabel.textContent = getActiveProviderKeyLabel(providerId);
  settingsApiKeyInput.placeholder =
    providerId === "custom"
      ? t.optionalLocalKeyPlaceholder
      : meta.keyPlaceholder;
  settingsApiKeyInput.value = prov.apiKey;

  customBaseUrlGroup.hidden = providerId !== "custom";
  if (providerId === "custom") {
    settingsBaseUrl.value = prov.baseUrl ?? meta.defaultBaseUrl ?? "";
  }

  settingsSavedInstructionsInput.value = settings.savedInstructions;
  modelsFeedback.hidden = true;
}

function renderSettingsLanguagesList(): void {
  const t = getStrings(settings.uiLanguage);
  settingsLanguagesList.replaceChildren();

  for (const lang of settings.languages) {
    const displayName = resolveLanguageDisplayName(
      lang.code,
      lang.name,
      settings.uiLanguage,
    );

    const li = document.createElement("li");
    li.className = "settings-lang-item";

    const left = document.createElement("div");
    left.className = "settings-lang-check-wrap";

    const checkboxId = `lang-vis-${lang.code.toLowerCase()}`;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = checkboxId;
    checkbox.checked = lang.visible;
    checkbox.addEventListener("change", () => {
      lang.visible = checkbox.checked;
      lang.active = checkbox.checked;
      persistSettings();
      renderLanguagePills();
    });

    const label = document.createElement("label");
    label.htmlFor = checkboxId;
    label.className = "settings-lang-label";

    const codeBadge = document.createElement("span");
    codeBadge.className = "card-lang-code";
    codeBadge.textContent = lang.code;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = displayName;

    label.append(codeBadge, nameSpan);
    left.append(checkbox, label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-clear";
    removeBtn.textContent = t.remove;
    removeBtn.setAttribute(
      "aria-label",
      t.removeLangAria(displayName, lang.code),
    );
    removeBtn.disabled = settings.languages.length <= 1;
    removeBtn.addEventListener("click", () => {
      if (settings.languages.length <= 1) return;
      settings.languages = settings.languages.filter((l) => l.code !== lang.code);
      persistSettings();
      renderSettingsLanguagesList();
      renderLanguagePills();
    });

    li.append(left, removeBtn);
    settingsLanguagesList.appendChild(li);
  }
}

function openSettingsModal(focusInstructions = false): void {
  stopShortcutRecording(true);
  maskApiKeyInput();
  syncSettingsProviderFields();
  syncShortcutRecorderUi();
  renderSettingsLanguagesList();
  langFormError.hidden = true;
  shortcutError.hidden = true;

  if (!settingsDialog.open) {
    settingsDialog.showModal();
  }

  if (focusInstructions) {
    settingsSavedInstructionsInput.focus();
  }
}

function handleAddLanguage(): void {
  const t = getStrings(settings.uiLanguage);
  const rawCode = newLangCodeInput.value.trim().toUpperCase();
  const rawName = newLangNameInput.value.trim();

  if (!rawCode || !/^[A-Z]{2,4}(?:-[A-Z0-9]{2,4})?$/.test(rawCode)) {
    langFormError.textContent = t.invalidLangCodeError;
    langFormError.hidden = false;
    newLangCodeInput.focus();
    return;
  }

  if (!rawName) {
    langFormError.textContent = t.emptyLangNameError;
    langFormError.hidden = false;
    newLangNameInput.focus();
    return;
  }

  if (settings.languages.some((l) => l.code === rawCode)) {
    langFormError.textContent = t.duplicateLangCodeError(rawCode);
    langFormError.hidden = false;
    newLangCodeInput.focus();
    return;
  }

  langFormError.hidden = true;
  settings.languages.push({
    code: rawCode,
    name: rawName,
    visible: true,
    active: true,
  });

  newLangCodeInput.value = "";
  newLangNameInput.value = "";

  persistSettings();
  renderSettingsLanguagesList();
  renderLanguagePills();
}

function setupLightDismissFallback(dialog: HTMLDialogElement): void {
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const isOutside = (e: PointerEvent): boolean => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOutside = e.target === dialog && isOutside(e);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && e.target === dialog && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }
}

function init(): void {
  applyMetaColorScheme(getStoredThemeOverride());
  populateUiLanguageSelect();

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => {
      syncThemeButtonLabel();
    });

  window.addEventListener("storage", (e) => {
    if (e.key === COLOR_SCHEME_STORAGE_KEY) {
      applyMetaColorScheme(getStoredThemeOverride());
      syncThemeButtonLabel();
    }
  });

  setupLightDismissFallback(settingsDialog);
  applyUiLanguage();

  // Register stored global shortcuts in Tauri
  void syncGlobalShortcuts(
    settings.clipboardShortcut,
    settings.quickOverlayShortcut,
  ).catch((err) => {
    shortcutError.textContent =
      err instanceof Error ? err.message : String(err);
    shortcutError.hidden = false;
  });

  // Header Events
  headerModelSelect.addEventListener("change", () => {
    const prov = settings.providers[settings.activeProvider];
    prov.selectedModel = headerModelSelect.value;
    persistSettings();
  });

  themeToggleBtn.addEventListener("click", () => {
    toggleColorScheme();
    syncThemeButtonLabel();
  });

  openSettingsBtn.addEventListener("click", () => openSettingsModal(false));
  manageLangsShortcutBtn.addEventListener("click", () => openSettingsModal(false));
  savedRulesBadge.addEventListener("click", () => openSettingsModal(true));
  errorOpenSettingsBtn.addEventListener("click", () => {
    hideInlineError();
    openSettingsModal(false);
  });
  errorDismissBtn.addEventListener("click", hideInlineError);

  selectAllLangsBtn.addEventListener("click", () => {
    const visible = settings.languages.filter((l) => l.visible);
    const allActive = visible.every((l) => l.active);
    for (const lang of visible) {
      lang.active = !allActive;
    }
    persistSettings();
    renderLanguagePills();
  });

  // Formality Slider & Step Buttons
  formalitySlider.addEventListener("input", () => {
    settings.formalityIndex = Number(formalitySlider.value) as FormalityIndex;
    saveSettings(settings);
    syncFormalityControl();
  });

  for (const btn of formalityStepButtons) {
    btn.addEventListener("click", () => {
      settings.formalityIndex = Number(btn.dataset.step) as FormalityIndex;
      saveSettings(settings);
      syncFormalityControl();
    });
  }

  // Source input & tools
  sourceInput.addEventListener("input", () => {
    syncSourceStatsAndFormat();
    if (sourceInput.value.trim()) {
      hideInlineError();
    }
  });

  clearSourceBtn.addEventListener("click", () => {
    sourceInput.value = "";
    syncSourceStatsAndFormat();
    sourceInput.focus();
  });

  translateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    void handleTranslateSubmit();
  });

  cancelTranslateBtn.addEventListener("click", () => {
    activeAbortController?.abort();
  });

  // Capture-phase keydown handler for Shortcut Recording & Cmd/Ctrl+Enter
  document.addEventListener(
    "keydown",
    (e) => {
      if (recordingTarget) {
        e.preventDefault();
        e.stopPropagation();

        if (e.key === "Escape") {
          stopShortcutRecording(true);
          return;
        }

        const parsed = keyboardEventToShortcut(e);
        if (parsed.isModifierOnly) {
          return;
        }
        if (parsed.missingModifier) {
          const t = getStrings(settings.uiLanguage);
          shortcutError.textContent = t.shortcutNeedsModifierError;
          shortcutError.hidden = false;
          return;
        }
        if (parsed.shortcut) {
          void applyShortcutChange(recordingTarget, parsed.shortcut);
        }
        return;
      }

      if (settingsDialog.open) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        translateForm.requestSubmit();
      }
    },
    { capture: true },
  );

  // Guard Esc cancel on <dialog> while recording a shortcut
  settingsDialog.addEventListener("cancel", (e) => {
    if (recordingTarget) {
      e.preventDefault();
      stopShortcutRecording(true);
    }
  });

  settingsDialog.addEventListener("close", () => {
    stopShortcutRecording(true);
    settingsDialog.returnValue = "";
    maskApiKeyInput();
  });

  // Global Shortcut Recorder controls
  function toggleRecorderFor(target: ShortcutTarget): void {
    shortcutError.hidden = true;
    if (recordingTarget === target) {
      stopShortcutRecording(true);
    } else {
      recordingTarget = target;
      // Pause global shortcuts while recording so pressing current combo is captured cleanly
      void syncGlobalShortcuts("", "");
      syncShortcutRecorderUi();
    }
  }

  shortcutRecorderBtn.addEventListener("click", () =>
    toggleRecorderFor("clipboard"),
  );
  quickOverlayRecorderBtn.addEventListener("click", () =>
    toggleRecorderFor("quickOverlay"),
  );

  shortcutRecorderBtn.addEventListener("blur", () => {
    if (recordingTarget === "clipboard") {
      stopShortcutRecording(true);
    }
  });
  quickOverlayRecorderBtn.addEventListener("blur", () => {
    if (recordingTarget === "quickOverlay") {
      stopShortcutRecording(true);
    }
  });

  resetShortcutBtn.addEventListener("click", () => {
    void applyShortcutChange("clipboard", DEFAULT_CLIPBOARD_SHORTCUT);
  });
  disableShortcutBtn.addEventListener("click", () => {
    void applyShortcutChange("clipboard", "");
  });

  resetQuickOverlayBtn.addEventListener("click", () => {
    void applyShortcutChange("quickOverlay", DEFAULT_QUICK_OVERLAY_SHORTCUT);
  });
  disableQuickOverlayBtn.addEventListener("click", () => {
    void applyShortcutChange("quickOverlay", "");
  });

  settingsUiLangSelect.addEventListener("change", () => {
    settings.uiLanguage = settingsUiLangSelect.value as UiLanguage;
    saveSettings(settings);
    langFormError.hidden = true;
    applyUiLanguage();
  });

  settingsProviderSelect.addEventListener("change", () => {
    settings.activeProvider = settingsProviderSelect.value as ProviderId;
    maskApiKeyInput();
    persistSettings();
    syncSettingsProviderFields();
  });

  settingsApiKeyInput.addEventListener("input", () => {
    settings.providers[settings.activeProvider].apiKey =
      settingsApiKeyInput.value;
    persistSettings();
  });

  settingsBaseUrl.addEventListener("input", () => {
    settings.providers.custom.baseUrl = settingsBaseUrl.value.trim();
    persistSettings();
  });

  settingsSavedInstructionsInput.addEventListener("input", () => {
    settings.savedInstructions = settingsSavedInstructionsInput.value;
    persistSettings();
  });

  for (const chip of document.querySelectorAll<HTMLButtonElement>("[data-preset-url]")) {
    chip.addEventListener("click", () => {
      const preset = chip.dataset.presetUrl ?? "";
      settingsBaseUrl.value = preset;
      settings.providers.custom.baseUrl = preset;
      persistSettings();
    });
  }

  toggleApiKeyVisibilityBtn.addEventListener("click", () => {
    const t = getStrings(settings.uiLanguage);
    const currentlyShown =
      toggleApiKeyVisibilityBtn.getAttribute("aria-pressed") === "true";
    const nextShown = !currentlyShown;
    settingsApiKeyInput.type = nextShown ? "text" : "password";
    toggleApiKeyVisibilityBtn.setAttribute("aria-pressed", String(nextShown));
    toggleApiKeyVisibilityBtn.setAttribute(
      "aria-label",
      nextShown ? t.hideApiKeyAria : t.showApiKeyAria,
    );
    toggleKeyText.textContent = nextShown ? t.hide : t.show;
  });

  addCustomModelBtn.addEventListener("click", () => {
    const t = getStrings(settings.uiLanguage);
    const newModel = settingsCustomModelInput.value.trim();
    if (!newModel) return;

    const prov = settings.providers[settings.activeProvider];
    if (!prov.availableModels.includes(newModel)) {
      prov.availableModels.unshift(newModel);
    }
    prov.selectedModel = newModel;
    settingsCustomModelInput.value = "";
    persistSettings();

    modelsFeedback.textContent = t.modelAddedFeedback(newModel);
    modelsFeedback.hidden = false;
  });

  settingsCustomModelInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      addCustomModelBtn.click();
    }
  });

  refreshModelsBtn.addEventListener("click", async () => {
    const t = getStrings(settings.uiLanguage);
    const providerId = settings.activeProvider;
    refreshModelsBtn.disabled = true;
    modelsFeedback.textContent = t.loadingModelsFeedback;
    modelsFeedback.hidden = false;

    try {
      const liveModels = await fetchLiveModelsForProvider(settings, providerId);
      const prov = settings.providers[providerId];
      prov.availableModels = liveModels;
      if (!liveModels.includes(prov.selectedModel)) {
        prov.selectedModel = liveModels[0];
      }
      persistSettings();
      const afterT = getStrings(settings.uiLanguage);
      modelsFeedback.textContent = afterT.modelsLoadedFeedback(liveModels.length);
    } catch (err) {
      modelsFeedback.textContent =
        err instanceof Error ? err.message : "Failed to load models.";
    } finally {
      refreshModelsBtn.disabled = false;
    }
  });

  addLangBtn.addEventListener("click", handleAddLanguage);
  for (const inp of [newLangCodeInput, newLangNameInput]) {
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (e.isComposing || e.keyCode === 229) return;
        handleAddLanguage();
      }
    });
    inp.addEventListener("input", () => {
      langFormError.hidden = true;
    });
  }

  restoreDefaultLangsBtn.addEventListener("click", () => {
    settings.languages = createDefaultLanguages();
    langFormError.hidden = true;
    persistSettings();
    renderSettingsLanguagesList();
    renderLanguagePills();
  });

  if (isTauriRuntime()) {
    void listen("tray:open-settings", () => {
      openSettingsModal(false);
    });

    void listen<{ text: string }>("shortcut:translate-clipboard", (event) => {
      stopShortcutRecording(true);
      if (settingsDialog.open) {
        settingsDialog.close();
      }

      const clipboardText = event.payload?.text ?? "";
      const t = getStrings(settings.uiLanguage);

      if (!clipboardText.trim()) {
        showInlineError(t.emptyClipboardError);
        sourceInput.focus();
        return;
      }

      if (isTranslating) {
        activeAbortController?.abort();
      }

      sourceInput.value = clipboardText;
      syncSourceStatsAndFormat();
      // Schedule on next tick so any aborted translation finishes its cleanup
      window.setTimeout(() => {
        void handleTranslateSubmit();
      }, 0);
    });
  }
}

init();
