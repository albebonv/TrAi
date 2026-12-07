import type { DetectedFormat, FormalityIndex, UiLanguage } from "../types";

export interface UiLanguageOption {
  code: UiLanguage;
  label: string;
}

export const UI_LANGUAGE_OPTIONS: readonly UiLanguageOption[] = [
  { code: "en", label: "English" },
  { code: "it", label: "Italiano (Italian)" },
  { code: "de", label: "Deutsch (German)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "fr", label: "Français (French)" },
  { code: "ru", label: "Русский (Russian)" },
  { code: "zh", label: "中文 (Chinese)" },
  { code: "ja", label: "日本語 (Japanese)" },
  { code: "ar", label: "العربية (Arabic)" },
];

export interface UiStrings {
  dir: "ltr" | "rtl";
  appTitle: string;
  activeModelAria: string;
  themeLight: string;
  themeDark: string;
  themeSwitchToLight: string;
  themeSwitchToDark: string;
  settings: string;
  missingApiKeyWarning: string;
  settingsMissingKeyAria: (keyLabel: string) => string;

  configureApiKey: string;
  dismissErrorAria: string;
  emptySourceError: string;
  noTargetLangError: string;
  missingApiKeyError: (keyLabel: string) => string;
  partialFailureError: (failed: number, total: number, firstError: string) => string;
  clipboardError: string;

  targetLanguages: string;
  activeCount: (count: number, formatted: string) => string;
  selectAll: string;
  deselectAll: string;
  manageLanguages: string;
  noVisibleLanguages: string;

  sourceText: string;
  formatPlain: string;
  formatHtml: string;
  formatMarkdown: string;
  charCount: (count: number, formatted: string) => string;
  clear: string;
  sourcePlaceholder: string;

  formalityLabel: string;
  formalityLevels: readonly [string, string, string, string, string];

  customInstructionsLabel: string;
  customInstructionsPlaceholder: string;
  savedRulesActiveBadge: string;

  shortcutPrefix: string;
  enterKey: string;
  trayBackgroundHint: string;
  cancel: string;
  translateSimultaneously: string;
  translating: string;
  retryingBackoff: string;

  generatedTranslationsHeading: string;
  metaModel: string;
  metaResponseTime: string;
  metaDetectedFormat: string;
  emptyResults: string;
  cardTranslating: string;
  cardRetry: (attempt: number) => string;
  copy: string;
  copied: string;
  copyLangAria: (langName: string) => string;
  generatingPlaceholder: string;
  noOutputPlaceholder: string;

  closeSettingsAria: string;
  interfaceSection: string;
  interfaceLanguage: string;
  aiSection: string;
  activeAiService: string;
  providerGemini: string;
  providerOpenAi: string;
  providerAnthropic: string;
  providerCustom: string;
  baseUrlLabel: string;
  presetLocalOllama: string;
  optionalLocalKeyLabel: string;
  optionalLocalKeyPlaceholder: string;
  show: string;
  hide: string;
  showApiKeyAria: string;
  hideApiKeyAria: string;
  showKeyScreenReaderWarning: string;
  headerModelsLabel: string;
  fetchModelsFromApi: string;
  customModelPlaceholder: string;
  addModel: string;
  modelAddedFeedback: (model: string) => string;
  loadingModelsFeedback: string;
  modelsLoadedFeedback: (count: number) => string;

  savedInstructionsSection: string;
  savedInstructionsLabel: string;
  savedInstructionsPlaceholder: string;

  clipboardShortcutSection: string;
  clipboardShortcutLabel: string;
  shortcutRecordingPrompt: string;
  shortcutDisabled: string;
  shortcutDisableBtn: string;
  shortcutResetDefaultBtn: string;
  shortcutNeedsModifierError: string;
  emptyClipboardError: string;
  quickOverlayShortcutLabel: string;
  quickOverlayResetDefaultBtn: string;
  duplicateShortcutsError: string;
  overlayTitle: string;
  overlayTranslatingTo: (langName: string) => string;
  overlaySuccessTitle: string;
  overlayNoActiveLangs: string;
  overlayBackBtn: string;

  languagesSection: string;
  remove: string;
  removeLangAria: (name: string, code: string) => string;
  langCodeLabel: string;
  langNameLabel: string;
  langNamePlaceholder: string;
  addLanguage: string;
  invalidLangCodeError: string;
  emptyLangNameError: string;
  duplicateLangCodeError: (code: string) => string;
  restoreDefaults: string;
  autosaveNote: string;
  closeEsc: string;

  trayToggle: string;
  traySettings: string;
  trayQuit: string;
  trayTooltip: string;

  defaultLangNames: Record<string, string>;
}

export const TRANSLATIONS: Record<UiLanguage, UiStrings> = {
  en: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Active AI model",
    themeLight: "Light",
    themeDark: "Dark",
    themeSwitchToLight: "Dark theme active. Click to switch to light theme",
    themeSwitchToDark: "Light theme active. Click to switch to dark theme",
    settings: "Settings",
    missingApiKeyWarning: "Warning: API Key not configured",
    settingsMissingKeyAria: (k) => `Settings (${k} not configured)`,

    configureApiKey: "Configure API Key",
    dismissErrorAria: "Dismiss error alert",
    emptySourceError: "Please enter source text to translate.",
    noTargetLangError: "Select at least one target language using the pills above.",
    missingApiKeyError: (k) =>
      `Missing API Key: configure your ${k} in Settings before translating.`,
    partialFailureError: (f, t, err) =>
      `${f} of ${t} translations failed: ${err}`,
    clipboardError: "Unable to copy to clipboard.",

    targetLanguages: "Target languages",
    activeCount: (_c, f) => `${f} active`,
    selectAll: "Select all",
    deselectAll: "Deselect all",
    manageLanguages: "Manage languages",
    noVisibleLanguages:
      "No visible languages. Enable at least one language in Settings.",

    sourceText: "Source text",
    formatPlain: "Plain text",
    formatHtml: "HTML detected",
    formatMarkdown: "Markdown detected",
    charCount: (c, f) => (c === 1 ? "1 character" : `${f} characters`),
    clear: "Clear",
    sourcePlaceholder:
      'Paste or type plain text, HTML, or Markdown...',

    formalityLabel: "Output formality",
    formalityLevels: [
      "Very formal",
      "Formal",
      "Match input",
      "Informal",
      "Very informal",
    ],

    customInstructionsLabel: "Additional instructions (optional)",
    customInstructionsPlaceholder:
      "Extra context for this translation only (e.g. checkout button label, keep short)...",
    savedRulesActiveBadge: "Saved rules active",

    shortcutPrefix: "Shortcut:",
    enterKey: "Enter",
    trayBackgroundHint: "Stays active in the tray bar when closing the window",
    cancel: "Cancel",
    translateSimultaneously: "Translate simultaneously",
    translating: "Translating…",
    retryingBackoff: "Retrying automatically (backoff)…",

    generatedTranslationsHeading: "Generated translations",
    metaModel: "Model:",
    metaResponseTime: "Response time:",
    metaDetectedFormat: "Detected format:",
    emptyResults:
      "Translations will appear here as editable cards for each selected language.",
    cardTranslating: "Translating…",
    cardRetry: (a) => `Retry ${a}/3…`,
    copy: "Copy",
    copied: "Copied!",
    copyLangAria: (name) => `Copy ${name} translation`,
    generatingPlaceholder: "Generating translation…",
    noOutputPlaceholder: "No output generated.",

    closeSettingsAria: "Close settings",
    interfaceSection: "Interface",
    interfaceLanguage: "Interface language",
    aiSection: "AI Service & API Credentials",
    activeAiService: "Active AI service",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI Compatible / Ollama",
    baseUrlLabel: "API Endpoint Base URL",
    presetLocalOllama: "Local Ollama",
    optionalLocalKeyLabel: "API Key (optional for local Ollama)",
    optionalLocalKeyPlaceholder: "sk-... (leave empty for local Ollama)",
    show: "Show",
    hide: "Hide",
    showApiKeyAria: "Show API Key",
    hideApiKeyAria: "Hide API Key",
    showKeyScreenReaderWarning:
      "Warning: this displays your API Key in plain text on screen.",
    headerModelsLabel: "Available models in header",
    fetchModelsFromApi: "Load models from API",
    customModelPlaceholder: "Add model ID (e.g. gemini-2.5-pro, gpt-4.1...)",
    addModel: "Add model",
    modelAddedFeedback: (m) => `Model "${m}" selected and saved.`,
    loadingModelsFeedback: "Loading models from API…",
    modelsLoadedFeedback: (n) => `${n} models loaded from API.`,

    savedInstructionsSection: "Additional Instructions",
    savedInstructionsLabel: "Recurring translation rules",
    savedInstructionsPlaceholder:
      "E.g. Never translate brand names 'TrAi' or 'Acme', keep {{name}} placeholders intact...",

    clipboardShortcutSection: "Clipboard Shortcut",
    clipboardShortcutLabel: "Auto-translate clipboard (from any app)",
    shortcutRecordingPrompt: "Press keys… (Esc to cancel)",
    shortcutDisabled: "Disabled",
    shortcutDisableBtn: "Disable",
    shortcutResetDefaultBtn: "Default (Ctrl+Shift+C)",
    shortcutNeedsModifierError: "Include at least Ctrl, Cmd, or Alt (or F1–F12).",
    emptyClipboardError: "Clipboard is empty — copy some text first.",
    quickOverlayShortcutLabel:
      "Quick overlay: translate & replace clipboard",
    quickOverlayResetDefaultBtn: "Default (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Both shortcuts cannot use the same key combination.",
    overlayTitle: "Translate clipboard to…",
    overlayTranslatingTo: (name) => `Translating into ${name}…`,
    overlaySuccessTitle: "Translated & copied to clipboard!",
    overlayNoActiveLangs: "No active target languages selected.",
    overlayBackBtn: "Back",

    languagesSection: "Target Languages",
    remove: "Remove",
    removeLangAria: (name, code) => `Remove language ${name} (${code})`,
    langCodeLabel: "Code",
    langNameLabel: "Language name",
    langNamePlaceholder: "Portuguese",
    addLanguage: "+ Add",
    invalidLangCodeError: "Enter a valid language code (e.g. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Enter a language name (e.g. Portuguese).",
    duplicateLangCodeError: (c) => `Code "${c}" is already in the list.`,
    restoreDefaults: "Restore defaults (IT, DE, EN, FR, ES)",
    autosaveNote: "Saved automatically on this device",
    closeEsc: "Close (Esc)",

    trayToggle: "Show / Hide TrAi",
    traySettings: "Settings…",
    trayQuit: "Quit TrAi",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Italian",
      DE: "German",
      EN: "English",
      FR: "French",
      ES: "Spanish",
    },
  },

  it: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Modello IA attivo",
    themeLight: "Chiaro",
    themeDark: "Scuro",
    themeSwitchToLight: "Tema scuro attivo. Clicca per passare al tema chiaro",
    themeSwitchToDark: "Tema chiaro attivo. Clicca per passare al tema scuro",
    settings: "Impostazioni",
    missingApiKeyWarning: "Attenzione: API Key non configurata",
    settingsMissingKeyAria: (k) => `Impostazioni (${k} non configurata)`,

    configureApiKey: "Configura API Key",
    dismissErrorAria: "Chiudi avviso errore",
    emptySourceError: "Inserisci del testo sorgente da tradurre.",
    noTargetLangError:
      "Seleziona almeno una lingua di destinazione tramite le pillole sopra.",
    missingApiKeyError: (k) =>
      `API Key mancante: configura la ${k} nelle Impostazioni prima di tradurre.`,
    partialFailureError: (f, t, err) =>
      `${f} di ${t} traduzioni non riuscite: ${err}`,
    clipboardError: "Impossibile copiare negli appunti.",

    targetLanguages: "Lingue di destinazione",
    activeCount: (c, f) => (c === 1 ? "1 attiva" : `${f} attive`),
    selectAll: "Seleziona tutte",
    deselectAll: "Deseleziona tutte",
    manageLanguages: "Gestisci lingue",
    noVisibleLanguages:
      "Nessuna lingua visibile. Attivane almeno una nelle Impostazioni.",

    sourceText: "Testo sorgente",
    formatPlain: "Testo semplice",
    formatHtml: "HTML rilevato",
    formatMarkdown: "Markdown rilevato",
    charCount: (c, f) => (c === 1 ? "1 carattere" : `${f} caratteri`),
    clear: "Svuota",
    sourcePlaceholder:
      'Incolla o scrivi testo semplice, HTML oppure Markdown...',

    formalityLabel: "Formalità testo output",
    formalityLevels: [
      "Più formale",
      "Formale",
      "Come input",
      "Informale",
      "Più informale",
    ],

    customInstructionsLabel: "Istruzioni aggiuntive (opzionale)",
    customInstructionsPlaceholder:
      "Note valide solo per questa traduzione (es. etichetta pulsante, mantieni sintetico)...",
    savedRulesActiveBadge: "Regole salvate attive",

    shortcutPrefix: "Scorciatoia:",
    enterKey: "Invio",
    trayBackgroundHint: "Rimane attiva nella tray bar chiudendo la finestra",
    cancel: "Annulla",
    translateSimultaneously: "Traduci simultaneamente",
    translating: "Traduzione in corso…",
    retryingBackoff: "Ritentativo automatico (backoff)…",

    generatedTranslationsHeading: "Traduzioni generate",
    metaModel: "Modello:",
    metaResponseTime: "Tempo di risposta:",
    metaDetectedFormat: "Formato rilevato:",
    emptyResults:
      "Le traduzioni appariranno qui in card modificabili per ogni lingua selezionata.",
    cardTranslating: "Traduzione…",
    cardRetry: (a) => `Retry ${a}/3…`,
    copy: "Copia",
    copied: "Copiato!",
    copyLangAria: (name) => `Copia traduzione in ${name}`,
    generatingPlaceholder: "Generazione traduzione in corso…",
    noOutputPlaceholder: "Nessun output generato.",

    closeSettingsAria: "Chiudi impostazioni",
    interfaceSection: "Interfaccia",
    interfaceLanguage: "Lingua dell'interfaccia",
    aiSection: "Servizio IA e Credenziali API",
    activeAiService: "Servizio IA attivo",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI Compatibile / Ollama",
    baseUrlLabel: "Base URL Endpoint API",
    presetLocalOllama: "Ollama locale",
    optionalLocalKeyLabel: "API Key (opzionale per Ollama locale)",
    optionalLocalKeyPlaceholder: "sk-... (vuoto per Ollama locale)",
    show: "Mostra",
    hide: "Nascondi",
    showApiKeyAria: "Mostra API Key",
    hideApiKeyAria: "Nascondi API Key",
    showKeyScreenReaderWarning:
      "Attenzione: mostra la API Key in chiaro sullo schermo.",
    headerModelsLabel: "Modelli disponibili nell'header",
    fetchModelsFromApi: "Carica modelli dall'API",
    customModelPlaceholder: "Aggiungi ID modello (es. gemini-2.5-pro, gpt-4.1...)",
    addModel: "Aggiungi modello",
    modelAddedFeedback: (m) => `Modello "${m}" selezionato e salvato.`,
    loadingModelsFeedback: "Caricamento modelli dall'API…",
    modelsLoadedFeedback: (n) => `${n} modelli caricati dall'API.`,

    savedInstructionsSection: "Istruzioni aggiuntive",
    savedInstructionsLabel: "Regole di traduzione ricorrenti",
    savedInstructionsPlaceholder:
      "Es. Non tradurre mai i brand 'TrAi' o 'Acme', mantieni invariate le variabili {{name}}...",

    clipboardShortcutSection: "Scorciatoia Appunti",
    clipboardShortcutLabel: "Traduci appunti in automatico (da qualsiasi app)",
    shortcutRecordingPrompt: "Premi i tasti… (Esc per annullare)",
    shortcutDisabled: "Disattivata",
    shortcutDisableBtn: "Disattiva",
    shortcutResetDefaultBtn: "Predefinita (Ctrl+Shift+C)",
    shortcutNeedsModifierError: "Includi almeno Ctrl, Cmd o Alt (oppure F1–F12).",
    emptyClipboardError: "Gli appunti sono vuoti: copia prima del testo.",
    quickOverlayShortcutLabel:
      "Overlay rapido: traduci e sostituisci appunti",
    quickOverlayResetDefaultBtn: "Predefinita (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Le due scorciatoie non possono usare la stessa combinazione.",
    overlayTitle: "Traduci appunti in…",
    overlayTranslatingTo: (name) => `Traduzione in ${name} in corso…`,
    overlaySuccessTitle: "Traduzione effettuata e copiata negli appunti!",
    overlayNoActiveLangs: "Nessuna lingua attiva selezionata.",
    overlayBackBtn: "Indietro",

    languagesSection: "Lingue di destinazione",
    remove: "Rimuovi",
    removeLangAria: (name, code) => `Rimuovi lingua ${name} (${code})`,
    langCodeLabel: "Sigla",
    langNameLabel: "Nome lingua",
    langNamePlaceholder: "Portoghese",
    addLanguage: "+ Aggiungi",
    invalidLangCodeError: "Inserisci una sigla valida (es. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Inserisci il nome della lingua (es. Portoghese).",
    duplicateLangCodeError: (c) => `La sigla "${c}" è già presente.`,
    restoreDefaults: "Ripristina predefinite (IT, DE, EN, FR, ES)",
    autosaveNote: "Salvataggio automatico sul dispositivo",
    closeEsc: "Chiudi (Esc)",

    trayToggle: "Mostra / Nascondi TrAi",
    traySettings: "Impostazioni…",
    trayQuit: "Esci da TrAi",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Italiano",
      DE: "Tedesco",
      EN: "Inglese",
      FR: "Francese",
      ES: "Spagnolo",
    },
  },

  de: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Aktives KI-Modell",
    themeLight: "Hell",
    themeDark: "Dunkel",
    themeSwitchToLight: "Dunkles Design aktiv. Klicken für helles Design",
    themeSwitchToDark: "Helles Design aktiv. Klicken für dunkles Design",
    settings: "Einstellungen",
    missingApiKeyWarning: "Warnung: API-Schlüssel nicht konfiguriert",
    settingsMissingKeyAria: (k) => `Einstellungen (${k} fehlt)`,

    configureApiKey: "API-Schlüssel einrichten",
    dismissErrorAria: "Fehlermeldung schließen",
    emptySourceError: "Bitte gib einen Quelltext zum Übersetzen ein.",
    noTargetLangError: "Wähle oben mindestens eine Zielsprache aus.",
    missingApiKeyError: (k) =>
      `API-Schlüssel fehlt: Bitte richte deinen ${k} in den Einstellungen ein.`,
    partialFailureError: (f, t, err) =>
      `${f} von ${t} Übersetzungen fehlgeschlagen: ${err}`,
    clipboardError: "Kopieren in die Zwischenablage fehlgeschlagen.",

    targetLanguages: "Zielsprachen",
    activeCount: (_c, f) => `${f} aktiv`,
    selectAll: "Alle auswählen",
    deselectAll: "Alle abwählen",
    manageLanguages: "Sprachen verwalten",
    noVisibleLanguages:
      "Keine sichtbaren Sprachen. Aktiviere mindestens eine in den Einstellungen.",

    sourceText: "Quelltext",
    formatPlain: "Reiner Text",
    formatHtml: "HTML erkannt",
    formatMarkdown: "Markdown erkannt",
    charCount: (c, f) => (c === 1 ? "1 Zeichen" : `${f} Zeichen`),
    clear: "Leeren",
    sourcePlaceholder:
      'Text, HTML oder Markdown einfügen oder eingeben...',

    formalityLabel: "Formalität der Ausgabe",
    formalityLevels: [
      "Sehr formell",
      "Formell",
      "Wie Eingabe",
      "Informell",
      "Sehr informell",
    ],

    customInstructionsLabel: "Zusätzliche Anweisungen (optional)",
    customInstructionsPlaceholder:
      "Kontext nur für diese Übersetzung (z. B. Button-Text, kurz halten)...",
    savedRulesActiveBadge: "Gespeicherte Regeln aktiv",

    shortcutPrefix: "Kurzbefehl:",
    enterKey: "Eingabe",
    trayBackgroundHint: "Bleibt beim Schließen in der Tray-Leiste aktiv",
    cancel: "Abbrechen",
    translateSimultaneously: "Gleichzeitig übersetzen",
    translating: "Übersetze…",
    retryingBackoff: "Automatischer Wiederholungsversuch…",

    generatedTranslationsHeading: "Erstellte Übersetzungen",
    metaModel: "Modell:",
    metaResponseTime: "Antwortzeit:",
    metaDetectedFormat: "Erkanntes Format:",
    emptyResults:
      "Übersetzungen erscheinen hier als bearbeitbare Karten für jede gewählte Sprache.",
    cardTranslating: "Übersetze…",
    cardRetry: (a) => `Versuch ${a}/3…`,
    copy: "Kopieren",
    copied: "Kopiert!",
    copyLangAria: (name) => `Übersetzung (${name}) kopieren`,
    generatingPlaceholder: "Übersetzung wird erstellt…",
    noOutputPlaceholder: "Keine Ausgabe erstellt.",

    closeSettingsAria: "Einstellungen schließen",
    interfaceSection: "Oberfläche",
    interfaceLanguage: "Sprache der Oberfläche",
    aiSection: "KI-Dienst & API-Zugangsdaten",
    activeAiService: "Aktiver KI-Dienst",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI-kompatibel / Ollama",
    baseUrlLabel: "API-Basis-URL",
    presetLocalOllama: "Lokales Ollama",
    optionalLocalKeyLabel: "API-Schlüssel (optional für lokales Ollama)",
    optionalLocalKeyPlaceholder: "sk-... (leer lassen für lokales Ollama)",
    show: "Anzeigen",
    hide: "Verbergen",
    showApiKeyAria: "API-Schlüssel anzeigen",
    hideApiKeyAria: "API-Schlüssel verbergen",
    showKeyScreenReaderWarning:
      "Warnung: Zeigt den API-Schlüssel im Klartext auf dem Bildschirm an.",
    headerModelsLabel: "Verfügbare Modelle im Header",
    fetchModelsFromApi: "Modelle per API laden",
    customModelPlaceholder: "Modell-ID hinzufügen (z. B. gemini-2.5-pro)...",
    addModel: "Hinzufügen",
    modelAddedFeedback: (m) => `Modell "${m}" ausgewählt und gespeichert.`,
    loadingModelsFeedback: "Modelle werden geladen…",
    modelsLoadedFeedback: (n) => `${n} Modelle über API geladen.`,

    savedInstructionsSection: "Zusätzliche Anweisungen",
    savedInstructionsLabel: "Wiederkehrende Übersetzungsregeln",
    savedInstructionsPlaceholder:
      "Z. B. Markennamen 'TrAi' oder 'Acme' nicht übersetzen, {{name}} beibehalten...",

    clipboardShortcutSection: "Zwischenablage-Kurzbefehl",
    clipboardShortcutLabel: "Zwischenablage automatisch übersetzen (global)",
    shortcutRecordingPrompt: "Tasten drücken… (Esc zum Abbrechen)",
    shortcutDisabled: "Deaktiviert",
    shortcutDisableBtn: "Deaktivieren",
    shortcutResetDefaultBtn: "Standard (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "Mindestens Ctrl, Cmd oder Alt verwenden (oder F1–F12).",
    emptyClipboardError: "Zwischenablage ist leer — kopiere zuerst Text.",
    quickOverlayShortcutLabel:
      "Schnell-Overlay: Übersetzen & Zwischenablage ersetzen",
    quickOverlayResetDefaultBtn: "Standard (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Beide Kurzbefehle dürfen nicht dieselbe Tastenkombination nutzen.",
    overlayTitle: "Zwischenablage übersetzen in…",
    overlayTranslatingTo: (name) => `Übersetze nach ${name}…`,
    overlaySuccessTitle: "Übersetzt & in die Zwischenablage kopiert!",
    overlayNoActiveLangs: "Keine aktiven Zielsprachen ausgewählt.",
    overlayBackBtn: "Zurück",

    languagesSection: "Zielsprachen",
    remove: "Entfernen",
    removeLangAria: (name, code) => `Sprache ${name} (${code}) entfernen`,
    langCodeLabel: "Kürzel",
    langNameLabel: "Sprachname",
    langNamePlaceholder: "Portugiesisch",
    addLanguage: "+ Hinzufügen",
    invalidLangCodeError: "Gültiges Kürzel eingeben (z. B. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Sprachnamen eingeben (z. B. Portugiesisch).",
    duplicateLangCodeError: (c) => `Kürzel "${c}" existiert bereits.`,
    restoreDefaults: "Standard wiederherstellen (IT, DE, EN, FR, ES)",
    autosaveNote: "Automatisch auf diesem Gerät gespeichert",
    closeEsc: "Schließen (Esc)",

    trayToggle: "TrAi ein-/ausblenden",
    traySettings: "Einstellungen…",
    trayQuit: "TrAi beenden",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Italienisch",
      DE: "Deutsch",
      EN: "Englisch",
      FR: "Französisch",
      ES: "Spanisch",
    },
  },

  es: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Modelo de IA activo",
    themeLight: "Claro",
    themeDark: "Oscuro",
    themeSwitchToLight: "Tema oscuro activo. Clic para cambiar a tema claro",
    themeSwitchToDark: "Tema claro activo. Clic para cambiar a tema oscuro",
    settings: "Ajustes",
    missingApiKeyWarning: "Aviso: API Key no configurada",
    settingsMissingKeyAria: (k) => `Ajustes (${k} no configurada)`,

    configureApiKey: "Configurar API Key",
    dismissErrorAria: "Cerrar aviso de error",
    emptySourceError: "Introduce texto de origen para traducir.",
    noTargetLangError:
      "Selecciona al menos un idioma de destino en las píldoras superiores.",
    missingApiKeyError: (k) =>
      `Falta la API Key: configura tu ${k} en Ajustes antes de traducir.`,
    partialFailureError: (f, t, err) =>
      `Fallaron ${f} de ${t} traducciones: ${err}`,
    clipboardError: "No se pudo copiar al portapapeles.",

    targetLanguages: "Idiomas de destino",
    activeCount: (c, f) => (c === 1 ? "1 activo" : `${f} activos`),
    selectAll: "Seleccionar todos",
    deselectAll: "Deseleccionar todos",
    manageLanguages: "Gestionar idiomas",
    noVisibleLanguages:
      "No hay idiomas visibles. Activa al menos uno en Ajustes.",

    sourceText: "Texto de origen",
    formatPlain: "Texto plano",
    formatHtml: "HTML detectado",
    formatMarkdown: "Markdown detectado",
    charCount: (c, f) => (c === 1 ? "1 carácter" : `${f} caracteres`),
    clear: "Limpiar",
    sourcePlaceholder:
      'Pega o escribe texto plano, HTML o Markdown...',

    formalityLabel: "Formalidad del texto",
    formalityLevels: [
      "Muy formal",
      "Formal",
      "Como el original",
      "Informal",
      "Muy informal",
    ],

    customInstructionsLabel: "Instrucciones adicionales (opcional)",
    customInstructionsPlaceholder:
      "Contexto solo para esta traducción (ej. texto de botón, sé breve)...",
    savedRulesActiveBadge: "Reglas guardadas activas",

    shortcutPrefix: "Atajo:",
    enterKey: "Intro",
    trayBackgroundHint: "Permanece activo en la bandeja al cerrar la ventana",
    cancel: "Cancelar",
    translateSimultaneously: "Traducir simultáneamente",
    translating: "Traduciendo…",
    retryingBackoff: "Reintentando automáticamente…",

    generatedTranslationsHeading: "Traducciones generadas",
    metaModel: "Modelo:",
    metaResponseTime: "Tiempo de respuesta:",
    metaDetectedFormat: "Formato detectado:",
    emptyResults:
      "Las traducciones aparecerán aquí como tarjetas editables para cada idioma.",
    cardTranslating: "Traduciendo…",
    cardRetry: (a) => `Reintento ${a}/3…`,
    copy: "Copiar",
    copied: "¡Copiado!",
    copyLangAria: (name) => `Copiar traducción en ${name}`,
    generatingPlaceholder: "Generando traducción…",
    noOutputPlaceholder: "Sin resultado.",

    closeSettingsAria: "Cerrar ajustes",
    interfaceSection: "Interfaz",
    interfaceLanguage: "Idioma de la interfaz",
    aiSection: "Servicio de IA y Credenciales API",
    activeAiService: "Servicio de IA activo",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "Compatible con OpenAI / Ollama",
    baseUrlLabel: "URL base del endpoint API",
    presetLocalOllama: "Ollama local",
    optionalLocalKeyLabel: "API Key (opcional para Ollama local)",
    optionalLocalKeyPlaceholder: "sk-... (vacío para Ollama local)",
    show: "Mostrar",
    hide: "Ocultar",
    showApiKeyAria: "Mostrar API Key",
    hideApiKeyAria: "Ocultar API Key",
    showKeyScreenReaderWarning:
      "Advertencia: muestra la API Key en texto visible en pantalla.",
    headerModelsLabel: "Modelos disponibles en la cabecera",
    fetchModelsFromApi: "Cargar modelos desde API",
    customModelPlaceholder: "Añadir ID de modelo (ej. gemini-2.5-pro)...",
    addModel: "Añadir modelo",
    modelAddedFeedback: (m) => `Modelo "${m}" seleccionado y guardado.`,
    loadingModelsFeedback: "Cargando modelos desde la API…",
    modelsLoadedFeedback: (n) => `${n} modelos cargados desde la API.`,

    savedInstructionsSection: "Instrucciones adicionales",
    savedInstructionsLabel: "Reglas de traducción recurrentes",
    savedInstructionsPlaceholder:
      "Ej. No traducir nunca las marcas 'TrAi' o 'Acme', conservar {{name}}...",

    clipboardShortcutSection: "Atajo de Portapapeles",
    clipboardShortcutLabel: "Traducir portapapeles automáticamente (global)",
    shortcutRecordingPrompt: "Pulsa las teclas… (Esc para cancelar)",
    shortcutDisabled: "Desactivado",
    shortcutDisableBtn: "Desactivar",
    shortcutResetDefaultBtn: "Predeterminado (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "Incluye al menos Ctrl, Cmd o Alt (o F1–F12).",
    emptyClipboardError: "El portapapeles está vacío: copia texto primero.",
    quickOverlayShortcutLabel:
      "Overlay rápido: traducir y reemplazar portapapeles",
    quickOverlayResetDefaultBtn: "Predeterminado (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Ambos atajos no pueden usar la misma combinación de teclas.",
    overlayTitle: "Traducir portapapeles a…",
    overlayTranslatingTo: (name) => `Traduciendo a ${name}…`,
    overlaySuccessTitle: "¡Traducido y copiado al portapapeles!",
    overlayNoActiveLangs: "No hay idiomas de destino activos.",
    overlayBackBtn: "Volver",

    languagesSection: "Idiomas de destino",
    remove: "Eliminar",
    removeLangAria: (name, code) => `Eliminar idioma ${name} (${code})`,
    langCodeLabel: "Código",
    langNameLabel: "Nombre del idioma",
    langNamePlaceholder: "Portugués",
    addLanguage: "+ Añadir",
    invalidLangCodeError: "Introduce un código válido (ej. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Introduce el nombre del idioma (ej. Portugués).",
    duplicateLangCodeError: (c) => `El código "${c}" ya existe.`,
    restoreDefaults: "Restaurar predeterminados (IT, DE, EN, FR, ES)",
    autosaveNote: "Guardado automático en este dispositivo",
    closeEsc: "Cerrar (Esc)",

    trayToggle: "Mostrar / Ocultar TrAi",
    traySettings: "Ajustes…",
    trayQuit: "Salir de TrAi",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Italiano",
      DE: "Alemán",
      EN: "Inglés",
      FR: "Francés",
      ES: "Español",
    },
  },

  fr: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Modèle IA actif",
    themeLight: "Clair",
    themeDark: "Sombre",
    themeSwitchToLight: "Thème sombre actif. Cliquer pour passer au thème clair",
    themeSwitchToDark: "Thème clair actif. Cliquer pour passer au thème sombre",
    settings: "Paramètres",
    missingApiKeyWarning: "Attention : Clé API non configurée",
    settingsMissingKeyAria: (k) => `Paramètres (${k} manquante)`,

    configureApiKey: "Configurer la clé API",
    dismissErrorAria: "Fermer l'alerte",
    emptySourceError: "Veuillez saisir un texte source à traduire.",
    noTargetLangError:
      "Sélectionnez au moins une langue cible via les pastilles ci-dessus.",
    missingApiKeyError: (k) =>
      `Clé API manquante : configurez votre ${k} dans les Paramètres.`,
    partialFailureError: (f, t, err) =>
      `Échec de ${f} sur ${t} traductions : ${err}`,
    clipboardError: "Impossible de copier dans le presse-papiers.",

    targetLanguages: "Langues cibles",
    activeCount: (c, f) => (c <= 1 ? `${f} active` : `${f} actives`),
    selectAll: "Tout sélectionner",
    deselectAll: "Tout désélectionner",
    manageLanguages: "Gérer les langues",
    noVisibleLanguages:
      "Aucune langue visible. Activez-en au moins une dans les Paramètres.",

    sourceText: "Texte source",
    formatPlain: "Texte brut",
    formatHtml: "HTML détecté",
    formatMarkdown: "Markdown détecté",
    charCount: (c, f) => (c <= 1 ? `${f} caractère` : `${f} caractères`),
    clear: "Effacer",
    sourcePlaceholder:
      'Collez ou saisissez du texte brut, du HTML ou du Markdown...',

    formalityLabel: "Registre de langue",
    formalityLevels: [
      "Très formel",
      "Formel",
      "Comme la source",
      "Informel",
      "Très informel",
    ],

    customInstructionsLabel: "Instructions supplémentaires (optionnel)",
    customInstructionsPlaceholder:
      "Contexte uniquement pour cette traduction (ex. libellé de bouton)...",
    savedRulesActiveBadge: "Règles enregistrées actives",

    shortcutPrefix: "Raccourci :",
    enterKey: "Entrée",
    trayBackgroundHint:
      "Reste actif dans la barre des tâches à la fermeture de la fenêtre",
    cancel: "Annuler",
    translateSimultaneously: "Traduire simultanément",
    translating: "Traduction…",
    retryingBackoff: "Nouvelle tentative automatique…",

    generatedTranslationsHeading: "Traductions générées",
    metaModel: "Modèle :",
    metaResponseTime: "Temps de réponse :",
    metaDetectedFormat: "Format détecté :",
    emptyResults:
      "Les traductions apparaîtront ici sous forme de cartes modifiables.",
    cardTranslating: "Traduction…",
    cardRetry: (a) => `Essai ${a}/3…`,
    copy: "Copier",
    copied: "Copié !",
    copyLangAria: (name) => `Copier la traduction en ${name}`,
    generatingPlaceholder: "Traduction en cours…",
    noOutputPlaceholder: "Aucun résultat.",

    closeSettingsAria: "Fermer les paramètres",
    interfaceSection: "Interface",
    interfaceLanguage: "Langue de l'interface",
    aiSection: "Service IA et Identifiants API",
    activeAiService: "Service IA actif",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "Compatible OpenAI / Ollama",
    baseUrlLabel: "URL de base de l'API",
    presetLocalOllama: "Ollama local",
    optionalLocalKeyLabel: "Clé API (optionnelle pour Ollama local)",
    optionalLocalKeyPlaceholder: "sk-... (vide pour Ollama local)",
    show: "Afficher",
    hide: "Masquer",
    showApiKeyAria: "Afficher la clé API",
    hideApiKeyAria: "Masquer la clé API",
    showKeyScreenReaderWarning:
      "Attention : affiche la clé API en clair à l'écran.",
    headerModelsLabel: "Modèles disponibles dans l'en-tête",
    fetchModelsFromApi: "Charger via l'API",
    customModelPlaceholder: "Ajouter un ID de modèle (ex. gemini-2.5-pro)...",
    addModel: "Ajouter",
    modelAddedFeedback: (m) => `Modèle « ${m} » sélectionné et enregistré.`,
    loadingModelsFeedback: "Chargement des modèles…",
    modelsLoadedFeedback: (n) => `${n} modèles chargés depuis l'API.`,

    savedInstructionsSection: "Instructions supplémentaires",
    savedInstructionsLabel: "Règles de traduction récurrentes",
    savedInstructionsPlaceholder:
      "Ex. Ne jamais traduire les marques 'TrAi' ou 'Acme', conserver {{name}}...",

    clipboardShortcutSection: "Raccourci Presse-papiers",
    clipboardShortcutLabel: "Traduire automatiquement le presse-papiers (global)",
    shortcutRecordingPrompt: "Appuyez sur les touches… (Échap pour annuler)",
    shortcutDisabled: "Désactivé",
    shortcutDisableBtn: "Désactiver",
    shortcutResetDefaultBtn: "Par défaut (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "Incluez au moins Ctrl, Cmd ou Alt (ou F1–F12).",
    emptyClipboardError: "Le presse-papiers est vide : copiez d'abord du texte.",
    quickOverlayShortcutLabel:
      "Overlay rapide : traduire et remplacer le presse-papiers",
    quickOverlayResetDefaultBtn: "Par défaut (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Les deux raccourcis ne peuvent pas utiliser la même combinaison.",
    overlayTitle: "Traduire le presse-papiers en…",
    overlayTranslatingTo: (name) => `Traduction en ${name}…`,
    overlaySuccessTitle: "Traduit et copié dans le presse-papiers !",
    overlayNoActiveLangs: "Aucune langue cible active sélectionnée.",
    overlayBackBtn: "Retour",

    languagesSection: "Langues cibles",
    remove: "Supprimer",
    removeLangAria: (name, code) => `Supprimer la langue ${name} (${code})`,
    langCodeLabel: "Code",
    langNameLabel: "Nom de la langue",
    langNamePlaceholder: "Portugais",
    addLanguage: "+ Ajouter",
    invalidLangCodeError: "Saisissez un code valide (ex. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Saisissez le nom de la langue (ex. Portugais).",
    duplicateLangCodeError: (c) => `Le code « ${c} » existe déjà.`,
    restoreDefaults: "Rétablir par défaut (IT, DE, EN, FR, ES)",
    autosaveNote: "Enregistrement automatique sur cet appareil",
    closeEsc: "Fermer (Esc)",

    trayToggle: "Afficher / Masquer TrAi",
    traySettings: "Paramètres…",
    trayQuit: "Quitter TrAi",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Italien",
      DE: "Allemand",
      EN: "Anglais",
      FR: "Français",
      ES: "Espagnol",
    },
  },

  ru: {
    dir: "ltr",
    appTitle: "TrAi — Tray Bar AI Translator",
    activeModelAria: "Активная ИИ-модель",
    themeLight: "Светлая",
    themeDark: "Тёмная",
    themeSwitchToLight: "Тёмная тема активна. Нажмите для светлой темы",
    themeSwitchToDark: "Светлая тема активна. Нажмите для тёмной темы",
    settings: "Настройки",
    missingApiKeyWarning: "Внимание: API-ключ не настроен",
    settingsMissingKeyAria: (k) => `Настройки (${k} не задан)`,

    configureApiKey: "Настроить API-ключ",
    dismissErrorAria: "Закрыть уведомление",
    emptySourceError: "Введите исходный текст для перевода.",
    noTargetLangError: "Выберите хотя бы один язык перевода выше.",
    missingApiKeyError: (k) =>
      `Отсутствует API-ключ: укажите ${k} в Настройках.`,
    partialFailureError: (f, t, err) =>
      `Ошибок перевода (${f} из ${t}): ${err}`,
    clipboardError: "Не удалось скопировать в буфер обмена.",

    targetLanguages: "Языки перевода",
    activeCount: (_c, f) => `Активно: ${f}`,
    selectAll: "Выбрать все",
    deselectAll: "Снять выбор",
    manageLanguages: "Управление языками",
    noVisibleLanguages:
      "Нет видимых языков. Включите хотя бы один в Настройках.",

    sourceText: "Исходный текст",
    formatPlain: "Обычный текст",
    formatHtml: "Обнаружен HTML",
    formatMarkdown: "Обнаружен Markdown",
    charCount: (_c, f) => `Символов: ${f}`,
    clear: "Очистить",
    sourcePlaceholder:
      'Вставьте или введите текст, HTML или Markdown...',

    formalityLabel: "Стиль текста",
    formalityLevels: [
      "Очень официально",
      "Официально",
      "Как в оригинале",
      "Неформально",
      "Очень неформально",
    ],

    customInstructionsLabel: "Дополнительные инструкции (необязательно)",
    customInstructionsPlaceholder:
      "Контекст только для этого перевода (напр., текст кнопки)...",
    savedRulesActiveBadge: "Постоянные правила активны",

    shortcutPrefix: "Сочетание клавиш:",
    enterKey: "Enter",
    trayBackgroundHint: "Остаётся в системном трее при закрытии окна",
    cancel: "Отмена",
    translateSimultaneously: "Перевести одновременно",
    translating: "Перевод…",
    retryingBackoff: "Повторная попытка…",

    generatedTranslationsHeading: "Результаты перевода",
    metaModel: "Модель:",
    metaResponseTime: "Время ответа:",
    metaDetectedFormat: "Формат:",
    emptyResults:
      "Переводы появятся здесь в редактируемых карточках для каждого языка.",
    cardTranslating: "Перевод…",
    cardRetry: (a) => `Повтор ${a}/3…`,
    copy: "Копировать",
    copied: "Скопировано!",
    copyLangAria: (name) => `Копировать перевод (${name})`,
    generatingPlaceholder: "Выполняется перевод…",
    noOutputPlaceholder: "Нет результата.",

    closeSettingsAria: "Закрыть настройки",
    interfaceSection: "Интерфейс",
    interfaceLanguage: "Язык интерфейса",
    aiSection: "Сервис ИИ и API-ключи",
    activeAiService: "Активный сервис ИИ",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI-совместимый / Ollama",
    baseUrlLabel: "Базовый URL API",
    presetLocalOllama: "Локальный Ollama",
    optionalLocalKeyLabel: "API-ключ (необязательно для локального Ollama)",
    optionalLocalKeyPlaceholder: "sk-... (пусто для локального Ollama)",
    show: "Показать",
    hide: "Скрыть",
    showApiKeyAria: "Показать API-ключ",
    hideApiKeyAria: "Скрыть API-ключ",
    showKeyScreenReaderWarning:
      "Внимание: API-ключ будет отображён открытым текстом.",
    headerModelsLabel: "Модели в шапке",
    fetchModelsFromApi: "Загрузить из API",
    customModelPlaceholder: "ID модели (напр. gemini-2.5-pro, gpt-4.1...)",
    addModel: "Добавить",
    modelAddedFeedback: (m) => `Модель «${m}» выбрана и сохранена.`,
    loadingModelsFeedback: "Загрузка моделей из API…",
    modelsLoadedFeedback: (n) => `Загружено моделей: ${n}.`,

    savedInstructionsSection: "Дополнительные инструкции",
    savedInstructionsLabel: "Постоянные правила перевода",
    savedInstructionsPlaceholder:
      "Напр.: не переводить бренды 'TrAi' и 'Acme', сохранять {{name}}...",

    clipboardShortcutSection: "Горячая клавиша буфера",
    clipboardShortcutLabel: "Автоперевод буфера обмена (из любого приложения)",
    shortcutRecordingPrompt: "Нажмите клавиши… (Esc — отмена)",
    shortcutDisabled: "Отключено",
    shortcutDisableBtn: "Отключить",
    shortcutResetDefaultBtn: "По умолчанию (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "Используйте хотя бы Ctrl, Cmd или Alt (или F1–F12).",
    emptyClipboardError: "Буфер обмена пуст — сначала скопируйте текст.",
    quickOverlayShortcutLabel:
      "Быстрое окно: перевести и заменить буфер обмена",
    quickOverlayResetDefaultBtn: "По умолчанию (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "Обе горячие клавиши не могут использовать одно сочетание.",
    overlayTitle: "Перевести буфер обмена на…",
    overlayTranslatingTo: (name) => `Перевод (${name})…`,
    overlaySuccessTitle: "Переведено и скопировано в буфер обмена!",
    overlayNoActiveLangs: "Нет активных языков перевода.",
    overlayBackBtn: "Назад",

    languagesSection: "Языки перевода",
    remove: "Удалить",
    removeLangAria: (name, code) => `Удалить язык ${name} (${code})`,
    langCodeLabel: "Код",
    langNameLabel: "Название языка",
    langNamePlaceholder: "Португальский",
    addLanguage: "+ Добавить",
    invalidLangCodeError: "Введите корректный код (напр. PT, JA, ZH, PT-BR).",
    emptyLangNameError: "Введите название языка.",
    duplicateLangCodeError: (c) => `Код «${c}» уже существует.`,
    restoreDefaults: "Сбросить по умолчанию (IT, DE, EN, FR, ES)",
    autosaveNote: "Автоматическое сохранение на устройстве",
    closeEsc: "Закрыть (Esc)",

    trayToggle: "Показать / Скрыть TrAi",
    traySettings: "Настройки…",
    trayQuit: "Выйти из TrAi",
    trayTooltip: "TrAi — Tray Bar AI Translator",

    defaultLangNames: {
      IT: "Итальянский",
      DE: "Немецкий",
      EN: "Английский",
      FR: "Французский",
      ES: "Испанский",
    },
  },

  zh: {
    dir: "ltr",
    appTitle: "TrAi — 托盘栏 AI 翻译器",
    activeModelAria: "当前 AI 模型",
    themeLight: "浅色",
    themeDark: "深色",
    themeSwitchToLight: "当前为深色主题，点击切换至浅色主题",
    themeSwitchToDark: "当前为浅色主题，点击切换至深色主题",
    settings: "设置",
    missingApiKeyWarning: "警告：尚未配置 API Key",
    settingsMissingKeyAria: (k) => `设置（未配置 ${k}）`,

    configureApiKey: "配置 API Key",
    dismissErrorAria: "关闭错误提示",
    emptySourceError: "请输入要翻译的源文本。",
    noTargetLangError: "请至少点击上方胶囊选择一个目标语言。",
    missingApiKeyError: (k) => `缺少 API Key：请先在设置中配置 ${k}。`,
    partialFailureError: (f, t, err) => `${t} 项翻译中有 ${f} 项失败：${err}`,
    clipboardError: "无法复制到剪贴板。",

    targetLanguages: "目标语言",
    activeCount: (_c, f) => `已启用 ${f}`,
    selectAll: "全选",
    deselectAll: "取消全选",
    manageLanguages: "管理语言",
    noVisibleLanguages: "没有可见语言，请在设置中至少启用一种语言。",

    sourceText: "源文本",
    formatPlain: "纯文本",
    formatHtml: "检测到 HTML",
    formatMarkdown: "检测到 Markdown",
    charCount: (_c, f) => `${f} 个字符`,
    clear: "清空",
    sourcePlaceholder:
      '粘贴或输入纯文本、HTML（<div class="hero">...</div>）或 Markdown...',

    formalityLabel: "译文正式程度",
    formalityLevels: [
      "非常正式",
      "正式",
      "与原文一致",
      "非正式",
      "非常随意",
    ],

    customInstructionsLabel: "附加指令（可选）",
    customInstructionsPlaceholder:
      "仅针对本次翻译的补充说明（如：按钮文案，保持简短）...",
    savedRulesActiveBadge: "已启用全局规则",

    shortcutPrefix: "快捷键：",
    enterKey: "回车",
    trayBackgroundHint: "关闭窗口后仍保留在系统托盘运行",
    cancel: "取消",
    translateSimultaneously: "同时翻译",
    translating: "正在翻译…",
    retryingBackoff: "自动重试中…",

    generatedTranslationsHeading: "翻译结果",
    metaModel: "模型：",
    metaResponseTime: "响应时间：",
    metaDetectedFormat: "检测格式：",
    emptyResults: "每种所选语言的翻译结果将以可编辑卡片形式显示在此处。",
    cardTranslating: "翻译中…",
    cardRetry: (a) => `重试 ${a}/3…`,
    copy: "复制",
    copied: "已复制！",
    copyLangAria: (name) => `复制 ${name} 翻译结果`,
    generatingPlaceholder: "正在生成翻译…",
    noOutputPlaceholder: "暂无输出。",

    closeSettingsAria: "关闭设置",
    interfaceSection: "界面",
    interfaceLanguage: "界面语言",
    aiSection: "AI 服务与 API 凭证",
    activeAiService: "当前 AI 服务",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI 兼容 / Ollama",
    baseUrlLabel: "API 基础 URL",
    presetLocalOllama: "本地 Ollama",
    optionalLocalKeyLabel: "API Key（本地 Ollama 可选）",
    optionalLocalKeyPlaceholder: "sk-...（本地 Ollama 可留空）",
    show: "显示",
    hide: "隐藏",
    showApiKeyAria: "显示 API Key",
    hideApiKeyAria: "隐藏 API Key",
    showKeyScreenReaderWarning: "注意：这将在屏幕上明文显示您的 API Key。",
    headerModelsLabel: "顶部可选模型",
    fetchModelsFromApi: "从 API 加载模型",
    customModelPlaceholder: "添加模型 ID（如 gemini-2.5-pro, gpt-4.1...）",
    addModel: "添加模型",
    modelAddedFeedback: (m) => `已选择并保存模型 "${m}"。`,
    loadingModelsFeedback: "正在从 API 加载模型…",
    modelsLoadedFeedback: (n) => `已成功加载 ${n} 个模型。`,

    savedInstructionsSection: "附加翻译指令",
    savedInstructionsLabel: "常用全局翻译规则",
    savedInstructionsPlaceholder:
      "例如：不要翻译品牌名 'TrAi' 或 'Acme'，保留变量 {{name}}...",

    clipboardShortcutSection: "剪贴板全局快捷键",
    clipboardShortcutLabel: "自动翻译剪贴板文本（任意应用内可用）",
    shortcutRecordingPrompt: "请按下组合键…（Esc 取消）",
    shortcutDisabled: "已禁用",
    shortcutDisableBtn: "禁用",
    shortcutResetDefaultBtn: "恢复默认 (Ctrl+Shift+C)",
    shortcutNeedsModifierError: "请至少包含 Ctrl、Cmd 或 Alt（或 F1–F12）。",
    emptyClipboardError: "剪贴板为空，请先复制文本。",
    quickOverlayShortcutLabel: "快捷浮窗：翻译并替换剪贴板",
    quickOverlayResetDefaultBtn: "恢复默认 (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError: "两个快捷键不能使用相同的按键组合。",
    overlayTitle: "将剪贴板翻译为…",
    overlayTranslatingTo: (name) => `正在翻译为 ${name}…`,
    overlaySuccessTitle: "翻译完成并已写入剪贴板！",
    overlayNoActiveLangs: "未启用任何目标语言。",
    overlayBackBtn: "返回",

    languagesSection: "目标语言",
    remove: "移除",
    removeLangAria: (name, code) => `移除语言 ${name} (${code})`,
    langCodeLabel: "代码",
    langNameLabel: "语言名称",
    langNamePlaceholder: "葡萄牙语",
    addLanguage: "+ 添加",
    invalidLangCodeError: "请输入有效的语言代码（如 PT、JA、ZH、PT-BR）。",
    emptyLangNameError: "请输入语言名称（如 葡萄牙语）。",
    duplicateLangCodeError: (c) => `代码 "${c}" 已存在。`,
    restoreDefaults: "恢复默认列表 (IT, DE, EN, FR, ES)",
    autosaveNote: "已在此设备上自动保存",
    closeEsc: "关闭 (Esc)",

    trayToggle: "显示 / 隐藏 TrAi",
    traySettings: "设置…",
    trayQuit: "退出 TrAi",
    trayTooltip: "TrAi — 托盘栏 AI 翻译器",

    defaultLangNames: {
      IT: "意大利语",
      DE: "德语",
      EN: "英语",
      FR: "法语",
      ES: "西班牙语",
    },
  },

  ja: {
    dir: "ltr",
    appTitle: "TrAi — トレイバー AI 翻訳ツール",
    activeModelAria: "使用中の AI モデル",
    themeLight: "ライト",
    themeDark: "ダーク",
    themeSwitchToLight: "ダークテーマ中。クリックでライトテーマへ切替",
    themeSwitchToDark: "ライトテーマ中。クリックでダークテーマへ切替",
    settings: "設定",
    missingApiKeyWarning: "警告: API キーが未設定です",
    settingsMissingKeyAria: (k) => `設定 (${k} 未設定)`,

    configureApiKey: "API キーを設定",
    dismissErrorAria: "エラー通知を閉じる",
    emptySourceError: "翻訳するテキストを入力してください。",
    noTargetLangError: "上のピルから翻訳先の言語を1つ以上選択してください。",
    missingApiKeyError: (k) =>
      `API キーが未設定です。設定から ${k} を入力してください。`,
    partialFailureError: (f, t, err) =>
      `${t} 件中 ${f} 件の翻訳に失敗しました: ${err}`,
    clipboardError: "クリップボードにコピーできませんでした。",

    targetLanguages: "翻訳先の言語",
    activeCount: (_c, f) => `${f} 選択中`,
    selectAll: "すべて選択",
    deselectAll: "選択解除",
    manageLanguages: "言語を管理",
    noVisibleLanguages:
      "表示される言語がありません。設定から1つ以上有効にしてください。",

    sourceText: "原文テキスト",
    formatPlain: "プレーンテキスト",
    formatHtml: "HTML 検出",
    formatMarkdown: "Markdown 検出",
    charCount: (_c, f) => `${f} 文字`,
    clear: "クリア",
    sourcePlaceholder:
      'テキスト、HTML、または Markdown を入力...',

    formalityLabel: "出力のフォーマル度",
    formalityLevels: [
      "非常にフォーマル",
      "フォーマル",
      "原文に合わせる",
      "カジュアル",
      "非常にカジュアル",
    ],

    customInstructionsLabel: "追加の指示（任意）",
    customInstructionsPlaceholder:
      "今回の翻訳のみに適用する指示（例: ボタンのラベル、簡潔に）...",
    savedRulesActiveBadge: "保存済みルール有効",

    shortcutPrefix: "ショートカット:",
    enterKey: "Enter",
    trayBackgroundHint: "ウィンドウを閉じてもトレイバーに常駐します",
    cancel: "キャンセル",
    translateSimultaneously: "一括翻訳する",
    translating: "翻訳中…",
    retryingBackoff: "自動リトライ中…",

    generatedTranslationsHeading: "翻訳結果",
    metaModel: "モデル:",
    metaResponseTime: "応答時間:",
    metaDetectedFormat: "検出形式:",
    emptyResults:
      "選択した各言語の翻訳結果が編集可能なカードとしてここに表示されます。",
    cardTranslating: "翻訳中…",
    cardRetry: (a) => `再試行 ${a}/3…`,
    copy: "コピー",
    copied: "コピー完了!",
    copyLangAria: (name) => `${name}の翻訳をコピー`,
    generatingPlaceholder: "翻訳を生成しています…",
    noOutputPlaceholder: "出力がありません。",

    closeSettingsAria: "設定を閉じる",
    interfaceSection: "インターフェース",
    interfaceLanguage: "表示言語",
    aiSection: "AI サービスと API 認証情報",
    activeAiService: "使用する AI サービス",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "OpenAI 互換 / Ollama",
    baseUrlLabel: "API ベース URL",
    presetLocalOllama: "ローカル Ollama",
    optionalLocalKeyLabel: "API キー（ローカル Ollama は省略可）",
    optionalLocalKeyPlaceholder: "sk-...（ローカル Ollama は空欄可）",
    show: "表示",
    hide: "隠す",
    showApiKeyAria: "API キーを表示",
    hideApiKeyAria: "API キーを隠す",
    showKeyScreenReaderWarning:
      "注意: API キーが画面に平文で表示されます。",
    headerModelsLabel: "ヘッダーの選択可能モデル",
    fetchModelsFromApi: "API からモデルを取得",
    customModelPlaceholder: "モデル ID を追加 (例: gemini-2.5-pro)...",
    addModel: "追加",
    modelAddedFeedback: (m) => `モデル "${m}" を選択・保存しました。`,
    loadingModelsFeedback: "API からモデルを読み込み中…",
    modelsLoadedFeedback: (n) => `${n} 件のモデルを読み込みました。`,

    savedInstructionsSection: "追加の指示",
    savedInstructionsLabel: "共通の翻訳ルール",
    savedInstructionsPlaceholder:
      "例: ブランド名 'TrAi' や 'Acme'、変数 {{name}} は翻訳しない...",

    clipboardShortcutSection: "クリップボード・ショートカット",
    clipboardShortcutLabel: "クリップボードを自動翻訳（全アプリ共通）",
    shortcutRecordingPrompt: "キーを押してください… (Esc でキャンセル)",
    shortcutDisabled: "無効",
    shortcutDisableBtn: "無効化",
    shortcutResetDefaultBtn: "初期値 (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "Ctrl、Cmd、Alt のいずれか（または F1–F12）を含めてください。",
    emptyClipboardError: "クリップボードが空です。先にテキストをコピーしてください。",
    quickOverlayShortcutLabel:
      "クイックオーバーレイ: 翻訳してクリップボードを置換",
    quickOverlayResetDefaultBtn: "初期値 (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "2つのショートカットに同じキーの組み合わせは設定できません。",
    overlayTitle: "クリップボードを翻訳…",
    overlayTranslatingTo: (name) => `${name}に翻訳中…`,
    overlaySuccessTitle: "翻訳してクリップボードにコピーしました！",
    overlayNoActiveLangs: "有効な翻訳先言語がありません。",
    overlayBackBtn: "戻る",

    languagesSection: "翻訳先の言語",
    remove: "削除",
    removeLangAria: (name, code) => `${name} (${code}) を削除`,
    langCodeLabel: "コード",
    langNameLabel: "言語名",
    langNamePlaceholder: "ポルトガル語",
    addLanguage: "+ 追加",
    invalidLangCodeError: "有効なコードを入力してください (例: PT, JA, ZH)。",
    emptyLangNameError: "言語名を入力してください。",
    duplicateLangCodeError: (c) => `コード "${c}" は既に登録されています。`,
    restoreDefaults: "初期設定に戻す (IT, DE, EN, FR, ES)",
    autosaveNote: "このデバイスに自動保存されます",
    closeEsc: "閉じる (Esc)",

    trayToggle: "TrAi を表示 / 非表示",
    traySettings: "設定…",
    trayQuit: "TrAi を終了",
    trayTooltip: "TrAi — トレイバー AI 翻訳ツール",

    defaultLangNames: {
      IT: "イタリア語",
      DE: "ドイツ語",
      EN: "英語",
      FR: "フランス語",
      ES: "スペイン語",
    },
  },

  ar: {
    dir: "rtl",
    appTitle: "TrAi — مترجم الذكاء الاصطناعي في شريط النظام",
    activeModelAria: "نموذج الذكاء الاصطناعي النشط",
    themeLight: "فاتح",
    themeDark: "داكن",
    themeSwitchToLight: "الوضع الداكن نشط. انقر للتبديل إلى الوضع الفاتح",
    themeSwitchToDark: "الوضع الفاتح نشط. انقر للتبديل إلى الوضع الداكن",
    settings: "الإعدادات",
    missingApiKeyWarning: "تنبيه: مفتاح API غير مُعدّ",
    settingsMissingKeyAria: (k) => `الإعدادات (${k} غير مُعدّ)`,

    configureApiKey: "إعداد مفتاح API",
    dismissErrorAria: "إغلاق التنبيه",
    emptySourceError: "يرجى إدخال النص المصدر للترجمة.",
    noTargetLangError: "اختر لغة هدف واحدة على الأقل من الأزرار أعلاه.",
    missingApiKeyError: (k) =>
      `مفتاح API مفقود: يرجى إعداد ${k} في الإعدادات أولاً.`,
    partialFailureError: (f, t, err) =>
      `فشلت ${f} من أصل ${t} ترجمات: ${err}`,
    clipboardError: "تعذّر النسخ إلى الحافظة.",

    targetLanguages: "لغات الترجمة",
    activeCount: (_c, f) => `${f} نشطة`,
    selectAll: "تحديد الكل",
    deselectAll: "إلغاء التحديد",
    manageLanguages: "إدارة اللغات",
    noVisibleLanguages:
      "لا توجد لغات ظاهرة. فعّل لغة واحدة على الأقل من الإعدادات.",

    sourceText: "النص المصدر",
    formatPlain: "نص عادي",
    formatHtml: "تم اكتشاف HTML",
    formatMarkdown: "تم اكتشاف Markdown",
    charCount: (_c, f) => `${f} حرف`,
    clear: "مسح",
    sourcePlaceholder:
      'الصق أو اكتب نصاً عادياً أو كود HTML أو Markdown...',

    formalityLabel: "مستوى الرسمية",
    formalityLevels: [
      "رسمي جداً",
      "رسمي",
      "مطابق للمصدر",
      "غير رسمي",
      "عفوي جداً",
    ],

    customInstructionsLabel: "تعليمات إضافية (اختياري)",
    customInstructionsPlaceholder:
      "ملاحظات لهذه الترجمة فقط (مثال: نص زر، اجعله مختصراً)...",
    savedRulesActiveBadge: "القواعد المحفوظة مفعّلة",

    shortcutPrefix: "اختصار:",
    enterKey: "إدخال",
    trayBackgroundHint: "يبقى نشطاً في شريط النظام عند إغلاق النافذة",
    cancel: "إلغاء",
    translateSimultaneously: "ترجمة متزامنة",
    translating: "جارٍ الترجمة…",
    retryingBackoff: "إعادة المحاولة تلقائياً…",

    generatedTranslationsHeading: "الترجمات الناتجة",
    metaModel: "النموذج:",
    metaResponseTime: "زمن الاستجابة:",
    metaDetectedFormat: "التنسيق المكتشف:",
    emptyResults:
      "ستظهر الترجمات هنا في بطاقات قابلة للتعديل لكل لغة محددة.",
    cardTranslating: "جارٍ الترجمة…",
    cardRetry: (a) => `محاولة ${a}/3…`,
    copy: "نسخ",
    copied: "تم النسخ!",
    copyLangAria: (name) => `نسخ الترجمة (${name})`,
    generatingPlaceholder: "جارٍ إنشاء الترجمة…",
    noOutputPlaceholder: "لا يوجد مخرجات.",

    closeSettingsAria: "إغلاق الإعدادات",
    interfaceSection: "الواجهة",
    interfaceLanguage: "لغة الواجهة",
    aiSection: "خدمة الذكاء الاصطناعي ومفاتيح API",
    activeAiService: "خدمة الذكاء الاصطناعي النشطة",
    providerGemini: "Google Gemini",
    providerOpenAi: "OpenAI",
    providerAnthropic: "Anthropic Claude",
    providerCustom: "متوافق مع OpenAI / Ollama",
    baseUrlLabel: "رابط API الأساسي",
    presetLocalOllama: "Ollama محلي",
    optionalLocalKeyLabel: "مفتاح API (اختياري لـ Ollama المحلي)",
    optionalLocalKeyPlaceholder: "sk-... (اتركه فارغاً لـ Ollama المحلي)",
    show: "إظهار",
    hide: "إخفاء",
    showApiKeyAria: "إظهار مفتاح API",
    hideApiKeyAria: "إخفاء مفتاح API",
    showKeyScreenReaderWarning:
      "تنبيه: سيؤدي هذا إلى إظهار مفتاح API كنص واضح على الشاشة.",
    headerModelsLabel: "النماذج المتاحة في الشريط العلوي",
    fetchModelsFromApi: "تحميل النماذج من API",
    customModelPlaceholder: "أضف معرّف النموذج (مثل gemini-2.5-pro)...",
    addModel: "إضافة",
    modelAddedFeedback: (m) => `تم اختيار وحفظ النموذج "${m}".`,
    loadingModelsFeedback: "جارٍ تحميل النماذج من API…",
    modelsLoadedFeedback: (n) => `تم تحميل ${n} نموذجاً من API.`,

    savedInstructionsSection: "تعليمات إضافية",
    savedInstructionsLabel: "قواعد الترجمة المتكررة",
    savedInstructionsPlaceholder:
      "مثال: لا تترجم العلامة التجارية 'TrAi' أو 'Acme'، وحافظ على {{name}}...",

    clipboardShortcutSection: "اختصار الحافظة العام",
    clipboardShortcutLabel: "ترجمة نص الحافظة تلقائياً (من أي تطبيق)",
    shortcutRecordingPrompt: "اضغط المفاتيح… (Esc للإلغاء)",
    shortcutDisabled: "معطّل",
    shortcutDisableBtn: "تعطيل",
    shortcutResetDefaultBtn: "الافتراضي (Ctrl+Shift+C)",
    shortcutNeedsModifierError:
      "يجب تضمين Ctrl أو Cmd أو Alt على الأقل (أو F1–F12).",
    emptyClipboardError: "الحافظة فارغة — انسخ نصاً أولاً.",
    quickOverlayShortcutLabel:
      "نافذة سريعة: ترجمة واستبدال نص الحافظة",
    quickOverlayResetDefaultBtn: "الافتراضي (Ctrl+Alt+Shift+C)",
    duplicateShortcutsError:
      "لا يمكن استخدام نفس اختصار المفاتيح لكلا الإجراءين.",
    overlayTitle: "ترجمة الحافظة إلى…",
    overlayTranslatingTo: (name) => `جارٍ الترجمة إلى ${name}…`,
    overlaySuccessTitle: "تمت الترجمة ونسخها إلى الحافظة!",
    overlayNoActiveLangs: "لم يتم تحديد لغات هدف نشطة.",
    overlayBackBtn: "رجوع",

    languagesSection: "لغات الترجمة",
    remove: "حذف",
    removeLangAria: (name, code) => `حذف اللغة ${name} (${code})`,
    langCodeLabel: "الرمز",
    langNameLabel: "اسم اللغة",
    langNamePlaceholder: "البرتغالية",
    addLanguage: "+ إضافة",
    invalidLangCodeError: "أدخل رمز لغة صالحاً (مثل PT أو JA أو ZH).",
    emptyLangNameError: "أدخل اسم اللغة.",
    duplicateLangCodeError: (c) => `الرمز "${c}" موجود بالفعل.`,
    restoreDefaults: "استعادة الافتراضي (IT, DE, EN, FR, ES)",
    autosaveNote: "يتم الحفظ تلقائياً على هذا الجهاز",
    closeEsc: "إغلاق (Esc)",

    trayToggle: "إظهار / إخفاء TrAi",
    traySettings: "الإعدادات…",
    trayQuit: "إنهاء TrAi",
    trayTooltip: "TrAi — مترجم الذكاء الاصطناعي",

    defaultLangNames: {
      IT: "الإيطالية",
      DE: "الألمانية",
      EN: "الإنجليزية",
      FR: "الفرنسية",
      ES: "الإسبانية",
    },
  },
};

export function getStrings(lang: UiLanguage): UiStrings {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}

export function getFormalityLabel(
  index: FormalityIndex,
  lang: UiLanguage = "en",
): string {
  return getStrings(lang).formalityLevels[index];
}

export function getLocalizedFormatLabel(
  format: DetectedFormat,
  lang: UiLanguage,
): string {
  const t = getStrings(lang);
  switch (format) {
    case "html":
      return t.formatHtml;
    case "markdown":
      return t.formatMarkdown;
    case "plain":
      return t.formatPlain;
  }
}

const KNOWN_BUILTIN_NAME_VARIANTS: Record<string, Set<string>> = {
  IT: new Set(["italian", "italiano", "italienisch", "italien", "итальянский", "意大利语", "イタリア語", "الإيطالية"]),
  DE: new Set(["german", "tedesco", "deutsch", "alemán", "allemand", "немецкий", "德语", "ドイツ語", "الألمانية"]),
  EN: new Set(["english", "inglese", "englisch", "inglés", "anglais", "английский", "英语", "英語", "الإنجليزية"]),
  FR: new Set(["french", "francese", "französisch", "francés", "français", "французский", "法语", "フランス語", "الفرنسية"]),
  ES: new Set(["spanish", "spagnolo", "spanisch", "español", "espagnol", "испанский", "西班牙语", "スペイン語", "الإسبانية"]),
};

export function resolveLanguageDisplayName(
  code: string,
  storedName: string,
  uiLang: UiLanguage,
): string {
  const upper = code.toUpperCase();
  const variants = KNOWN_BUILTIN_NAME_VARIANTS[upper];
  if (variants && variants.has(storedName.trim().toLowerCase())) {
    return getStrings(uiLang).defaultLangNames[upper] ?? storedName;
  }
  return storedName;
}
