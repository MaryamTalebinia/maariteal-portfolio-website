#!/usr/bin/env python3
"""Sync portfolio ImageObject descriptions with the published gallery and book reader."""
import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urljoin

PUBLIC = Path(__file__).resolve().parents[1] / "public"
JSON_LD = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)


class Gallery(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.in_main = False
        self.photos = {}

    def handle_starttag(self, tag, attrs):
        if tag == 'main':
            self.in_main = True
        if not self.in_main:
            return
        attrs = dict(attrs)
        if tag == "img" and attrs.get("src"):
            src, description = attrs["src"], attrs.get("alt")
        elif tag == "a" and attrs.get("type", "").startswith("image/"):
            # The book reader loads one page at a time from the linked page list.
            src, description = attrs["href"], attrs.get("title")
        else:
            return
        if not description or not description.strip():
            raise ValueError(f"{self.base}: describe {src} before adding it to the gallery")
        url = urljoin(self.base, src)
        if self.photos.setdefault(url, description) != description:
            raise ValueError(f"Inconsistent image descriptions for {url}")

    def handle_endtag(self, tag):
        if tag == "main":
            self.in_main = False


def sync(document):
    def update(match):
        data = json.loads(match[1])
        nodes = data.get("@graph", [data])
        work = next((node for node in nodes if node.get("@type") in ("CreativeWork", "Book")), None)
        if not work or not work.get("image") or not work.get("url"):
            return match[0]
        author = work["creator"]["@id"]
        person = next((node for node in nodes if node.get("@id") == author), work["creator"])
        credit = person["name"]
        if person.get("alternateName"):
            credit += " / " + person["alternateName"]
        # Retain shared design credits, including Paaye's separate logo designer.
        credit = work.get("creditText") or credit
        gallery = Gallery(work["url"])
        gallery.feed(document)
        if work["image"] not in gallery.photos:
            raise ValueError(f'{work["url"]}: primary image missing from the gallery')
        existing = {item["contentUrl"]: item for item in work.get("associatedMedia", [])}
        images = []
        for url, description in gallery.photos.items():
            item = existing.get(url, {
                "@type": "ImageObject",
                "contentUrl": url,
                "description": description,
                "creator": {"@id": author},
                "creditText": credit,
            })
            item["description"] = description
            images.append(item)
        work["associatedMedia"] = images
        separators = (",", ":") if '"@context":"' in match[1] else (", ", ": ")
        value = json.dumps(data, ensure_ascii=False, separators=separators).replace("<", r"\u003c")
        return match[0].replace(match[1], value, 1)
    return JSON_LD.sub(update, document)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Report stale image data without writing")
    args = parser.parse_args()
    changed = []
    for path in sorted(PUBLIC.rglob("index.html")):
        old = path.read_text(encoding="utf-8")
        new = sync(old)
        if new != old:
            changed.append(path.relative_to(PUBLIC))
            if not args.check:
                path.write_text(new, encoding="utf-8")
    if args.check and changed:
        raise SystemExit("Stale image metadata in " + ", ".join(map(str, changed)))
    print(f"Project image metadata: {len(changed)} pages updated.")


if __name__ == "__main__":
    main()
