"""Reports the length of each word typed in any app on Windows.

Only the length of the current word is kept. Which keys were pressed is never
stored, sent or saved. Needs nothing beyond Python itself.
"""

import ctypes
import json
import os
import sys
import threading
from ctypes import wintypes

import cmudict

WH_KEYBOARD_LL = 13
WM_KEYDOWN, WM_KEYUP, WM_SYSKEYDOWN, WM_SYSKEYUP = 0x100, 0x101, 0x104, 0x105

VK_BACK, VK_SPACE, VK_PACKET = 0x08, 0x20, 0xE7
VK_CONTROL, VK_MENU, VK_RMENU, VK_LWIN, VK_RWIN = 0x11, 0x12, 0xA5, 0x5B, 0x5C
VK_SHIFT = 0x10
MODIFIER_KEYS = {0x10, VK_CONTROL, VK_MENU, 0x14, VK_LWIN, VK_RWIN, *range(0xA0, 0xA6)}
CHARACTER_KEYS = {
    *range(0x30, 0x3A),  # digits
    *range(0x41, 0x5B),  # letters
    *range(0x60, 0x70),  # number pad
    *range(0xBA, 0xC1),  # punctuation
    *range(0xDB, 0xE0),
    0xE2,
    VK_PACKET,  # characters sent by programs such as accent keyboards
}
PUNCTUATION_KEYS = {
    0xBA: (";", ":"),
    0xBB: ("=", "+"),
    0xBC: (",", "<"),
    0xBD: ("-", "_"),
    0xBE: (".", ">"),
    0xBF: ("/", "?"),
    0xC0: ("`", "~"),
    0xDB: ("[", "{"),
    0xDC: ("\\", "|"),
    0xDD: ("]", "}"),
    0xDE: ("'", '"'),
    0xE2: ("\\", "|"),
}
ENGLISH_WORDS = frozenset(word.lower() for word in cmudict.words())
WORD_BOUNDARY_PUNCTUATION = ".,!?;:\"'()[]{}"


def is_english_word(word):
    candidate = word.strip(WORD_BOUNDARY_PUNCTUATION).lower()
    return bool(candidate) and candidate in ENGLISH_WORDS


class WordTracker:
    """Keeps the current word in memory to check it when Space is pressed."""

    def __init__(self):
        self.length = 0
        self.word = ""
        self.held_keys = set()

    def press(self, key, shortcut=False, shifted=False):
        """Returns the finished word's length and dictionary validity."""
        repeated = key in self.held_keys
        self.held_keys.add(key)
        if key in MODIFIER_KEYS:
            return None
        if shortcut:
            self.length = 0
            self.word = ""
        elif key in CHARACTER_KEYS:
            # Holding a key down is one character, so it can't farm chips.
            if not repeated:
                self.length += 1
                if 0x41 <= key <= 0x5A:
                    self.word += chr(key).lower()
                elif key in PUNCTUATION_KEYS:
                    self.word += PUNCTUATION_KEYS[key][int(shifted)]
                elif key == VK_PACKET:
                    self.word += "\0"
                else:
                    self.word += chr(key)
        elif key == VK_BACK:
            self.length = max(0, self.length - 1)
            self.word = self.word[:-1]
        else:
            # Space finishes the word. Enter, Tab, arrows and the rest drop it,
            # which also keeps the length of a password off the screen.
            length, self.length = self.length, 0
            word, self.word = self.word, ""
            if key == VK_SPACE and length:
                return length, is_english_word(word)
        return None

    def release(self, key):
        self.held_keys.discard(key)


def emit(event):
    sys.stdout.write(json.dumps(event, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def exit_with_overlay():
    # The overlay holds this pipe open. When it closes or crashes, stop listening.
    sys.stdin.buffer.read()
    os._exit(0)


def record_words():
    class KeyboardEvent(ctypes.Structure):
        _fields_ = [
            ("vkCode", wintypes.DWORD),
            ("scanCode", wintypes.DWORD),
            ("flags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ctypes.c_size_t),
        ]

    user32 = ctypes.WinDLL("user32", use_last_error=True)
    kernel32 = ctypes.WinDLL("kernel32", use_last_error=True)
    hook_type = ctypes.WINFUNCTYPE(
        ctypes.c_ssize_t, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM
    )
    user32.SetWindowsHookExW.argtypes = [
        ctypes.c_int, hook_type, wintypes.HINSTANCE, wintypes.DWORD
    ]
    user32.SetWindowsHookExW.restype = wintypes.HANDLE
    user32.CallNextHookEx.argtypes = [
        wintypes.HANDLE, ctypes.c_int, wintypes.WPARAM, wintypes.LPARAM
    ]
    user32.CallNextHookEx.restype = ctypes.c_ssize_t
    user32.GetForegroundWindow.restype = wintypes.HWND
    user32.GetAsyncKeyState.restype = ctypes.c_short
    kernel32.GetModuleHandleW.argtypes = [wintypes.LPCWSTR]
    kernel32.GetModuleHandleW.restype = wintypes.HMODULE

    tracker = WordTracker()
    active_window = None

    def is_down(key):
        return user32.GetAsyncKeyState(key) < 0

    def is_shortcut():
        # AltGr reports Ctrl+Alt but types ordinary characters.
        if is_down(VK_RMENU) and is_down(VK_CONTROL):
            return False
        return any(map(is_down, (VK_CONTROL, VK_MENU, VK_LWIN, VK_RWIN)))

    def handle_key(code, message, data):
        nonlocal active_window
        result = user32.CallNextHookEx(None, code, message, data)
        # A nonzero result means another program, such as an accent keyboard,
        # swallowed this key and will send its own characters instead.
        if code < 0 or (result and message in (WM_KEYDOWN, WM_SYSKEYDOWN)):
            return result

        key = ctypes.cast(data, ctypes.POINTER(KeyboardEvent)).contents.vkCode
        if message in (WM_KEYUP, WM_SYSKEYUP):
            tracker.release(key)
        elif message in (WM_KEYDOWN, WM_SYSKEYDOWN):
            window = user32.GetForegroundWindow()
            if window != active_window:
                active_window = window
                tracker.length = 0
                tracker.word = ""
            shifted = is_down(VK_SHIFT) or is_down(0xA0) or is_down(0xA1)
            result = tracker.press(key, is_shortcut(), shifted)
            if result:
                length, valid = result
                emit({"type": "word", "length": length, "valid": valid})
            elif key not in MODIFIER_KEYS:
                emit({"type": "key"})
        return result

    hook_callback = hook_type(handle_key)
    if not user32.SetWindowsHookExW(
        WH_KEYBOARD_LL, hook_callback, kernel32.GetModuleHandleW(None), 0
    ):
        raise ctypes.WinError(ctypes.get_last_error())

    emit({"type": "ready"})
    message = wintypes.MSG()
    while user32.GetMessageW(ctypes.byref(message), None, 0, 0) > 0:
        pass


if __name__ == "__main__":
    threading.Thread(target=exit_with_overlay, daemon=True).start()
    record_words()
