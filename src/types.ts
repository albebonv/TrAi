export type ProviderId = "gemini" | "openai" | "anthropic" | "custom";

export type UiLanguage =
  | "en"
  | "it"
  | "de"
  | "es"
  | "fr"
  | "ru"
  | "zh"
  | "ja"
  | "ar";

export type DetectedFormat = "html" | "markdown" | "plain";

/**
 * 0 = Very formal, 1 = Formal, 2 = Match input (center default), 3 = Informal, 4 = Very informal
 */
export type FormalityIndex = 0 | 1 | 2 | 3 | 4;

export interface LanguageConfig {
  code: string;
  name: string;
  /** Whether the language pill is visible on the main screen */
  visible: boolean;
  /** Whether the language is selected as an active translation target */
  active: boolean;
}

export interface ProviderSettings {
  apiKey: string;
  selectedModel: string;
  availableModels: string[];
  baseUrl?: string;
}

export interface AppSettings {
  uiLanguage: UiLanguage;
  activeProvider: ProviderId;
  providers: Record<ProviderId, ProviderSettings>;
  languages: LanguageConfig[];
  /** Persistent recurring translation rules saved in Settings */
  savedInstructions: string;
  /** Selected output formality index (0..4, default 2 = Match input) */
  formalityIndex: FormalityIndex;
  /** System-wide global shortcut to auto-translate clipboard text in main window (empty = disabled) */
  clipboardShortcut: string;
  /** System-wide global shortcut to open quick language picker overlay & replace clipboard (empty = disabled) */
  quickOverlayShortcut: string;
}

export type CardStatus = "idle" | "loading" | "retrying" | "success" | "error";

export interface TranslationCardState {
  code: string;
  name: string;
  status: CardStatus;
  output: string;
  durationMs?: number;
  retryAttempt?: number;
  errorMessage?: string;
}

export interface TranslationRunMetadata {
  providerId: ProviderId;
  providerName: string;
  model: string;
  durationMs: number;
  format: DetectedFormat;
  completedCount: number;
  totalCount: number;
}
