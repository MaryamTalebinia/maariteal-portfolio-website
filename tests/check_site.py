"""Validate the static artifact, including production routes and relative assets."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET
import re

ROOT = Path(__file__).resolve().parents[1] / 'public'
ORIGIN = 'https://maariteal.com'
errors = []
pages = sorted(ROOT.rglob('*.html'))
canonicals = {}
indexable = set()

def check_path(path, source, value):
    path = path.resolve()
    if path.is_dir():
        path /= 'index.html'
    if not path.is_relative_to(ROOT) or not path.is_file():
        errors.append(f'{source}: missing or invalid target {value}')
    return path

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.canonical = None
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag == 'meta' and attrs.get('name', '').lower() == 'robots':
            self.noindex = 'noindex' in attrs.get('content', '').lower()
        for key in ('href', 'src', 'poster', 'srcset', 'data-thumb'):
            value = attrs.get(key)
            if not value:
                continue
            values = [part.strip().split()[0] for part in value.split(',')] if key == 'srcset' else [value]
            for entry in values:
                parsed = urlsplit(entry)
                if parsed.scheme or parsed.netloc or not parsed.path:
                    continue
                if parsed.path.startswith('/'):
                    errors.append(f'{self.path}: root-relative URL {entry}')
                else:
                    check_path(self.path.parent / unquote(parsed.path), self.path, entry)

for path in pages:
    parser = Page(path)
    parser.feed(path.read_text())
    if path.name == 'index.html':
        route = path.parent.relative_to(ROOT).as_posix()
        expected = ORIGIN + ('/' if route == '.' else f'/{route}/')
        if parser.canonical != expected:
            errors.append(f'{path}: expected canonical {expected}, got {parser.canonical}')
        canonicals[expected] = path
        if not parser.noindex:
            indexable.add(expected)

for path in ROOT.rglob('*.css'):
    for value in re.findall(r'url\([\'"]?([^\'")]+)', path.read_text()):
        if not urlsplit(value).scheme:
            check_path(path.parent / value, path, value)

ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9', 'i': 'http://www.google.com/schemas/sitemap-image/1.1'}
sitemap = ET.parse(ROOT / 'sitemap.xml')
indexed = {el.text for el in sitemap.findall('.//s:url/s:loc', ns)}
for url in sorted(indexable - indexed):
    errors.append(f'Indexable page missing from sitemap: {url}')
for url in sorted(indexed - indexable):
    errors.append(f'Sitemap includes non-indexable or missing page: {url}')
for url in indexed:
    if url not in canonicals:
        errors.append(f'Sitemap URL has no matching canonical page: {url}')
for el in sitemap.findall('.//i:loc', ns):
    url = urlsplit(el.text)
    if url.netloc == 'maariteal.com':
        check_path(ROOT / unquote(url.path.lstrip('/')), 'sitemap', el.text)
slugs = (Path(__file__).parent / 'production-slugs.txt').read_text().splitlines()
for slug in slugs:
    path = check_path(ROOT / slug.lstrip('/'), 'production', slug)
    canonical = ORIGIN + (slug.rstrip('/') + '/')
    if canonical not in indexed:
        errors.append(f'Production slug not indexed: {slug}')
if errors:
    raise SystemExit('\n'.join(errors))
print(f'OK: {len(pages)} HTML pages, {len(indexed)} sitemap URLs, all {len(slugs)} live production slugs, local assets and relative links.')
