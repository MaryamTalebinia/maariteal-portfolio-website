#!/usr/bin/env python3
"""Generate the static sitemap from public HTML pages and their content images."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import xml.etree.ElementTree as ET

PUBLIC = Path(__file__).resolve().parents[1] / "public"
ORIGIN = "https://maariteal.com/"
SITEMAP = "http://www.sitemaps.org/schemas/sitemap/0.9"
IMAGE = "http://www.google.com/schemas/sitemap-image/1.1"


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.noindex = False
        self.redirect = False
        self.in_main = False
        self.images = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("name", "").lower() == "robots":
            directives = attrs.get("content", "").lower().replace(",", " ").split()
            self.noindex |= "noindex" in directives or "none" in directives
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh":
            self.redirect = True
        if tag == "main":
            self.in_main = True
        if tag == "img" and self.in_main and attrs.get("src"):
            self.images.append(attrs["src"])
        # A paged reader can show a single image while linking to the full set.
        if tag == "a" and self.in_main and attrs.get("href") and (attrs.get("type") or "").startswith("image/"):
            self.images.append(attrs["href"])

    def handle_endtag(self, tag):
        if tag == "main":
            self.in_main = False


def generate():
    ET.register_namespace("", SITEMAP)
    ET.register_namespace("image", IMAGE)
    sitemap = ET.Element(f"{{{SITEMAP}}}urlset")
    entries = []
    for path in PUBLIC.rglob("index.html"):
        page = Page()
        page.feed(path.read_text(encoding="utf-8"))
        if page.noindex or page.redirect:
            continue
        route = path.parent.relative_to(PUBLIC).as_posix()
        url = ORIGIN if route == "." else urljoin(ORIGIN, route + "/")
        images = list(dict.fromkeys(urljoin(url, src) for src in page.images))
        entries.append((url, images))

    for url, images in sorted(entries):
        entry = ET.SubElement(sitemap, f"{{{SITEMAP}}}url")
        ET.SubElement(entry, f"{{{SITEMAP}}}loc").text = url
        for image in images:
            if urlsplit(image).scheme not in ("https", "http"):
                continue
            item = ET.SubElement(entry, f"{{{IMAGE}}}image")
            ET.SubElement(item, f"{{{IMAGE}}}loc").text = image

    ET.indent(sitemap, space="  ")
    target = PUBLIC / "sitemap.xml"
    target.write_bytes(ET.tostring(sitemap, encoding="UTF-8", xml_declaration=True) + b"\n")
    print(f"Generated {target.name}: {len(entries)} indexable pages.")


if __name__ == "__main__":
    generate()
