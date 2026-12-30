import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('reading_page', Path(__file__).with_name('render-book-evaluation.py'))
module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)


class ReadingTest(unittest.TestCase):
    def report(self, rows):
        return {'fictionalOnly': True, 'model': 'sarvam-105b', 'status': 'quality-failed',
                'storyRequests': len(rows), 'chapters': [], 'rejectedEntries': rows}

    def test_rejection_is_visible_without_substituting_prose_and_all_text_is_escaped(self):
        html = module.render(self.report([{'number': 1, 'sourceDate': '2026-12-10',
            'excerpt': '<script>fictional</script>', 'failure': 'STORY_MEMORY_UNUSABLE'}]))
        self.assertIn('No prose has been substituted', html)
        self.assertIn('STORY_MEMORY_UNUSABLE', html)
        self.assertIn('&lt;script&gt;fictional&lt;/script&gt;', html)
        self.assertNotIn('<script>', html)
        self.assertIn('0 responses passing technical checks', html)

    def test_rejected_dates_keep_source_order_in_the_reading_page(self):
        rows = [{'number': number, 'sourceDate': '2026-12-10', 'excerpt': 'Fictional entry.',
                 'failure': 'REJECTED'} for number in [2, 1]]
        html = module.render(self.report(rows))
        self.assertLess(html.index('<article id="chapter-1"'), html.index('<article id="chapter-2"'))


if __name__ == '__main__': unittest.main()
