import ctypes
import json
import sys
import time
from ctypes import wintypes

import win32api
import win32con
import win32gui

POLL_INTERVAL = 0.008
HC_ACTION = 0
WH_MOUSE_LL = 14
WM_MOUSEHWHEEL = 0x020E
WM_MOUSEWHEEL = win32con.WM_MOUSEWHEEL
OTHER_BUTTONS_DOWN = {0x0204, 0x0207, 0x020B}  # Right, middle, side buttons
HOOKPROC = ctypes.WINFUNCTYPE(
    ctypes.c_ssize_t,
    ctypes.c_int,
    wintypes.WPARAM,
    wintypes.LPARAM,
)


class POINT(ctypes.Structure):
    _fields_ = [("x", wintypes.LONG), ("y", wintypes.LONG)]


class MSLLHOOKSTRUCT(ctypes.Structure):
    _fields_ = [
        ("pt", POINT),
        ("mouseData", wintypes.DWORD),
        ("flags", wintypes.DWORD),
        ("time", wintypes.DWORD),
        ("dwExtraInfo", ctypes.c_size_t),
    ]


class RECT(ctypes.Structure):
    _fields_ = [
        ("left", wintypes.LONG),
        ("top", wintypes.LONG),
        ("right", wintypes.LONG),
        ("bottom", wintypes.LONG),
    ]


class GUITHREADINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.DWORD),
        ("flags", wintypes.DWORD),
        ("hwndActive", wintypes.HWND),
        ("hwndFocus", wintypes.HWND),
        ("hwndCapture", wintypes.HWND),
        ("hwndMenuOwner", wintypes.HWND),
        ("hwndMoveSize", wintypes.HWND),
        ("hwndCaret", wintypes.HWND),
        ("rcCaret", RECT),
    ]


user32 = ctypes.WinDLL("user32", use_last_error=True)
kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
user32.SetWindowsHookExW.argtypes = [
    ctypes.c_int,
    HOOKPROC,
    wintypes.HINSTANCE,
    wintypes.DWORD,
]
user32.SetWindowsHookExW.restype = wintypes.HANDLE
user32.CallNextHookEx.argtypes = [
    wintypes.HANDLE,
    ctypes.c_int,
    wintypes.WPARAM,
    wintypes.LPARAM,
]
user32.CallNextHookEx.restype = ctypes.c_ssize_t
user32.UnhookWindowsHookEx.argtypes = [wintypes.HANDLE]
user32.UnhookWindowsHookEx.restype = wintypes.BOOL
user32.GetForegroundWindow.restype = wintypes.HWND
user32.GetWindowThreadProcessId.argtypes = [
    wintypes.HWND,
    ctypes.POINTER(wintypes.DWORD),
]
user32.GetWindowThreadProcessId.restype = wintypes.DWORD
user32.GetGUIThreadInfo.argtypes = [
    wintypes.DWORD,
    ctypes.POINTER(GUITHREADINFO),
]
user32.GetGUIThreadInfo.restype = wintypes.BOOL
user32.ClientToScreen.argtypes = [wintypes.HWND, ctypes.POINTER(POINT)]
user32.ClientToScreen.restype = wintypes.BOOL
kernel32.GetModuleHandleW.argtypes = [wintypes.LPCWSTR]
kernel32.GetModuleHandleW.restype = wintypes.HMODULE
MODIFIER_KEY_CODES = {
    win32con.VK_SHIFT,
    win32con.VK_LSHIFT,
    win32con.VK_RSHIFT,
    win32con.VK_CONTROL,
    win32con.VK_LCONTROL,
    win32con.VK_RCONTROL,
    win32con.VK_MENU,
    win32con.VK_LMENU,
    win32con.VK_RMENU,
    win32con.VK_LWIN,
    win32con.VK_RWIN,
}
SHORTCUT_MODIFIER_KEY_CODES = MODIFIER_KEY_CODES - {
    win32con.VK_SHIFT,
    win32con.VK_LSHIFT,
    win32con.VK_RSHIFT,
}
KEY_CODES = tuple(
    virtual_key
    for virtual_key in range(8, 0xFF)
    if virtual_key not in MODIFIER_KEY_CODES
)


def next_click_count(previous_time, previous_count, current_time, interval):
    if previous_time is not None and current_time - previous_time <= interval:
        return previous_count + 1
    return 1


def emit(event):
    sys.stdout.write(json.dumps(event, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def is_pressed(virtual_key):
    return bool(win32api.GetAsyncKeyState(virtual_key) & 0x8000)


def get_key_activity_type(virtual_key, pressed_keys):
    if virtual_key in MODIFIER_KEY_CODES:
        return None
    # AltGr reports Ctrl+Alt but types ordinary characters.
    if {win32con.VK_RMENU, win32con.VK_CONTROL} <= pressed_keys:
        return "key_press"
    if pressed_keys.intersection(SHORTCUT_MODIFIER_KEY_CODES):
        return "hotkey"
    return "key_press"


def is_scroll_message(message):
    return message in (win32con.WM_MOUSEWHEEL, WM_MOUSEHWHEEL)


def get_text_caret_position():
    foreground_window = user32.GetForegroundWindow()
    if not foreground_window:
        return None

    thread_id = user32.GetWindowThreadProcessId(foreground_window, None)
    if not thread_id:
        return None

    thread_info = GUITHREADINFO()
    thread_info.cbSize = ctypes.sizeof(thread_info)
    if (
        not user32.GetGUIThreadInfo(thread_id, ctypes.byref(thread_info))
        or not thread_info.hwndCaret
    ):
        return None

    point = POINT(thread_info.rcCaret.left, thread_info.rcCaret.top)
    if not user32.ClientToScreen(thread_info.hwndCaret, ctypes.byref(point)):
        return None
    return point.x, point.y


def get_keyboard_position():
    return get_text_caret_position() or win32api.GetCursorPos()


def record_inputs():
    previous_keys = set()
    mouse_was_down = False
    previous_click_time = None
    click_count = 0
    double_click_interval = win32gui.GetDoubleClickTime() / 1000

    def handle_mouse_message(code, message, data):
        if code >= HC_ACTION and message in OTHER_BUTTONS_DOWN:
            emit({"type": "other_click"})
        if code >= HC_ACTION and is_scroll_message(message):
            mouse_data = ctypes.cast(
                data,
                ctypes.POINTER(MSLLHOOKSTRUCT),
            ).contents.mouseData
            wheel_delta = ctypes.c_short((mouse_data >> 16) & 0xFFFF).value
            if message == WM_MOUSEHWHEEL:
                direction = "right" if wheel_delta > 0 else "left"
            else:
                direction = "up" if wheel_delta > 0 else "down"
            x, y = win32api.GetCursorPos()
            emit({"type": "scroll", "x": x, "y": y, "direction": direction})
        return user32.CallNextHookEx(mouse_hook, code, message, data)

    mouse_hook_proc = HOOKPROC(handle_mouse_message)
    mouse_hook = user32.SetWindowsHookExW(
        WH_MOUSE_LL,
        mouse_hook_proc,
        kernel32.GetModuleHandleW(None),
        0,
    )
    if not mouse_hook:
        raise ctypes.WinError(ctypes.get_last_error())

    try:
        while True:
            win32gui.PumpWaitingMessages()
            pressed_keys = {
                virtual_key for virtual_key in KEY_CODES if is_pressed(virtual_key)
            }
            pressed_modifier_keys = {
                virtual_key
                for virtual_key in MODIFIER_KEY_CODES
                if is_pressed(virtual_key)
            }
            pressed_keys.update(pressed_modifier_keys)
            current_keys = pressed_keys - MODIFIER_KEY_CODES
            for key_code in current_keys - previous_keys:
                # Ordinary typing scores through the words in word-score.
                if get_key_activity_type(key_code, pressed_keys) != "hotkey":
                    continue
                x, y = get_keyboard_position()
                emit({"type": "hotkey", "x": x, "y": y})
            previous_keys = current_keys

            mouse_is_down = is_pressed(win32con.VK_LBUTTON)
            if mouse_is_down and not mouse_was_down:
                now = time.monotonic()
                click_count = next_click_count(
                    previous_click_time,
                    click_count,
                    now,
                    double_click_interval,
                )
                previous_click_time = now

                x, y = win32api.GetCursorPos()
                emit({
                    "type": "click",
                    "button": win32con.VK_LBUTTON,
                    "clicks": click_count,
                    "x": x,
                    "y": y,
                })

            mouse_was_down = mouse_is_down
            time.sleep(POLL_INTERVAL)
    finally:
        if not user32.UnhookWindowsHookEx(mouse_hook):
            raise ctypes.WinError(ctypes.get_last_error())


if __name__ == "__main__":
    record_inputs()
