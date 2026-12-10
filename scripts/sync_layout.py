#!/usr/bin/env python3
"""Render shared navigation into static HTML, with no deployment build step."""
import argparse
import posixpath
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
TEMPLATES = ROOT / "templates"
ATTR = re.compile(r'\b(href|src)="([^"]+)"')
ANCHOR = re.compile(r'<a\b[^>]*>')
# Preserve the navigation's existing active state.
EXACT_ACTIVE = {"identities/", "about/", "blog/", "contact/", "faq/"}


def render(template: str, route: str) -> str:
    """Resolve template paths from the site root to this page's directory."""
    def active(match: re.Match) -> str:
        tag = match.group()
        href = re.search(r'\bhref="([^"]+)"', tag)
        if href is None:
            return tag
        target = href.group(1)
        if route == target and target in EXACT_ACTIVE:
            return tag[:-1] + ' aria-current="page">'
        if target == "blog/" and route.startswith("blog/") and route != target:
            return tag[:-1] + ' aria-current="location">'
        return tag

    def relative(match: re.Match) -> str:
        attr, url = match.groups()
        parsed = urlsplit(url)
        if parsed.scheme or parsed.netloc or not parsed.path or parsed.path.startswith("#"):
            return match.group()
        target = posixpath.relpath(parsed.path, route or ".")
        if parsed.path.endswith("/"):
            target += "/"
        suffix = ("?" + parsed.query if parsed.query else "") + ("#" + parsed.fragment if parsed.fragment else "")
        return f'{attr}="{target}{suffix}"'

    markup = "".join(line.strip() for line in template.splitlines())
    return ATTR.sub(relative, ANCHOR.sub(active, markup))


def sync(check: bool) -> int:
    templates = {tag: (TEMPLATES / f"{tag}.html").read_text(encoding="utf-8") for tag in ("header", "footer")}
    pending = []
    pages = sorted(PUBLIC.rglob("index.html"))
    for path in pages:
        original = path.read_text(encoding="utf-8")
        page = original
        parent = path.parent.relative_to(PUBLIC).as_posix()
        route = "" if parent == "." else parent + "/"
        for tag, template in templates.items():
            pattern = rf'<!-- shared:{tag} -->|<{tag} class="{tag}">.*?</{tag}>'
            page, count = re.subn(pattern, lambda _: render(template, route), page, flags=re.DOTALL)
            if count != 1:
                raise ValueError(f"{path.relative_to(ROOT)}: expected one shared {tag}, found {count}")
        if page != original:
            pending.append((path, page))
    if check and pending:
        for path, _ in pending:
            print(f"Out of sync: {path.relative_to(ROOT)}")
        print("Run python3 scripts/sync_layout.py and commit the updated pages.")
        return 1
    for path, page in pending:
        path.write_text(page, encoding="utf-8")
    print(f"Shared layout: {len(pages)} pages, {len(pending)} updated.")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if generated HTML differs from the templates.")
    raise SystemExit(sync(parser.parse_args().check))
