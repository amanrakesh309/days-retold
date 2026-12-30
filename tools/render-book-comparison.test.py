import copy
from html import unescape
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent.parent
def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), Path(__file__).with_name(name + '.py'))
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module); return module
comparison = load('render-book-comparison'); single = load('render-book-evaluation')
MUSE = json.loads((ROOT / 'docs/progress/Muse-continuation/reviewed-book.json').read_text())
SARVAM = json.loads((ROOT / 'docs/progress/Sarvam-ten-day/reviewed-book.json').read_text())

class RenderTest(unittest.TestCase):
    def test_exact_scenes_and_rejection_are_preserved_without_external_media(self):
        page = comparison.render(MUSE,SARVAM); decoded = unescape(page)
        self.assertEqual(page.count('<article '),10); self.assertEqual(page.count('class="story"'),19)
        self.assertIn('Response rejected',page)
        for report in [MUSE,SARVAM]:
            for row in report['chapters']: self.assertIn(row['response']['scene'],decoded)
        self.assertNotIn('<script',page); self.assertNotIn('https://',page)

    def test_missing_scene_cannot_be_silently_filled_or_omitted(self):
        invalid = {**SARVAM,'rejectedEntries':[]}
        with self.assertRaises(ValueError):comparison.render(MUSE,invalid)

    def test_changed_inputs_and_nonfiction_are_rejected(self):
        invalid = copy.deepcopy(SARVAM);invalid['chapters'][0]['request']['excerpt']='A different fictional input.'
        with self.assertRaises(ValueError):comparison.render(MUSE,invalid)
        with self.assertRaises(ValueError):comparison.render(MUSE,{**SARVAM,'fictionalOnly':False})

    def test_live_reader_has_truthful_paid_counts_and_local_reader_keeps_zero(self):
        live = single.render(SARVAM); local = single.render(MUSE)
        self.assertIn('10 paid provider requests',live); self.assertIn('Live model reading experiment',live)
        self.assertIn('0 paid provider requests',local); self.assertIn('Local model reading experiment',local)

if __name__ == '__main__':unittest.main()
