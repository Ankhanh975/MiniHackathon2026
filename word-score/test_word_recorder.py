import unittest

from word_recorder import (
    VK_BACK,
    VK_OEM_PERIOD,
    VK_PACKET,
    VK_SPACE,
    WordTracker,
    describe_word,
)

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
        self.assertEqual(self.tap(VK_SPACE), (5, True, False))
        self.assertIsNone(self.tap(VK_SPACE))

    def test_unrecognized_word_is_reported_as_invalid(self):
        self.type("qzxv")
        self.assertEqual(self.tap(VK_SPACE), (4, False, False))

    def test_trailing_punctuation_does_not_invalidate_a_word(self):
        self.type("hello")
        self.tap(0xBC)
        self.assertEqual(self.tap(VK_SPACE), (6, True, False))

    def test_repeated_word_is_noticed_until_the_round_ends(self):
        self.type("hello")
        self.assertEqual(self.tap(VK_SPACE), (5, True, False))
        self.type("you")
        self.assertEqual(self.tap(VK_SPACE), (3, True, False))
        self.type("hello")
        self.assertEqual(self.tap(VK_OEM_PERIOD), (6, True, True))
        self.tracker.start_round()
        self.type("hello")
        self.assertEqual(self.tap(VK_SPACE), (5, True, False))

    def test_accented_words_are_compared_by_their_real_letters(self):
        for letter, repeated in (("\u00e0", False), ("\u00e1", False), ("\u00e0", True)):
            self.type("b")
            self.tracker.press(VK_PACKET, sent_character=letter)
            self.tracker.release(VK_PACKET)
            self.assertEqual(self.tap(VK_SPACE), (2, False, repeated))

    def test_backspace_removes_a_character(self):
        self.type("helloo")
        self.assertEqual(self.tap(VK_BACK, VK_SPACE), (5, True, False))

    def test_backspace_never_goes_below_zero(self):
        self.tap(VK_BACK, VK_BACK)
        self.type("hi")
        self.assertEqual(self.tap(VK_SPACE), (2, True, False))

    def test_shift_is_not_a_character(self):
        self.tap(VK_LSHIFT)
        self.type("hi")
        self.assertEqual(self.tap(VK_SPACE), (2, True, False))

    def test_holding_a_key_counts_once(self):
        for _ in range(20):
            self.tracker.press(ord("A"))
        self.assertEqual(self.tap(VK_SPACE), (1, True, False))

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

    def test_period_finishes_the_word_and_counts_as_a_character(self):
        self.type("hello")
        self.assertEqual(self.tap(VK_OEM_PERIOD), (6, True, False))
        self.assertIsNone(self.tap(VK_SPACE))

    def test_periods_without_a_word_or_held_down_count_for_nothing(self):
        self.type("so")
        self.assertEqual(self.tracker.press(VK_OEM_PERIOD), (3, True, False))
        self.assertIsNone(self.tracker.press(VK_OEM_PERIOD))
        self.tracker.release(VK_OEM_PERIOD)
        self.assertIsNone(self.tap(VK_OEM_PERIOD, VK_OEM_PERIOD, VK_SPACE))

    def test_other_keys_and_shortcuts_are_not_a_period(self):
        self.assertFalse(self.tracker.is_period(ord("A")))
        self.assertFalse(self.tracker.is_period(VK_OEM_PERIOD, shifted=True))
        self.assertFalse(self.tracker.is_period(VK_OEM_PERIOD, shortcut=True))

    def test_replacement_from_an_accent_keyboard_keeps_the_real_length(self):
        # One letter is erased and an accented one is sent in its place.
        self.type("viet")
        self.tap(VK_BACK, VK_BACK, VK_PACKET, VK_PACKET)
        self.assertEqual(self.tap(VK_SPACE), (4, False, False))


class DescribeWordTests(unittest.TestCase):
    def check(self, word, words_before=(), **expected):
        traits = describe_word(word, list(words_before))
        self.assertEqual({name: traits[name] for name in expected}, expected)

    def test_letters(self):
        self.check("bubble", doubleLetter=True, vowels=2, rareLetter=False)
        self.check("quiz", rareLetter=True, doubleLetter=False)
        self.check("noon", palindrome=True)
        self.check("hello", palindrome=False)
        self.check("a", palindrome=False)

    def test_syllables(self):
        for word, syllables in (("dog", 1), ("hello", 2), ("banana", 3)):
            self.check(word, syllables=syllables)

    def test_last_mark(self):
        for word, mark in (("hello", ""), ("hello,", ","), ("Hello!", "!"), ("hello?", "?"), ("hello.", "")):
            self.check(word, mark=mark)

    def test_compared_with_the_word_before(self):
        self.check("dog", ["big", "door"], alliterates=True, chains=False)
        self.check("rabbit", ["big", "door"], alliterates=False, chains=True)
        self.check("dog", alliterates=False, chains=False, rhymes=False)

    def test_rhymes_with_the_last_6_words(self):
        self.check("time", ["rhyme"], rhymes=True)
        self.check("time", ["rhyme"] + ["dog"] * 5, rhymes=True)
        self.check("time", ["rhyme"] + ["dog"] * 6, rhymes=False)
        self.check("time", ["time"], rhymes=False)
        self.check("time", ["qzxv"], rhymes=False)

    def test_facts_never_contain_the_word(self):
        self.assertNotIn("hello", str(describe_word("hello!", ["hello"])).lower())

    def test_tracker_keeps_facts_for_known_words_and_forgets_the_round(self):
        tracker = WordTracker()

        def type_word(text):
            for key in (*map(ord, text.upper()), VK_SPACE):
                tracker.press(key)
                tracker.release(key)

        type_word("rhyme")
        type_word("time")
        self.assertTrue(tracker.traits["rhymes"])
        type_word("qzxv")
        self.assertEqual(tracker.traits, {})
        tracker.start_round()
        self.assertEqual(tracker.round_words, [])
        type_word("time")
        self.assertFalse(tracker.traits["rhymes"])


if __name__ == "__main__":
    unittest.main()
