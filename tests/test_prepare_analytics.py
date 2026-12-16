import importlib.util
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('prepare_analytics', ROOT / 'scripts/prepare_analytics.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
runtime = (ROOT / 'public/analytics.js').read_text()
translations = json.loads(re.search(r'const strings = (\{.*?\});', runtime, re.S)[1])


class ConsentMarkupTests(unittest.TestCase):
    def page(self, locale='en', prefix=''):
        return (f'<html lang="{locale}"><head><link rel="canonical" href="https://maariteal.com/">'
                f'<script src="{prefix}footer.js" defer></script></head>'
                '<body><main id="main"><h1>Portfolio</h1></main></body></html>')

    def test_static_controls_precede_content(self):
        result = module.prepare(self.page(), translations, 'abc')
        self.assertLess(result.index('id="analytics-choice"'), result.index('<main'))
        self.assertIn('aria-label="Analytics preferences" hidden', result)
        self.assertEqual(result.count('value="allow"'), 1)
        self.assertEqual(result.count('value="decline"'), 1)
        self.assertIn('<main id="main"><h1>Portfolio</h1></main>', result)
        self.assertIn('href="https://maariteal.com/"', result)

    def test_all_locales_and_relative_paths(self):
        for locale in translations:
            with self.subTest(locale=locale):
                result = module.prepare(self.page(locale, '../../'), translations, 'abc')
                self.assertIn(module.html.escape(translations[locale][0], quote=True), result)
                self.assertIn('src="../../analytics.js?v=abc"', result)
                self.assertNotIn('googletagmanager', result)

    def test_repeated_builds_do_not_duplicate_controls_or_script(self):
        once = module.prepare(self.page(), translations, 'abc')
        twice = module.prepare(once, translations, 'abc')
        self.assertEqual(once, twice)
        changed = module.prepare(twice, translations, 'def')
        self.assertEqual(changed.count('id="analytics-choice"'), 1)
        self.assertEqual(changed.count('src="analytics.js'), 1)
        self.assertIn('analytics.js?v=def', changed)

    def test_redirects_and_standalone_pages_are_untouched(self):
        for page in ['<meta http-equiv="refresh" content="0;url=/">', '<main>Standalone</main>']:
            self.assertEqual(module.prepare(page, translations, 'abc'), page)


if __name__ == '__main__':
    unittest.main()
