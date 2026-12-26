import json
import sys
import time

import win32api
import win32con
import win32gui

POLL_INTERVAL = 0.008
WM_MOUSEHWHEEL = 0x020E
IGNORED_KEY_CODES = {
    win32con.VK_SHIFT,
    win32con.VK_CONTROL,
    win32con.VK_MENU,
}
KEY_CODES = tuple(
    virtual_key
    for virtual_key in range(8, 0xFF)
    if virtual_key not in IGNORED_KEY_CODES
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


def is_scroll_message(message):
    return message in (win32con.WM_MOUSEWHEEL, WM_MOUSEHWHEEL)


def record_inputs():
    previous_keys = set()
    mouse_was_down = False
    previous_click_time = None
    click_count = 0
    double_click_interval = win32gui.GetDoubleClickTime() / 1000
    mouse_hook = None

    def handle_mouse_message(code, message, data):
        if code >= 0 and is_scroll_message(message):
            emit({"type": "scroll"})
        return win32gui.CallNextHookEx(mouse_hook, code, message, data)

    mouse_hook = win32gui.SetWindowsHookEx(
        win32con.WH_MOUSE_LL,
        handle_mouse_message,
        win32api.GetModuleHandle(None),
        0,
    )

    try:
        while True:
            win32gui.PumpWaitingMessages()
            current_keys = {
                virtual_key for virtual_key in KEY_CODES if is_pressed(virtual_key)
            }
            for _ in current_keys - previous_keys:
                emit({"type": "key_press"})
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

                if click_count >= 2:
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
        win32gui.UnhookWindowsHookEx(mouse_hook)


if __name__ == "__main__":
    record_inputs()
