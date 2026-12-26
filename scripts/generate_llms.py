"""Rebuild public/llms.txt from sitemap page locations and local HTML metadata."""
from html.parser import HTMLParser
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
BASE = "https://maariteal.com/"
LANG = {
    "en": ("English", "Services and enquiries", "Selected work", "Client guides", "More projects", "Journal", "Profile and resources"),
    "fa": ("فارسی", "خدمات و سفارش پروژه", "نمونه‌کارهای منتخب", "راهنمای سفارش پروژه", "سایر پروژه‌ها", "مقالات", "درباره من و منابع"),
    "fr": ("Français", "Services et devis", "Projets sélectionnés", "Guides pour les clients", "Autres projets", "Journal", "Profil et ressources"),
    "de": ("Deutsch", "Leistungen und Anfragen", "Ausgewählte Projekte", "Ratgeber für Auftraggeber", "Weitere Projekte", "Journal", "Profil und Ressourcen"),
    "ar": ("العربية", "الخدمات وطلبات عروض الأسعار", "مشاريع مختارة", "أدلة للعملاء", "مشاريع أخرى", "المقالات", "نبذة عني وموارد"),
}
SERVICES = ["identities", "campaigns", "contact", "faq"]
WORK = [
    "ai-fashion-retail-visuals-campaigns-e-commerce",
    "ai-jewelry-visuals-ecommerce-product-campaign-imagery",
    "redcrow-studio", "redcrow-studio/brand-book", "paaye", "keshtyaar",
    "ruba-sushi", "peel-club", "coffee-gap", "alpha-barber-shop",
    "sera-hydrating-serum-ai-beauty-campaign-product-video",
    "prada-ai-couture-campaign-nature-light-emotion",
]
GUIDES = ["blog/" + slug for slug in (
    "brand-identity-design-cost-europe", "packaging-design-cost-europe",
    "restaurant-branding-package-opening-day", "ai-fashion-campaigns-vs-photography",
    "ai-fashion-campaigns-product-accuracy", "ai-jewelry-campaigns-product-accuracy",
    "ai-skincare-campaign-product-launch",
)]


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = self.description = self.lang = self.canonical = ""
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "").lower().split("-")[0]
        if tag == "title":
            self.in_title = True
        if tag == "meta" and a.get("name") == "description":
            self.description = a.get("content", "")
        if tag == "link" and "canonical" in a.get("rel", "").split():
            self.canonical = a.get("href")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def order(slug):
    for group, items in enumerate((SERVICES, WORK, GUIDES), 1):
        if slug in items:
            return group, items.index(slug)
    if slug in ("", "about", "chroma/privacy-policy"):
        return 6, slug
    return (5 if slug.split("/")[0] == "blog" else 4), slug


def render():
    pages = {code: [] for code in LANG}
    seen = set()
    tree = ET.parse(PUBLIC / "sitemap.xml")
    for loc in tree.findall("{*}url/{*}loc"):
        url = loc.text.strip()
        path = url.removeprefix(BASE).rstrip("/")
        if not url.startswith(BASE) or url in seen or ".." in path.split("/") or path.startswith("/"):
            raise ValueError(f"Unexpected sitemap location {url}")
        seen.add(url)
        head = Head()
        head.feed((PUBLIC / path / "index.html").read_text(encoding="utf-8"))
        code = head.lang
        if head.canonical != url or code not in LANG or not head.title.strip():
            raise ValueError(f"Check canonical, language and title for {url}")
        slug = path if code == "en" else path.removeprefix(code).lstrip("/")
        title = " ".join(head.title.split()).removesuffix(" | Maariteal")
        title = title.replace("[", r"\[").replace("]", r"\]")
        group, rank = order(slug)
        line = f"- [{title}]({url})"
        description = " ".join(head.description.split())
        if group <= 3 and description:
            line += ": " + description
        pages[code].append((group, rank, line))

    lines = [(ROOT / "scripts/llms_intro.md").read_text(encoding="utf-8").strip()]
    for code, labels in LANG.items():
        if not pages[code]:
            raise ValueError(f"Missing language {code}")
        lines.extend(["", f"## {labels[0]} ({code})"])
        last = None
        for group, _, line in sorted(pages[code]):
            if group != last:
                lines.extend(["", f"### {labels[group]}", ""])
                last = group
            lines.append(line)
    lines.extend(["", "## Machine-readable resources", "",
                  f"- [Sitemap]({BASE}sitemap.xml)", f"- [Crawler policy]({BASE}robots.txt)", ""])
    return "\n".join(lines)


if __name__ == "__main__":
    (PUBLIC / "llms.txt").write_text(render(), encoding="utf-8")
