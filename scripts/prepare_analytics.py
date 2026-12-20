#!/usr/bin/env python3
"""Render translated consent controls before first paint in the deployment artifact."""
import hashlib
import html
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
START = "<!-- analytics:choice -->"
END = "<!-- /analytics:choice -->"
BOOTSTRAP = """<script>(()=>{if(!['maariteal.com','www.maariteal.com'].includes(location.hostname))return;const panel=document.getElementById('analytics-choice');let choice;try{choice=localStorage.getItem('maariteal-analytics-choice')}catch{}panel.hidden=choice==='allow'||choice==='decline';})();</script>"""


def prepare(page, translations, version):
    footer = re.search(r'<script src="((?:\.\./)*)footer\.js" defer></script>', page)
    if not footer or not re.search(r'<main\b', page):
        return page
    # Keep rerunning the build step safe and deterministic.
    page = re.sub(re.escape(START) + r'.*?' + re.escape(END), '', page, flags=re.S)
    page = re.sub(r'<script src="(?:\.\./)*analytics\.js(?:\?[^"<>]*)?" defer></script>', '', page)
    locale = re.search(r'<html\b[^>]*\blang=["\']([^"\']+)["\']', page)
    labels = translations.get(locale.group(1) if locale else 'en', translations['en'])
    label, message, allow, decline = [html.escape(value, quote=True) for value in labels]
    panel = (START + f'<section id="analytics-choice" class="analytics-choice" aria-label="{label}" hidden>'
             f'<p>{message}</p><div><button type="button" value="allow">{allow}</button>'
             f'<button type="button" value="decline">{decline}</button></div></section>'
             + BOOTSTRAP + END)
    # The small synchronous script reveals the panel before main content parses.
    # With a saved decision, or with JavaScript disabled, it stays hidden.
    page = re.sub(r'<main\b', lambda match: panel + match.group(), page, count=1)
    return page.replace(footer.group(), footer.group() +
                        f'<script src="{footer.group(1)}analytics.js?v={version}" defer></script>', 1)


def main():
    script = (PUBLIC / 'analytics.js').read_text(encoding='utf-8')
    match = re.search(r'const strings = (\{.*?\});', script, flags=re.S)
    if not match:
        raise ValueError('Missing analytics translations')
    translations = json.loads(match.group(1))
    version = hashlib.sha256(script.encode('utf-8')).hexdigest()[:12]
    contact_version = hashlib.sha256((PUBLIC / 'contact.js').read_bytes()).hexdigest()[:12]
    count = 0
    for path in PUBLIC.rglob('index.html'):
        original = path.read_text(encoding='utf-8')
        updated = prepare(original, translations, version)
        if path.parent.name == 'contact':
            updated = re.sub(r'(src="(?:\.\./)*contact\.js)(?:\?[^"<>]*)?"',
                             rf'\1?v={contact_version}"', updated)
        if updated != original:
            path.write_text(updated, encoding='utf-8')
            count += 1
    print(f'Prepared analytics controls on {count} pages.')


if __name__ == '__main__':
    main()
