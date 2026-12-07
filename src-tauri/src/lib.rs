use std::collections::HashMap;
use std::str::FromStr;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use serde::{Deserialize, Serialize};
use tauri::{
    Emitter, Manager, RunEvent, WindowEvent,
    image::Image,
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};

const DEFAULT_CLIPBOARD_SHORTCUT: &str = "Control+Shift+C";
const DEFAULT_QUICK_OVERLAY_SHORTCUT: &str = "Control+Alt+Shift+C";

struct TrayMenuHandles {
    toggle_item: MenuItem<tauri::Wry>,
    settings_item: MenuItem<tauri::Wry>,
    quit_item: MenuItem<tauri::Wry>,
}

struct RegisteredShortcuts {
    clipboard: Option<Shortcut>,
    quick_overlay: Option<Shortcut>,
}

struct AppState {
    http_client: reqwest::Client,
    is_quitting: AtomicBool,
    tray_menu: Mutex<Option<TrayMenuHandles>>,
    shortcuts: Mutex<RegisteredShortcuts>,
    overlay_clipboard_text: Mutex<String>,
    main_was_visible_before_overlay: AtomicBool,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiHttpRequest {
    pub url: String,
    pub method: String,
    pub headers: HashMap<String, String>,
    pub body: Option<String>,
    pub timeout_ms: Option<u64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AiHttpResponse {
    pub status: u16,
    pub body: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrayLabelsPayload {
    pub toggle: String,
    pub settings: String,
    pub quit: String,
    pub tooltip: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GlobalShortcutsPayload {
    pub clipboard_shortcut: String,
    pub quick_overlay_shortcut: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClipboardTranslatePayload {
    pub text: String,
}

#[tauri::command]
async fn ai_http_request(
    state: tauri::State<'_, AppState>,
    request: AiHttpRequest,
) -> Result<AiHttpResponse, String> {
    let method = reqwest::Method::from_bytes(request.method.as_bytes())
        .map_err(|e| format!("Invalid HTTP method: {e}"))?;

    let timeout = Duration::from_millis(request.timeout_ms.unwrap_or(45_000));
    let mut builder = state.http_client.request(method, &request.url).timeout(timeout);

    for (key, value) in request.headers {
        builder = builder.header(&key, &value);
    }

    if let Some(body) = request.body {
        builder = builder.body(body);
    }

    let response = builder.send().await.map_err(|err| {
        if err.is_timeout() {
            "NETWORK_TIMEOUT: Request timed out while waiting for the server.".to_string()
        } else if err.is_connect() {
            format!("NETWORK_CONNECT: Unable to connect to the server ({err}).")
        } else {
            format!("NETWORK_ERROR: Network error ({err}).")
        }
    })?;

    let status = response.status().as_u16();
    let body = response
        .text()
        .await
        .map_err(|e| format!("NETWORK_READ: Failed to read response body ({e})."))?;

    Ok(AiHttpResponse { status, body })
}

#[tauri::command]
fn update_tray_labels(
    app: tauri::AppHandle,
    state: tauri::State<'_, AppState>,
    labels: TrayLabelsPayload,
) -> Result<(), String> {
    if let Ok(guard) = state.tray_menu.lock() {
        if let Some(handles) = guard.as_ref() {
            let _ = handles.toggle_item.set_text(&labels.toggle);
            let _ = handles.settings_item.set_text(&labels.settings);
            let _ = handles.quit_item.set_text(&labels.quit);
        }
    }
    if let Some(tray) = app.tray_by_id("main-tray") {
        let _ = tray.set_tooltip(Some(&labels.tooltip));
    }
    Ok(())
}

#[tauri::command]
fn sync_global_shortcuts(
    app: tauri::AppHandle,
    state: tauri::State<'_, AppState>,
    payload: GlobalShortcutsPayload,
) -> Result<(), String> {
    let clip_raw = payload.clipboard_shortcut.trim();
    let over_raw = payload.quick_overlay_shortcut.trim();

    let clip_parsed = if clip_raw.is_empty() {
        None
    } else {
        Some(
            Shortcut::from_str(clip_raw)
                .map_err(|e| format!("Invalid shortcut '{clip_raw}': {e}"))?,
        )
    };

    let over_parsed = if over_raw.is_empty() {
        None
    } else {
        Some(
            Shortcut::from_str(over_raw)
                .map_err(|e| format!("Invalid shortcut '{over_raw}': {e}"))?,
        )
    };

    if let (Some(a), Some(b)) = (&clip_parsed, &over_parsed) {
        if a == b {
            return Err("Both shortcuts cannot use the same key combination.".to_string());
        }
    }

    let _ = app.global_shortcut().unregister_all();

    if let Some(sc) = clip_parsed {
        app.global_shortcut().register(sc).map_err(|e| {
            format!("Shortcut '{clip_raw}' is unavailable or already in use ({e}).")
        })?;
    }

    if let Some(sc) = over_parsed {
        if let Err(e) = app.global_shortcut().register(sc) {
            let _ = app.global_shortcut().unregister_all();
            if let Some(prev_clip) = clip_parsed {
                let _ = app.global_shortcut().register(prev_clip);
            }
            return Err(format!(
                "Shortcut '{over_raw}' is unavailable or already in use ({e})."
            ));
        }
    }

    if let Ok(mut guard) = state.shortcuts.lock() {
        guard.clipboard = clip_parsed;
        guard.quick_overlay = over_parsed;
    }

    Ok(())
}

#[tauri::command]
fn get_overlay_clipboard_text(state: tauri::State<'_, AppState>) -> String {
    state
        .overlay_clipboard_text
        .lock()
        .map(|g| g.clone())
        .unwrap_or_default()
}

#[tauri::command]
fn write_clipboard_text(app: tauri::AppHandle, text: String) -> Result<(), String> {
    app.clipboard()
        .write_text(text)
        .map_err(|e| format!("Unable to update clipboard: {e}"))
}

#[tauri::command]
fn close_quick_overlay(app: tauri::AppHandle, state: tauri::State<'_, AppState>) {
    if let Some(overlay) = app.get_webview_window("quick-overlay") {
        let _ = overlay.hide();
    }

    let main_was_visible = state.main_was_visible_before_overlay.load(Ordering::SeqCst);
    #[cfg(target_os = "macos")]
    if !main_was_visible {
        let main_now_visible = app
            .get_webview_window("main")
            .and_then(|w| w.is_visible().ok())
            .unwrap_or(false);
        if !main_now_visible {
            let _ = app.hide();
        }
    }
    #[cfg(not(target_os = "macos"))]
    let _ = main_was_visible;
}

#[tauri::command]
fn open_main_settings_from_overlay(app: tauri::AppHandle) {
    if let Some(overlay) = app.get_webview_window("quick-overlay") {
        let _ = overlay.hide();
    }
    show_and_focus_main(&app);
    let _ = app.emit("tray:open-settings", ());
}

fn trigger_clipboard_translation(app: &tauri::AppHandle) {
    if let Some(overlay) = app.get_webview_window("quick-overlay") {
        let _ = overlay.hide();
    }
    let text = app.clipboard().read_text().unwrap_or_default();
    show_and_focus_main(app);
    let _ = app.emit(
        "shortcut:translate-clipboard",
        ClipboardTranslatePayload { text },
    );
}

fn trigger_quick_overlay(app: &tauri::AppHandle) {
    let text = app.clipboard().read_text().unwrap_or_default();

    let main_visible = app
        .get_webview_window("main")
        .and_then(|w| w.is_visible().ok())
        .unwrap_or(false);

    if let Some(state) = app.try_state::<AppState>() {
        state
            .main_was_visible_before_overlay
            .store(main_visible, Ordering::SeqCst);
        if let Ok(mut guard) = state.overlay_clipboard_text.lock() {
            *guard = text.clone();
        }
    }

    if let Some(overlay) = app.get_webview_window("quick-overlay") {
        let _ = overlay.center();
        let _ = overlay.show();
        let _ = overlay.unminimize();
        let _ = overlay.set_focus();
        let _ = overlay.emit("overlay:open", ClipboardTranslatePayload { text });
    }
}

fn show_and_focus_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn toggle_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let is_visible = window.is_visible().unwrap_or(false);
        let is_minimized = window.is_minimized().unwrap_or(false);
        let is_focused = window.is_focused().unwrap_or(false);

        if is_visible && !is_minimized && is_focused {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.unminimize();
            let _ = window.set_focus();
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let http_client = reqwest::Client::builder()
        .pool_max_idle_per_host(10)
        .build()
        .expect("Failed to initialize HTTP client");

    let default_clip_sc = Shortcut::from_str(DEFAULT_CLIPBOARD_SHORTCUT).ok();
    let default_overlay_sc = Shortcut::from_str(DEFAULT_QUICK_OVERLAY_SHORTCUT).ok();

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, pressed_shortcut, event| {
                    if event.state != ShortcutState::Pressed {
                        return;
                    }
                    let mut is_clip = false;
                    let mut is_overlay = false;
                    if let Some(state) = app.try_state::<AppState>() {
                        if let Ok(guard) = state.shortcuts.lock() {
                            is_clip = guard.clipboard.as_ref() == Some(pressed_shortcut);
                            is_overlay = guard.quick_overlay.as_ref() == Some(pressed_shortcut);
                        }
                    }
                    if is_clip {
                        trigger_clipboard_translation(app);
                    } else if is_overlay {
                        trigger_quick_overlay(app);
                    }
                })
                .build(),
        )
        .manage(AppState {
            http_client,
            is_quitting: AtomicBool::new(false),
            tray_menu: Mutex::new(None),
            shortcuts: Mutex::new(RegisteredShortcuts {
                clipboard: default_clip_sc,
                quick_overlay: default_overlay_sc,
            }),
            overlay_clipboard_text: Mutex::new(String::new()),
            main_was_visible_before_overlay: AtomicBool::new(true),
        })
        .invoke_handler(tauri::generate_handler![
            ai_http_request,
            update_tray_labels,
            sync_global_shortcuts,
            get_overlay_clipboard_text,
            write_clipboard_text,
            close_quick_overlay,
            open_main_settings_from_overlay
        ])
        .setup(move |app| {
            if let Some(sc) = default_clip_sc {
                let _ = app.global_shortcut().register(sc);
            }
            if let Some(sc) = default_overlay_sc {
                let _ = app.global_shortcut().register(sc);
            }

            let toggle_item = MenuItem::with_id(
                app,
                "toggle",
                "Show / Hide TrAi",
                true,
                None::<&str>,
            )?;
            let settings_item = MenuItem::with_id(
                app,
                "settings",
                "Settings…",
                true,
                None::<&str>,
            )?;
            let sep1 = PredefinedMenuItem::separator(app)?;
            let sep2 = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(
                app,
                "quit",
                "Quit TrAi",
                true,
                None::<&str>,
            )?;

            let menu = Menu::with_items(
                app,
                &[&toggle_item, &sep1, &settings_item, &sep2, &quit_item],
            )?;

            if let Some(state) = app.try_state::<AppState>() {
                if let Ok(mut guard) = state.tray_menu.lock() {
                    *guard = Some(TrayMenuHandles {
                        toggle_item,
                        settings_item,
                        quit_item,
                    });
                }
            }

            let tray_builder = TrayIconBuilder::with_id("main-tray");
            #[cfg(target_os = "macos")]
            let tray_builder = tray_builder.icon_templated(Image::from_bytes(include_bytes!(
                "../icons/tray-icon.png"
            ))?);
            #[cfg(not(target_os = "macos"))]
            let tray_builder = tray_builder.icon(Image::from_bytes(include_bytes!(
                "../icons/32x32.png"
            ))?);

            tray_builder
                .tooltip("TrAi — Tray Bar AI Translator")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "toggle" => toggle_main_window(app),
                    "settings" => {
                        show_and_focus_main(app);
                        let _ = app.emit("tray:open-settings", ());
                    }
                    "quit" => {
                        if let Some(state) = app.try_state::<AppState>() {
                            state.is_quitting.store(true, Ordering::SeqCst);
                        }
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_main_window(tray.app_handle());
                    }
                })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let is_quitting = window
                    .app_handle()
                    .try_state::<AppState>()
                    .map(|s| s.is_quitting.load(Ordering::SeqCst))
                    .unwrap_or(false);

                if !is_quitting
                    && (window.label() == "main" || window.label() == "quick-overlay")
                {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        #[cfg(target_os = "macos")]
        if let RunEvent::Reopen {
            has_visible_windows,
            ..
        } = event
        {
            if !has_visible_windows {
                show_and_focus_main(app_handle);
            }
        }
        #[cfg(not(target_os = "macos"))]
        let _ = (app_handle, event);
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_cross_platform_shortcuts() {
        for s in [
            DEFAULT_CLIPBOARD_SHORTCUT,
            DEFAULT_QUICK_OVERLAY_SHORTCUT,
            "Super+Shift+C",
            "Super+Alt+Shift+C",
            "Control+Alt+T",
            "Control+Shift+1",
            "F8",
            "Control+Shift+Space",
            "Control+Shift+Period",
            "Control+Shift+ArrowUp",
        ] {
            assert!(
                Shortcut::from_str(s).is_ok(),
                "Expected shortcut '{s}' to parse cleanly"
            );
        }
    }
}
