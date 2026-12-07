import { TRANSLATIONS } from "../i18n/translations";
import type {
  AppSettings,
  FormalityIndex,
  LanguageConfig,
  ProviderId,
  ProviderSettings,
  UiLanguage,
} from "../types";
import {
  DEFAULT_CLIPBOARD_SHORTCUT,
  DEFAULT_QUICK_OVERLAY_SHORTCUT,
} from "../utils/shortcut";

const SETTINGS_STORAGE_KEY = "trai:settings:v1";
export const COLOR_SCHEME_STORAGE_KEY = "trai:color-scheme";

export const DEFAULT_LANGUAGES: readonly LanguageConfig[] = [
  { code: "IT", name: "Italian", visible: true, active: true },
  { code: "DE", name: "German", visible: true, active: true },
  { code: "EN", name: "English", visible: true, active: true },
  { code: "FR", name: "French", visible: true, active: true },
  { code: "ES", name: "Spanish", visible: true, active: true },
];

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  shortName: string;
  keyLabel: string;
  keyPlaceholder: string;
  defaultModels: string[];
  defaultBaseUrl?: string;
}

export const PROVIDER_CATALOG: Record<ProviderId, ProviderMeta> = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    shortName: "Gemini",
    keyLabel: "Gemini API Key",
    keyPlaceholder: "AIzaSy...",
    defaultModels: [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.5-flash-lite",
      "gemini-2.0-flash",
    ],
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    shortName: "OpenAI",
    keyLabel: "OpenAI API Key",
    keyPlaceholder: "sk-proj-...",
    defaultModels: [
      "gpt-4.1-mini",
      "gpt-4.1",
      "gpt-4.1-nano",
      "gpt-4o",
      "gpt-4o-mini",
    ],
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic Claude",
    shortName: "Claude",
    keyLabel: "Anthropic API Key",
    keyPlaceholder: "sk-ant-...",
    defaultModels: [
      "claude-sonnet-4-5",
      "claude-haiku-4-5",
      "claude-3-7-sonnet-latest",
      "claude-3-5-haiku-latest",
    ],
  },
  custom: {
    id: "custom",
    name: "OpenAI Compatible / Ollama",
    shortName: "Custom / Ollama",
    keyLabel: "API Key",
    keyPlaceholder: "sk-...",
    defaultModels: ["llama3.2", "qwen2.5", "gemma3", "mistral"],
    defaultBaseUrl: "http://localhost:11434/v1",
  },
};

export function createDefaultLanguages(): LanguageConfig[] {
  return DEFAULT_LANGUAGES.map((lang) => ({ ...lang }));
}

function createDefaultProviderSettings(): Record<ProviderId, ProviderSettings> {
  return {
    gemini: {
      apiKey: "",
      selectedModel: PROVIDER_CATALOG.gemini.defaultModels[0],
      availableModels: [...PROVIDER_CATALOG.gemini.defaultModels],
    },
    openai: {
      apiKey: "",
      selectedModel: PROVIDER_CATALOG.openai.defaultModels[0],
      availableModels: [...PROVIDER_CATALOG.openai.defaultModels],
    },
    anthropic: {
      apiKey: "",
      selectedModel: PROVIDER_CATALOG.anthropic.defaultModels[0],
      availableModels: [...PROVIDER_CATALOG.anthropic.defaultModels],
    },
    custom: {
      apiKey: "",
      selectedModel: PROVIDER_CATALOG.custom.defaultModels[0],
      availableModels: [...PROVIDER_CATALOG.custom.defaultModels],
      baseUrl: PROVIDER_CATALOG.custom.defaultBaseUrl,
    },
  };
}

export function createDefaultSettings(): AppSettings {
  return {
    uiLanguage: "en",
    activeProvider: "gemini",
    providers: createDefaultProviderSettings(),
    languages: createDefaultLanguages(),
    savedInstructions: "",
    formalityIndex: 2,
    clipboardShortcut: DEFAULT_CLIPBOARD_SHORTCUT,
    quickOverlayShortcut: DEFAULT_QUICK_OVERLAY_SHORTCUT,
  };
}

function isValidFormalityIndex(val: unknown): val is FormalityIndex {
  return val === 0 || val === 1 || val === 2 || val === 3 || val === 4;
}

export function loadSettings(): AppSettings {
  const defaults = createDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;

    const parsed = JSON.parse(raw) as Partial<AppSettings> & {
      customInstructions?: string;
    };

    const uiLanguage: UiLanguage =
      parsed.uiLanguage && parsed.uiLanguage in TRANSLATIONS
        ? parsed.uiLanguage
        : "en";

    const activeProvider: ProviderId =
      parsed.activeProvider && parsed.activeProvider in PROVIDER_CATALOG
        ? parsed.activeProvider
        : defaults.activeProvider;

    const providers = createDefaultProviderSettings();
    if (parsed.providers && typeof parsed.providers === "object") {
      for (const id of Object.keys(PROVIDER_CATALOG) as ProviderId[]) {
        const savedProv = parsed.providers[id];
        if (savedProv && typeof savedProv === "object") {
          const models =
            Array.isArray(savedProv.availableModels) &&
            savedProv.availableModels.length > 0
              ? savedProv.availableModels.filter(
                  (m): m is string => typeof m === "string" && m.trim().length > 0,
                )
              : providers[id].availableModels;

          const selectedModel =
            typeof savedProv.selectedModel === "string" &&
            savedProv.selectedModel.trim()
              ? savedProv.selectedModel.trim()
              : models[0];

          if (!models.includes(selectedModel)) {
            models.unshift(selectedModel);
          }

          providers[id] = {
            apiKey: typeof savedProv.apiKey === "string" ? savedProv.apiKey : "",
            selectedModel,
            availableModels: models,
            baseUrl:
              id === "custom"
                ? typeof savedProv.baseUrl === "string" && savedProv.baseUrl.trim()
                  ? savedProv.baseUrl.trim()
                  : PROVIDER_CATALOG.custom.defaultBaseUrl
                : undefined,
          };
        }
      }
    }

    const languages =
      Array.isArray(parsed.languages) && parsed.languages.length > 0
        ? parsed.languages
            .filter(
              (l): l is LanguageConfig =>
                Boolean(l) &&
                typeof l.code === "string" &&
                l.code.trim().length > 0 &&
                typeof l.name === "string" &&
                l.name.trim().length > 0,
            )
            .map((l) => ({
              code: l.code.trim().toUpperCase(),
              name: l.name.trim(),
              visible: l.visible !== false,
              active: Boolean(l.active),
            }))
        : createDefaultLanguages();

    // Migrate legacy `customInstructions` if `savedInstructions` is not yet stored
    const savedInstructions =
      typeof parsed.savedInstructions === "string"
        ? parsed.savedInstructions
        : typeof parsed.customInstructions === "string"
          ? parsed.customInstructions
          : "";

    const formalityIndex: FormalityIndex = isValidFormalityIndex(
      parsed.formalityIndex,
    )
      ? parsed.formalityIndex
      : 2;

    const clipboardShortcut =
      typeof parsed.clipboardShortcut === "string"
        ? parsed.clipboardShortcut.trim()
        : DEFAULT_CLIPBOARD_SHORTCUT;

    const quickOverlayShortcut =
      typeof parsed.quickOverlayShortcut === "string"
        ? parsed.quickOverlayShortcut.trim()
        : DEFAULT_QUICK_OVERLAY_SHORTCUT;

    return {
      uiLanguage,
      activeProvider,
      providers,
      languages: languages.length > 0 ? languages : createDefaultLanguages(),
      savedInstructions,
      formalityIndex,
      clipboardShortcut,
      quickOverlayShortcut,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / restricted access errors cleanly
  }
}

export function isLocalEndpoint(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]"
    );
  } catch {
    return false;
  }
}

export function isProviderApiKeyMissing(
  settings: AppSettings,
  providerId: ProviderId = settings.activeProvider,
): boolean {
  const prov = settings.providers[providerId];
  if (providerId === "custom" && isLocalEndpoint(prov.baseUrl)) {
    return false;
  }
  return prov.apiKey.trim().length === 0;
}

export type ResolvedTheme = "light" | "dark";

export function getSystemTheme(): ResolvedTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function getStoredThemeOverride(): ResolvedTheme | null {
  try {
    const stored = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
    return null;
  } catch {
    return null;
  }
}

export function getCurrentlyRenderedTheme(): ResolvedTheme {
  return getStoredThemeOverride() ?? getSystemTheme();
}

export function applyMetaColorScheme(override: ResolvedTheme | null): void {
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (meta) {
    meta.content = override ?? "light dark";
  }
}

export function toggleColorScheme(): ResolvedTheme {
  const currentRendered = getCurrentlyRenderedTheme();
  const target: ResolvedTheme = currentRendered === "dark" ? "light" : "dark";
  const systemTheme = getSystemTheme();

  try {
    if (target === systemTheme) {
      localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      applyMetaColorScheme(null);
    } else {
      localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, target);
      applyMetaColorScheme(target);
    }
  } catch {
    applyMetaColorScheme(target);
  }

  return target;
}
