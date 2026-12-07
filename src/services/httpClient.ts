import { invoke } from "@tauri-apps/api/core";
import { ApiRequestError } from "../utils/retry";

export interface HttpRequestParams {
  url: string;
  method: "GET" | "POST";
  headers: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface HttpResponseData {
  status: number;
  body: string;
}

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

export async function syncNativeTrayLabels(labels: {
  toggle: string;
  settings: string;
  quit: string;
  tooltip: string;
}): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    await invoke("update_tray_labels", { labels });
  } catch {
    // Ignore tray update errors in non-desktop environments
  }
}

export async function syncGlobalShortcuts(
  clipboardShortcut: string,
  quickOverlayShortcut: string,
): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("sync_global_shortcuts", {
    payload: { clipboardShortcut, quickOverlayShortcut },
  });
}

export async function getOverlayClipboardText(): Promise<string> {
  if (!isTauriRuntime()) {
    try {
      return await navigator.clipboard.readText();
    } catch {
      return "";
    }
  }
  return invoke<string>("get_overlay_clipboard_text");
}

export async function writeClipboardText(text: string): Promise<void> {
  if (!isTauriRuntime()) {
    await navigator.clipboard.writeText(text);
    return;
  }
  await invoke("write_clipboard_text", { text });
}

export async function closeQuickOverlay(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("close_quick_overlay");
}

export async function openMainSettingsFromOverlay(): Promise<void> {
  if (!isTauriRuntime()) return;
  await invoke("open_main_settings_from_overlay");
}

export async function performHttpRequest(
  params: HttpRequestParams,
): Promise<HttpResponseData> {
  if (params.signal?.aborted) {
    throw new DOMException("Operation cancelled.", "AbortError");
  }

  if (isTauriRuntime()) {
    try {
      const response = await invoke<HttpResponseData>("ai_http_request", {
        request: {
          url: params.url,
          method: params.method,
          headers: params.headers,
          body: params.body ?? null,
          timeoutMs: params.timeoutMs ?? 45_000,
        },
      });

      if (params.signal?.aborted) {
        throw new DOMException("Operation cancelled.", "AbortError");
      }

      return response;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      throw new ApiRequestError(msg, {
        retryable: /^NETWORK_/.test(msg),
      });
    }
  }

  // Fallback for standard browser / Vite dev mode
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(
    () => controller.abort(),
    params.timeoutMs ?? 45_000,
  );

  const onExternalAbort = () => controller.abort();
  params.signal?.addEventListener("abort", onExternalAbort, { once: true });

  try {
    const res = await fetch(params.url, {
      method: params.method,
      headers: params.headers,
      body: params.body,
      signal: controller.signal,
    });
    const body = await res.text();
    return { status: res.status, body };
  } catch (err) {
    if (params.signal?.aborted) {
      throw new DOMException("Operation cancelled.", "AbortError");
    }
    const msg =
      err instanceof Error
        ? `API connection error (${err.message}).`
        : "API connection error.";
    throw new ApiRequestError(msg, { retryable: true });
  } finally {
    globalThis.clearTimeout(timeoutId);
    params.signal?.removeEventListener("abort", onExternalAbort);
  }
}
