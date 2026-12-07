import { describe, expect, it, vi } from "vitest";
import {
  getFormalityLabel,
  getStrings,
  resolveLanguageDisplayName,
  UI_LANGUAGE_OPTIONS,
} from "../src/i18n/translations";
import {
  buildFormalityPromptRule,
  buildSystemInstruction,
} from "../src/services/aiProviders";
import {
  createDefaultLanguages,
  createDefaultSettings,
  isProviderApiKeyMissing,
} from "../src/services/storage";
import {
  detectInputFormat,
  getFormatBadgeLabel,
  sanitizeTranslationOutput,
} from "../src/utils/formatDetector";
import { ApiRequestError, withExponentialBackoff } from "../src/utils/retry";
import {
  DEFAULT_CLIPBOARD_SHORTCUT,
  DEFAULT_QUICK_OVERLAY_SHORTCUT,
  formatShortcutForDisplay,
  keyboardEventToShortcut,
} from "../src/utils/shortcut";

describe("detectInputFormat", () => {
  it("detects plain text and ignores math inequalities or email brackets", () => {
    expect(detectInputFormat("")).toBe("plain");
    expect(detectInputFormat("Hello world, how are you today?")).toBe("plain");
    expect(detectInputFormat("If x < 10 and y > 5 then continue")).toBe("plain");
    expect(detectInputFormat("Contact <info@example.com> for support")).toBe(
      "plain",
    );
    expect(getFormatBadgeLabel("plain")).toBe("Plain text");
  });

  it("detects HTML tags, attributes, void tags, and comments", () => {
    expect(
      detectInputFormat('<div class="card"><h1>Welcome</h1><p>Body</p></div>'),
    ).toBe("html");
    expect(detectInputFormat("First line<br>Second line")).toBe("html");
    expect(detectInputFormat('<a href="/home" title="Home">Go</a>')).toBe(
      "html",
    );
    expect(detectInputFormat("<!-- hero -->Text")).toBe("html");
    expect(getFormatBadgeLabel("html")).toBe("HTML detected");
  });

  it("detects Markdown formatting when no HTML tags are present", () => {
    expect(detectInputFormat("# Main Heading\n\nSimple paragraph.")).toBe(
      "markdown",
    );
    expect(detectInputFormat("Visit [our website](https://example.com)")).toBe(
      "markdown",
    );
    expect(detectInputFormat("This is **very important** for the team.")).toBe(
      "markdown",
    );
    expect(detectInputFormat("- First item\n- Second item")).toBe("markdown");
    expect(getFormatBadgeLabel("markdown")).toBe("Markdown detected");
  });

  it("strips accidental outer markdown fences unless input started with fence", () => {
    const raw = '```html\n<p class="lead">Hello world</p>\n```';
    expect(
      sanitizeTranslationOutput(raw, '<p class="lead">Ciao mondo</p>', "html"),
    ).toBe('<p class="lead">Hello world</p>');

    const fencedInput = "```js\n// comment\n```";
    expect(sanitizeTranslationOutput(fencedInput, fencedInput, "markdown")).toBe(
      fencedInput,
    );
  });
});

describe("withExponentialBackoff", () => {
  it("retries transient 429 / 503 errors and resolves on success", async () => {
    let calls = 0;
    const retries: number[] = [];

    const result = await withExponentialBackoff(
      async () => {
        calls += 1;
        if (calls < 3) {
          throw new ApiRequestError("Rate limit", {
            status: 429,
            retryable: true,
            retryAfterMs: 10,
          });
        }
        return "Translated!";
      },
      {
        maxRetries: 3,
        baseDelayMs: 10,
        onRetry: (attempt) => retries.push(attempt),
      },
    );

    expect(result).toBe("Translated!");
    expect(calls).toBe(3);
    expect(retries).toEqual([1, 2]);
  });

  it("does not retry non-retryable 401 auth errors", async () => {
    const fn = vi.fn(async () => {
      throw new ApiRequestError("Invalid API key", {
        status: 401,
        retryable: false,
      });
    });

    await expect(
      withExponentialBackoff(fn, { maxRetries: 3, baseDelayMs: 10 }),
    ).rejects.toThrow("Invalid API key");
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("settings, i18n, formality, and recurring instructions", () => {
  it("defaults to English UI, center formality (Match input = 2), and IT, DE, EN, FR, ES languages", () => {
    const defaults = createDefaultSettings();
    expect(defaults.uiLanguage).toBe("en");
    expect(defaults.formalityIndex).toBe(2);
    expect(defaults.savedInstructions).toBe("");
    expect(getFormalityLabel(2, "en")).toBe("Match input");
    expect(getFormalityLabel(0, "it")).toBe("Più formale");
    expect(getFormalityLabel(4, "it")).toBe("Più informale");

    const langs = createDefaultLanguages();
    expect(langs.map((l) => l.code)).toEqual(["IT", "DE", "EN", "FR", "ES"]);
    expect(langs.every((l) => l.visible && l.active)).toBe(true);
  });

  it("combines recurring saved instructions, session instructions, and formality in AI prompt", () => {
    expect(buildFormalityPromptRule(0)).toContain("VERY FORMAL");
    expect(buildFormalityPromptRule(2)).toContain("MATCH INPUT");
    expect(buildFormalityPromptRule(4)).toContain("VERY INFORMAL");

    const prompt = buildSystemInstruction({
      targetLanguage: { code: "DE", name: "German", visible: true, active: true },
      format: "plain",
      formalityIndex: 1,
      savedInstructions: "Never translate brand 'TrAi'.",
      sessionInstructions: "Keep under 10 words.",
    });

    expect(prompt).toContain("FORMALITY & REGISTER RULE (FORMAL)");
    expect(prompt).toContain("Never translate brand 'TrAi'.");
    expect(prompt).toContain("Keep under 10 words.");
  });

  it("supports all 9 interface languages including RTL for Arabic", () => {
    expect(UI_LANGUAGE_OPTIONS.map((o) => o.code)).toEqual([
      "en",
      "it",
      "de",
      "es",
      "fr",
      "ru",
      "zh",
      "ja",
      "ar",
    ]);
    expect(getStrings("en").dir).toBe("ltr");
    expect(getStrings("ar").dir).toBe("rtl");
    expect(resolveLanguageDisplayName("IT", "Italiano", "en")).toBe("Italian");
    expect(resolveLanguageDisplayName("DE", "German", "ja")).toBe("ドイツ語");
  });

  it("detects missing API key for cloud providers while allowing keyless local Ollama", () => {
    const s = createDefaultSettings();
    expect(isProviderApiKeyMissing(s, "gemini")).toBe(true);
    s.providers.gemini.apiKey = "AIzaTestKey";
    expect(isProviderApiKeyMissing(s, "gemini")).toBe(false);

    expect(isProviderApiKeyMissing(s, "custom")).toBe(false);
    s.providers.custom.baseUrl = "https://openrouter.ai/api/v1";
    expect(isProviderApiKeyMissing(s, "custom")).toBe(true);
  });

  it("parses and formats global clipboard & quick-overlay shortcuts", () => {
    const defaults = createDefaultSettings();
    expect(defaults.clipboardShortcut).toBe(DEFAULT_CLIPBOARD_SHORTCUT);
    expect(defaults.quickOverlayShortcut).toBe(DEFAULT_QUICK_OVERLAY_SHORTCUT);
    expect(formatShortcutForDisplay(DEFAULT_CLIPBOARD_SHORTCUT, true)).toBe(
      "Ctrl + Shift + C",
    );
    expect(
      formatShortcutForDisplay(DEFAULT_QUICK_OVERLAY_SHORTCUT, false),
    ).toBe("Ctrl + Alt + Shift + C");
    expect(formatShortcutForDisplay(DEFAULT_QUICK_OVERLAY_SHORTCUT, true)).toBe(
      "Ctrl + ⌥ + Shift + C",
    );
    expect(formatShortcutForDisplay("Super+Shift+V", true)).toBe(
      "⌘ + Shift + V",
    );
    expect(formatShortcutForDisplay("Super+Shift+V", false)).toBe(
      "Win + Shift + V",
    );

    expect(
      keyboardEventToShortcut({
        code: "KeyC",
        key: "C",
        ctrlKey: true,
        shiftKey: true,
        altKey: false,
        metaKey: false,
      }),
    ).toEqual({ shortcut: "Control+Shift+C" });

    expect(
      keyboardEventToShortcut({
        code: "KeyC",
        key: "Ç",
        ctrlKey: true,
        altKey: true,
        shiftKey: true,
        metaKey: false,
      }),
    ).toEqual({ shortcut: "Control+Alt+Shift+C" });

    // Rejects unmodified single typing keys so users never lock out normal typing
    expect(
      keyboardEventToShortcut({
        code: "KeyC",
        key: "c",
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        metaKey: false,
      }),
    ).toEqual({ missingModifier: true });
  });
});
