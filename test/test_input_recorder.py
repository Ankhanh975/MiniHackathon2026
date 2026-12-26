import unittest

from src.input_recorder import is_scroll_message, next_click_count


class ClickCountTests(unittest.TestCase):
    def test_increments_clicks_within_system_double_click_interval(self):
        self.assertEqual(next_click_count(10.0, 2, 10.4, 0.5), 3)

    def test_resets_click_count_after_system_double_click_interval(self):
        self.assertEqual(next_click_count(10.0, 3, 10.6, 0.5), 1)

    def test_starts_a_new_click_sequence(self):
        self.assertEqual(next_click_count(None, 0, 10.0, 0.5), 1)


class ScrollMessageTests(unittest.TestCase):
    def test_recognizes_vertical_and_horizontal_scroll(self):
        import win32con

        self.assertTrue(is_scroll_message(win32con.WM_MOUSEWHEEL))
        self.assertTrue(is_scroll_message(0x020E))

    def test_ignores_non_scroll_mouse_messages(self):
        import win32con

        self.assertFalse(is_scroll_message(win32con.WM_LBUTTONDOWN))


if __name__ == "__main__":
    unittest.main()
