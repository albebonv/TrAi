import { resolveLanguageDisplayName } from "../i18n/translations";
import type {
  AppSettings,
  DetectedFormat,
  FormalityIndex,
  LanguageConfig,
  ProviderId,
} from "../types";
import { sanitizeTranslationOutput } from "../utils/formatDetector";
import {
  ApiRequestError,
  isRetryableStatus,
  withExponentialBackoff,
} from "../utils/retry";
import { performHttpRequest } from "./httpClient";
import { isProviderApiKeyMissing, PROVIDER_CATALOG } from "./storage";

export function buildFormalityPromptRule(formalityIndex: FormalityIndex): string {
  switch (formalityIndex) {
    case 0:
      return "FORMALITY & REGISTER RULE (VERY FORMAL): Use a highly formal, elevated, institutional, or honorific register in the target language (e.g., polite/honorific pronouns such as Lei/Sie/usted/vous/Вы/您/尊敬語・謙譲語 where applicable, refined vocabulary, and zero colloquialisms), regardless of how casual the source text is.";
    case 1:
      return "FORMALITY & REGISTER RULE (FORMAL): Use a polite, respectful, professional register in the target language (e.g., formal pronouns such as Lei/Sie/usted/vous/Вы/您/丁寧語 where applicable, professional phrasing, avoiding slang).";
    case 2:
      return "FORMALITY & REGISTER RULE (MATCH INPUT): Preserve the exact same level of formality, tone, and register as the source text (neither making it more formal nor more casual).";
    case 3:
      return "FORMALITY & REGISTER RULE (INFORMAL): Use a friendly, approachable, conversational register in the target language (e.g., familiar pronouns such as tu/du/tú/tu/ты/你 and natural everyday phrasing).";
    case 4:
      return "FORMALITY & REGISTER RULE (VERY INFORMAL): Use a very casual, relaxed, colloquial spoken register in the target language (familiar pronouns, natural idiomatic expressions, and warm chat-like tone while preserving accurate meaning).";
  }
}

export function buildSystemInstruction(params: {
  targetLanguage: LanguageConfig;
  format: DetectedFormat;
  formalityIndex: FormalityIndex;
  savedInstructions: string;
  sessionInstructions?: string;
}): string {
  const {
    targetLanguage,
    format,
    formalityIndex,
    savedInstructions,
    sessionInstructions,
  } = params;

  const englishTargetName = resolveLanguageDisplayName(
    targetLanguage.code,
    targetLanguage.name,
    "en",
  );

  const formatRule =
    format === "html"
      ? [
          "FORMAT RULE (HTML DETECTED):",
          "- The input contains HTML markup.",
          "- Preserve 100% of all HTML tags, element hierarchy, attributes, classes (`class`), `id`, `href`, `src`, `style`, `data-*`, HTML entities, and indentation.",
          "- Translate ONLY the human-readable text content (and user-facing text attributes such as `alt`, `title`, `placeholder`, `aria-label` when present).",
          "- Return RAW HTML only. Do NOT wrap the output in Markdown code fences (no ```html) and do NOT add explanations.",
        ].join("\n")
      : format === "markdown"
        ? [
            "FORMAT RULE (MARKDOWN DETECTED):",
            "- The input contains Markdown formatting.",
            "- Preserve 100% of all Markdown syntax, headings, bold/italic markers, links/URLs, list structure, tables, inline code, and code blocks.",
            "- Do NOT translate code identifiers inside inline code or fenced code blocks unless they are natural-language comments.",
            "- Return RAW Markdown only without wrapping the entire response in extra code fences and without commentary.",
          ].join("\n")
        : [
            "FORMAT RULE (PLAIN TEXT DETECTED):",
            "- The input is plain text.",
            "- Return PLAIN TEXT ONLY.",
            "- Do NOT add any HTML tags or Markdown formatting (`**`, `#`, `*`, backticks, code fences, etc.).",
            "- Preserve original line breaks, paragraph spacing, and punctuation.",
          ].join("\n");

  const combinedInstructions = [
    savedInstructions.trim(),
    sessionInstructions?.trim() ?? "",
  ]
    .filter(Boolean)
    .join("\n");

  const extra = combinedInstructions
    ? `ADDITIONAL USER INSTRUCTIONS (MUST FOLLOW):\n${combinedInstructions}`
    : "";

  return [
    `You are a professional native translator.`,
    `Translate the user-provided source text accurately and naturally into ${englishTargetName} (language code: ${targetLanguage.code}).`,
    `Automatically detect the source language. If the source text is already entirely in ${englishTargetName} (${targetLanguage.code}) AND already matches the requested formality level, return it unchanged while strictly preserving its exact format; if the formality level differs from the requested register, adapt its register in ${englishTargetName} accordingly.`,
    buildFormalityPromptRule(formalityIndex),
    formatRule,
    extra,
    "CRITICAL: Output ONLY the translated text itself—no preamble, no notes, no quotes around the response.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function parseApiErrorMessage(status: number, rawBody: string, providerName: string): string {
  try {
    const parsed = JSON.parse(rawBody);
    const msg =
      parsed?.error?.message ||
      parsed?.message ||
      (typeof parsed?.error === "string" ? parsed.error : null);
    if (msg) {
      return `${providerName} (${status}): ${msg}`;
    }
  } catch {
    // Fallback to raw snippet
  }

  if (status === 401 || status === 403) {
    return `${providerName} (${status}): Invalid API Key or insufficient permissions.`;
  }
  if (status === 429) {
    return `${providerName} (429): Rate limit reached. Please retry in a few seconds.`;
  }
  if (status >= 500) {
    return `${providerName} (${status}): Temporary AI server error.`;
  }

  const snippet = rawBody.slice(0, 180).trim();
  return snippet
    ? `${providerName} (${status}): ${snippet}`
    : `${providerName}: HTTP error ${status}.`;
}

async function callProviderOnce(params: {
  providerId: ProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
  systemPrompt: string;
  sourceText: string;
  signal?: AbortSignal;
}): Promise<string> {
  const { providerId, apiKey, model, baseUrl, systemPrompt, sourceText, signal } =
    params;
  const providerName = PROVIDER_CATALOG[providerId].name;

  if (providerId === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const body = JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: sourceText }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    });

    const res = await performHttpRequest({
      url,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey.trim(),
      },
      body,
      signal,
    });

    if (res.status < 200 || res.status >= 300) {
      throw new ApiRequestError(
        parseApiErrorMessage(res.status, res.body, providerName),
        {
          status: res.status,
          retryable: isRetryableStatus(res.status),
        },
      );
    }

    const data = JSON.parse(res.body);
    const parts = data?.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
      ? parts
          .map((p: { text?: string }) => p.text ?? "")
          .join("")
      : "";

    if (!text && data?.promptFeedback?.blockReason) {
      throw new ApiRequestError(
        `${providerName}: Content blocked by safety filter (${data.promptFeedback.blockReason}).`,
        { retryable: false },
      );
    }
    if (!text) {
      throw new ApiRequestError(
        `${providerName}: Empty response received from model ${model}.`,
        { retryable: true },
      );
    }
    return text;
  }

  if (providerId === "anthropic") {
    const url = "https://api.anthropic.com/v1/messages";
    const body = JSON.stringify({
      model,
      max_tokens: 8192,
      temperature: 0.2,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: sourceText,
        },
      ],
    });

    const res = await performHttpRequest({
      url,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey.trim(),
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body,
      signal,
    });

    if (res.status < 200 || res.status >= 300) {
      throw new ApiRequestError(
        parseApiErrorMessage(res.status, res.body, providerName),
        {
          status: res.status,
          retryable: isRetryableStatus(res.status),
        },
      );
    }

    const data = JSON.parse(res.body);
    const blocks = Array.isArray(data?.content) ? data.content : [];
    const text = blocks
      .filter((b: { type?: string }) => b.type === "text")
      .map((b: { text?: string }) => b.text ?? "")
      .join("");

    if (!text) {
      throw new ApiRequestError(
        `${providerName}: Empty response received from model ${model}.`,
        { retryable: true },
      );
    }
    return text;
  }

  // OpenAI or OpenAI-Compatible (Ollama / OpenRouter / Groq / LM Studio)
  const normalizedBase = (
    providerId === "openai"
      ? "https://api.openai.com/v1"
      : baseUrl || "http://localhost:11434/v1"
  ).replace(/\/+$/, "");

  const url = `${normalizedBase}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey.trim()) {
    headers["Authorization"] = `Bearer ${apiKey.trim()}`;
  }

  const body = JSON.stringify({
    model,
    temperature: 0.2,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: sourceText },
    ],
  });

  const res = await performHttpRequest({
    url,
    method: "POST",
    headers,
    body,
    signal,
  });

  if (res.status < 200 || res.status >= 300) {
    throw new ApiRequestError(
      parseApiErrorMessage(res.status, res.body, providerName),
      {
        status: res.status,
        retryable: isRetryableStatus(res.status),
      },
    );
  }

  const data = JSON.parse(res.body);
  const text = data?.choices?.[0]?.message?.content ?? "";
  if (!text) {
    throw new ApiRequestError(
      `${providerName}: Empty response received from model ${model}.`,
      { retryable: true },
    );
  }
  return text;
}

export interface SingleLanguageResult {
  code: string;
  output: string;
  durationMs: number;
}

export interface TranslateBatchCallbacks {
  onCardRetry?: (code: string, attempt: number, maxRetries: number) => void;
  onCardSuccess?: (result: SingleLanguageResult) => void;
  onCardError?: (code: string, errorMessage: string, durationMs: number) => void;
}

export async function translateSimultaneously(params: {
  settings: AppSettings;
  sourceText: string;
  format: DetectedFormat;
  targetLanguages: LanguageConfig[];
  sessionInstructions?: string;
  signal?: AbortSignal;
  callbacks?: TranslateBatchCallbacks;
}): Promise<{
  durationMs: number;
  succeeded: number;
  failed: number;
  firstError?: string;
}> {
  const {
    settings,
    sourceText,
    format,
    targetLanguages,
    sessionInstructions,
    signal,
    callbacks,
  } = params;

  const providerId = settings.activeProvider;
  const prov = settings.providers[providerId];

  if (isProviderApiKeyMissing(settings, providerId)) {
    throw new ApiRequestError(
      `Configure your ${PROVIDER_CATALOG[providerId].keyLabel} in Settings first.`,
      { retryable: false },
    );
  }

  const startedAt = performance.now();
  let succeeded = 0;
  let failed = 0;
  let firstError: string | undefined;

  await Promise.all(
    targetLanguages.map(async (lang) => {
      const cardStart = performance.now();
      const systemPrompt = buildSystemInstruction({
        targetLanguage: lang,
        format,
        formalityIndex: settings.formalityIndex,
        savedInstructions: settings.savedInstructions,
        sessionInstructions,
      });

      try {
        const rawText = await withExponentialBackoff(
          () =>
            callProviderOnce({
              providerId,
              apiKey: prov.apiKey,
              model: prov.selectedModel,
              baseUrl: prov.baseUrl,
              systemPrompt,
              sourceText,
              signal,
            }),
          {
            maxRetries: 3,
            baseDelayMs: 900,
            maxDelayMs: 8000,
            signal,
            onRetry: (attempt, maxRetries) => {
              callbacks?.onCardRetry?.(lang.code, attempt, maxRetries);
            },
          },
        );

        const cleaned = sanitizeTranslationOutput(rawText, sourceText, format);
        const cardDuration = Math.round(performance.now() - cardStart);
        succeeded += 1;
        callbacks?.onCardSuccess?.({
          code: lang.code,
          output: cleaned,
          durationMs: cardDuration,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          throw err;
        }
        failed += 1;
        const msg =
          err instanceof Error
            ? err.message
            : "Unexpected error during translation.";
        if (!firstError) {
          firstError = msg;
        }
        const cardDuration = Math.round(performance.now() - cardStart);
        callbacks?.onCardError?.(lang.code, msg, cardDuration);
      }
    }),
  );

  return {
    durationMs: Math.round(performance.now() - startedAt),
    succeeded,
    failed,
    firstError,
  };
}

export async function fetchLiveModelsForProvider(
  settings: AppSettings,
  providerId: ProviderId,
): Promise<string[]> {
  const prov = settings.providers[providerId];
  const providerName = PROVIDER_CATALOG[providerId].name;

  if (isProviderApiKeyMissing(settings, providerId)) {
    throw new ApiRequestError(
      `Enter your ${PROVIDER_CATALOG[providerId].keyLabel} first to load models from the API.`,
    );
  }

  if (providerId === "gemini") {
    const res = await performHttpRequest({
      url: "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
      method: "GET",
      headers: {
        "x-goog-api-key": prov.apiKey.trim(),
      },
      timeoutMs: 15_000,
    });
    if (res.status < 200 || res.status >= 300) {
      throw new ApiRequestError(
        parseApiErrorMessage(res.status, res.body, providerName),
      );
    }
    const data = JSON.parse(res.body);
    const models: string[] = (data?.models ?? [])
      .filter(
        (m: { name?: string; supportedGenerationMethods?: string[] }) =>
          typeof m.name === "string" &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          m.name.includes("gemini"),
      )
      .map((m: { name: string }) => m.name.replace(/^models\//, ""));

    return models.length > 0
      ? models
      : [...PROVIDER_CATALOG.gemini.defaultModels];
  }

  if (providerId === "anthropic") {
    const res = await performHttpRequest({
      url: "https://api.anthropic.com/v1/models",
      method: "GET",
      headers: {
        "x-api-key": prov.apiKey.trim(),
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      timeoutMs: 15_000,
    });
    if (res.status < 200 || res.status >= 300) {
      throw new ApiRequestError(
        parseApiErrorMessage(res.status, res.body, providerName),
      );
    }
    const data = JSON.parse(res.body);
    const models: string[] = (data?.data ?? [])
      .map((m: { id?: string }) => m.id)
      .filter((id: unknown): id is string => typeof id === "string" && id.length > 0);
    return models.length > 0
      ? models
      : [...PROVIDER_CATALOG.anthropic.defaultModels];
  }

  const normalizedBase = (
    providerId === "openai"
      ? "https://api.openai.com/v1"
      : prov.baseUrl || "http://localhost:11434/v1"
  ).replace(/\/+$/, "");

  const headers: Record<string, string> = {};
  if (prov.apiKey.trim()) {
    headers["Authorization"] = `Bearer ${prov.apiKey.trim()}`;
  }

  const res = await performHttpRequest({
    url: `${normalizedBase}/models`,
    method: "GET",
    headers,
    timeoutMs: 15_000,
  });

  if (res.status < 200 || res.status >= 300) {
    throw new ApiRequestError(
      parseApiErrorMessage(res.status, res.body, providerName),
    );
  }

  const data = JSON.parse(res.body);
  const rawList: string[] = (data?.data ?? data?.models ?? [])
    .map((m: { id?: string; name?: string }) => m.id ?? m.name)
    .filter((id: unknown): id is string => typeof id === "string" && id.length > 0);

  const filtered =
    providerId === "openai"
      ? rawList.filter((id) => /^(gpt-|o1|o3|o4|chatgpt)/i.test(id)).sort()
      : rawList;

  return filtered.length > 0
    ? filtered
    : [...PROVIDER_CATALOG[providerId].defaultModels];
}
