"""Reports the length of each word typed in any app on Windows.

The current word is kept in memory only until it is checked against a local
dictionary. The words of the current round are also kept in memory, to notice
repeated words. Each word's length, whether it was found or repeated, and period
presses (for the Plasma item) are reported to the app. The text itself is never
reported or saved.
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
VK_SHIFT, VK_CONTROL, VK_MENU, VK_RMENU = 0x10, 0x11, 0x12, 0xA5
VK_LWIN, VK_RWIN = 0x5B, 0x5C
VK_DECIMAL, VK_OEM_PERIOD = 0x6E, 0xBE
MODIFIER_KEYS = {VK_SHIFT, VK_CONTROL, VK_MENU, 0x14, VK_LWIN, VK_RWIN, *range(0xA0, 0xA6)}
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
NUMBER_PAD = "0123456789*+,-./"  # from key 0x60
WORD_BOUNDARY_PUNCTUATION = ".,!?;:\"'()[]{}"


def without_punctuation(word):
    return word.strip(WORD_BOUNDARY_PUNCTUATION).lower()


def is_english_word(word):
    return without_punctuation(word) in ENGLISH_WORDS


class WordTracker:
    """Keeps the current word in memory to check it when Space or a period ends it."""

    def __init__(self):
        self.length = 0
        self.word = ""
        self.round_words = set()
        self.held_keys = set()

    def start_round(self):
        self.round_words = set()

    def finish_word(self, length):
        """Returns the length, and whether the word is in the dictionary and
        was already typed in this round."""
        word, self.word, self.length = self.word, "", 0
        if not length:
            return None
        text = without_punctuation(word)
        repeated = text in self.round_words
        if text:
            self.round_words.add(text)
        return length, is_english_word(word), repeated

    def is_period(self, key, shortcut=False, shifted=False):
        """Call before press(), so that holding the key down counts once."""
        if shortcut or key in self.held_keys:
            return False
        return key == VK_DECIMAL or (key == VK_OEM_PERIOD and not shifted)

    def press(self, key, shortcut=False, shifted=False, sent_character="\0"):
        """Returns the result of finish_word() when this key ends a word.

        sent_character is what a VK_PACKET key stands for.
        """
        period = self.is_period(key, shortcut, shifted)
        repeated = key in self.held_keys
        self.held_keys.add(key)
        if key in MODIFIER_KEYS:
            return None
        if shortcut:
            self.length = 0
            self.word = ""
        elif period:
            # The period is the last character of the word. Without a word
            # before it, as in "...", it counts for nothing.
            return self.finish_word(self.length + 1 if self.length else 0)
        elif key in (VK_DECIMAL, VK_OEM_PERIOD) and repeated:
            pass
        elif key in CHARACTER_KEYS:
            # Holding a key down is one character, so it can't farm chips.
            if not repeated:
                self.length += 1
                if 0x41 <= key <= 0x5A:
                    self.word += chr(key).lower()
                elif key in PUNCTUATION_KEYS:
                    self.word += PUNCTUATION_KEYS[key][int(shifted)]
                elif key == VK_PACKET:
                    self.word += sent_character
                elif 0x60 <= key < 0x70:
                    self.word += NUMBER_PAD[key - 0x60]
                else:
                    self.word += chr(key)
        elif key == VK_BACK:
            self.length = max(0, self.length - 1)
            self.word = self.word[:-1]
        else:
            # Space finishes the word. Enter, Tab, arrows and the rest drop it,
            # which also keeps the length of a password off the screen.
            if key == VK_SPACE:
                return self.finish_word(self.length)
            self.length = 0
            self.word = ""
        return None

    def release(self, key):
        self.held_keys.discard(key)


def emit(event):
    sys.stdout.write(json.dumps(event, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def follow_overlay(tracker):
    # The overlay sends a line each time a round ends. It holds this pipe open,
    # so when it closes or crashes, stop listening.
    for _ in sys.stdin.buffer:
        tracker.start_round()
    os._exit(0)


def record_words(tracker):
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

        event = ctypes.cast(data, ctypes.POINTER(KeyboardEvent)).contents
        key = event.vkCode
        if message in (WM_KEYUP, WM_SYSKEYUP):
            tracker.release(key)
        elif message in (WM_KEYDOWN, WM_SYSKEYDOWN):
            # Anonymous tap, including modifiers and word boundaries. Skip auto-repeat.
            if key not in tracker.held_keys:
                emit({"type": "tap"})
            window = user32.GetForegroundWindow()
            if window != active_window:
                active_window = window
                tracker.length = 0
                tracker.word = ""
            shortcut = is_shortcut()
            shifted = is_down(VK_SHIFT) or is_down(0xA0) or is_down(0xA1)
            period = tracker.is_period(key, shortcut, shifted)
            word = tracker.press(
                key, shortcut, shifted, chr(event.scanCode & 0xFFFF)
            )
            if word:
                length, valid, repeated = word
                emit({
                    "type": "word",
                    "length": length,
                    "valid": valid,
                    "repeated": repeated,
                })
            # After the word, so that Plasma balances the whole sentence.
            if period:
                emit({"type": "period"})
            elif not word and key not in MODIFIER_KEYS:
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
    word_tracker = WordTracker()
    threading.Thread(target=follow_overlay, args=(word_tracker,), daemon=True).start()
    record_words(word_tracker)
