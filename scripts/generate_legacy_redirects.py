"""Generate GitHub Pages redirects for the original numbered portfolio projects."""
from pathlib import Path

PUBLIC = Path(__file__).resolve().parents[1] / "public"
# Original project IDs from the pre-migration image coverage inventory.
PROJECTS = {
    1: "prada-ai-couture-campaign-nature-light-emotion",
    2: "dreamy-creature-collection-ai-generated-3d-illustrations-of-soft-fantasy-characters",
    3: "porcelain-dreams-ai-still-life-series",
    4: "tom-ford-perfume-campaignai-photoreal-product-visualization",
    7: "the-art-of-taste-ai-food-motion-series",
    8: "surreal-stories-in-creative-branding",
    9: "sunset-hues-portrait",
    10: "nature-s-canvas-coder-s-dream",
    11: "dreamscape-dimensions",
    12: "ai-s-summer-dream-a-child-s-smile",
    13: "the-day-the-cat-got-big",
    14: "cerave-therapeutic-hand-cream-visual-appeal",
    15: "wild-wonders-a-spectrum-of-life",
    16: "sweet-girl-ginger-cat-animation-short",
}


REDIRECT = '''<script>
(() => {
  const target = new URL(document.querySelector('link[rel="canonical"]').href);
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (/^utm_(source|medium|campaign|content|term|id|source_platform|creative_format|marketing_tactic)$/.test(key) && value)
      target.searchParams.set(key, value);
  }
  target.hash = location.hash;
  location.replace(target.href);
})();
</script>'''

def generate():
    for project_id, slug in PROJECTS.items():
        dest = f"https://maariteal.com/{slug}/"
        if not (PUBLIC / slug / "index.html").is_file():
            raise FileNotFoundError(f"Missing destination for /posts/{project_id}: {slug}")
        directory = PUBLIC / "posts" / str(project_id)
        directory.mkdir(parents=True, exist_ok=True)
        (directory / "index.html").write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Project moved | Maariteal</title>
<link rel="canonical" href="{dest}">
{REDIRECT}
<noscript><meta http-equiv="refresh" content="0;url={dest}"></noscript>
</head><body><p>This portfolio project has moved. <a href="{dest}">View the project</a>.</p></body></html>
""", encoding="utf-8")


if __name__ == "__main__":
    generate()
