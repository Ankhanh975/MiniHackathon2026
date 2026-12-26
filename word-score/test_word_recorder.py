import unittest

from word_recorder import VK_BACK, VK_OEM_PERIOD, VK_PACKET, VK_SPACE, WordTracker

VK_RETURN, VK_LEFT, VK_LSHIFT = 0x0D, 0x25, 0xA0


class WordTrackerTests(unittest.TestCase):
    def setUp(self):
        self.tracker = WordTracker()

    def tap(self, *keys, shortcut=False):
        result = None
        for key in keys:
            result = self.tracker.press(key, shortcut)
            self.tracker.release(key)
        return result

    def type(self, text):
        return self.tap(*(ord(letter) for letter in text.upper()))

    def test_space_reports_the_word_length_once(self):
        self.assertIsNone(self.type("hello"))
        self.assertEqual(self.tap(VK_SPACE), 5)
        self.assertIsNone(self.tap(VK_SPACE))

    def test_backspace_removes_a_character(self):
        self.type("helloo")
        self.assertEqual(self.tap(VK_BACK, VK_SPACE), 5)

    def test_backspace_never_goes_below_zero(self):
        self.tap(VK_BACK, VK_BACK)
        self.type("hi")
        self.assertEqual(self.tap(VK_SPACE), 2)

    def test_shift_is_not_a_character(self):
        self.tap(VK_LSHIFT)
        self.type("hi")
        self.assertEqual(self.tap(VK_SPACE), 2)

    def test_holding_a_key_counts_once(self):
        for _ in range(20):
            self.tracker.press(ord("A"))
        self.assertEqual(self.tap(VK_SPACE), 1)

    def test_enter_arrows_and_shortcuts_drop_the_word(self):
        for key, shortcut in ((VK_RETURN, False), (VK_LEFT, False), (ord("A"), True)):
            with self.subTest(key=key):
                self.type("hello")
                self.assertIsNone(self.tap(key, shortcut=shortcut))
                self.assertIsNone(self.tap(VK_SPACE))

    def test_period_is_recognized_once_per_press(self):
        self.assertTrue(self.tracker.is_period(VK_OEM_PERIOD))
        self.tracker.press(VK_OEM_PERIOD)
        self.assertFalse(self.tracker.is_period(VK_OEM_PERIOD))
        self.tracker.release(VK_OEM_PERIOD)
        self.assertTrue(self.tracker.is_period(VK_OEM_PERIOD))

    def test_other_keys_and_shortcuts_are_not_a_period(self):
        self.assertFalse(self.tracker.is_period(ord("A")))
        self.assertFalse(self.tracker.is_period(VK_OEM_PERIOD, shift=True))
        self.assertFalse(self.tracker.is_period(VK_OEM_PERIOD, shortcut=True))

    def test_replacement_from_an_accent_keyboard_keeps_the_real_length(self):
        # One letter is erased and an accented one is sent in its place.
        self.type("viet")
        self.tap(VK_BACK, VK_BACK, VK_PACKET, VK_PACKET)
        self.assertEqual(self.tap(VK_SPACE), 4)


if __name__ == "__main__":
    unittest.main()
