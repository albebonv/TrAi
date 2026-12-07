import { getLocalizedFormatLabel } from "../i18n/translations";
import type { DetectedFormat, UiLanguage } from "../types";

const KNOWN_HTML_TAGS = new Set([
  "a", "abbr", "address", "article", "aside", "audio", "b", "bdi", "bdo",
  "blockquote", "body", "br", "button", "canvas", "caption", "cite", "code",
  "col", "colgroup", "data", "datalist", "dd", "del", "details", "dfn",
  "dialog", "div", "dl", "dt", "em", "embed", "fieldset", "figcaption",
  "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "head",
  "header", "hgroup", "hr", "html", "i", "iframe", "img", "input", "ins",
  "kbd", "label", "legend", "li", "link", "main", "map", "mark", "menu",
  "meta", "meter", "nav", "noscript", "object", "ol", "optgroup", "option",
  "output", "p", "picture", "pre", "progress", "q", "rp", "rt", "ruby",
  "s", "samp", "script", "search", "section", "select", "slot", "small",
  "source", "span", "strong", "style", "sub", "summary", "sup", "svg",
  "table", "tbody", "td", "template", "textarea", "tfoot", "th", "thead",
  "time", "title", "tr", "track", "u", "ul", "var", "video", "wbr",
]);

const HTML_DOCTYPE_OR_COMMENT_RE = /<!DOCTYPE\s+html\b|<!--[\s\S]*?-->/i;
const HTML_OPEN_OR_VOID_TAG_RE =
  /<([a-zA-Z][a-zA-Z0-9-]*)(?:\s+[a-zA-Z_:][a-zA-Z0-9_.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;
const HTML_CLOSING_TAG_RE = /<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>/;

const MD_PATTERNS: RegExp[] = [
  /^#{1,6}\s+\S/m, // Headings: # Title
  /!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)/, // Image: ![alt](url)
  /\[[^\]]+\]\([^)\s]+(?:\s+"[^"]*")?\)/, // Link: [label](url)
  /```[\s\S]*?```/, // Fenced code block
  /`[^`\n]+`/, // Inline code
  /\*\*[^*\n]+?\*\*/, // Bold **text**
  /__[^_\n]+?__/, // Bold __text__
  /(?:^|[\s(])\*[^*\s][^*\n]*?\*(?=$|[\s.,!?;:)])/m, // Italic *text*
  /(?:^|[\s(])_[^_\s][^_\n]*?_(?=$|[\s.,!?;:)])/m, // Italic _text_
  /~~[^~\n]+?~~/, // Strikethrough ~~text~~
  /^\s*>\s+\S/m, // Blockquote
  /^\s*(?:[-*+]|\d+\.)\s+\S[\s\S]*?\n\s*(?:[-*+]|\d+\.)\s+\S/m, // Multi-line list
  /^\s*[-*+]\s+\[[ xX]\]\s+\S/m, // Task list
  /^\|.+\|\s*\n\|[\s:|-]+\|/m, // Markdown table
];

/**
 * Detects in real time whether the input is HTML, Markdown, or Plain Text.
 */
export function detectInputFormat(input: string): DetectedFormat {
  const trimmed = input.trim();
  if (!trimmed) {
    return "plain";
  }

  if (HTML_DOCTYPE_OR_COMMENT_RE.test(trimmed)) {
    return "html";
  }

  HTML_OPEN_OR_VOID_TAG_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = HTML_OPEN_OR_VOID_TAG_RE.exec(trimmed)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();

    // Ignore email-like autolinks or URLs inside angle brackets
    if (fullTag.includes("@") || /^<https?:/i.test(fullTag)) {
      continue;
    }

    // Known standard HTML tag, custom web-component tag (contains hyphen), or paired closing tag
    if (
      KNOWN_HTML_TAGS.has(tagName) ||
      tagName.includes("-") ||
      new RegExp(`</${tagName}\\s*>`, "i").test(trimmed)
    ) {
      return "html";
    }
  }

  const closeMatch = HTML_CLOSING_TAG_RE.exec(trimmed);
  if (closeMatch && KNOWN_HTML_TAGS.has(closeMatch[1].toLowerCase())) {
    return "html";
  }

  for (const pattern of MD_PATTERNS) {
    if (pattern.test(trimmed)) {
      return "markdown";
    }
  }

  return "plain";
}

export function getFormatBadgeLabel(
  format: DetectedFormat,
  lang: UiLanguage = "en",
): string {
  return getLocalizedFormatLabel(format, lang);
}

/**
 * Removes accidental outer code fences added by AI models when the source input
 * did not itself start with a fenced code block.
 */
export function sanitizeTranslationOutput(
  rawOutput: string,
  sourceInput: string,
  detectedFormat: DetectedFormat,
): string {
  let cleaned = rawOutput;

  const sourceStartsWithFence = /^\s*```/.test(sourceInput);
  if (!sourceStartsWithFence) {
    const outerFenceMatch = cleaned.match(
      /^\s*```(?:html|xml|markdown|md|text|txt)?\s*\r?\n([\s\S]*?)\r?\n```\s*$/i,
    );
    if (outerFenceMatch) {
      cleaned = outerFenceMatch[1];
    }
  }

  if (detectedFormat === "plain") {
    return cleaned.trim();
  }

  return cleaned.trim();
}
