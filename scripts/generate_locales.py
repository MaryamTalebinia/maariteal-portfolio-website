#!/usr/bin/env python3
"""Generate the initial localized commercial pages from the English layouts."""
import html
import json
import posixpath
import re
from pathlib import Path
from urllib.parse import urlsplit
from locale_data import CLIENT_FEEDBACK, LOCALES
from seo_locale_data import SEO

PUBLIC = Path(__file__).resolve().parents[1] / "public"
CORE = ("", "identities/", "campaigns/", "about/", "contact/")
ESC = html.escape

def alternate(route):
    return "".join(f'<link rel="alternate" hreflang="{lang}" href="https://maariteal.com/{prefix}{route}">\n' for lang,prefix in [("en",""),("fr","fr/"),("de","de/"),("ar","ar/"),("fa","fa/"),("x-default","")])

def move_url(value, original, localized, locale):
    parsed=urlsplit(value)
    if parsed.scheme or parsed.netloc or not parsed.path or parsed.path.startswith("#"):
        return value
    path = posixpath.normpath(posixpath.join(original, parsed.path))
    route = ("" if path == "." else path + "/") if parsed.path.endswith("/") or parsed.path=="." else path
    if route in CORE:
        route = locale + "/" + route
    new=posixpath.relpath(route or ".", localized)
    if route.endswith("/"): new+="/"
    return new + ("?"+parsed.query if parsed.query else "") + ("#"+parsed.fragment if parsed.fragment else "")

def translate(route, source, locale, d):
    local_seo=SEO[locale]
    d={**d, **{k:local_seo[k] for k in ("home_intro","identity_intro","campaign_intro")}}
    localized=locale+"/"+route
    src=re.sub(r'<link rel="alternate"[^>]+>\s*','',source)
    src=src.replace('<html lang="en">',f'<html lang="{locale}" dir="{"rtl" if locale in ("ar","fa") else "ltr"}">')
    src=re.sub(r'<header class="header">.*?</header>','<!-- shared:header -->',src,flags=re.S)
    src=re.sub(r'<footer class="footer">.*?</footer>','<!-- shared:footer -->',src,flags=re.S)
    src=re.sub(r'\b(href|src)="([^"]+)"',lambda m:f'{m[1]}="{move_url(m[2],route,localized,locale)}"',src)
    src=re.sub(r'\bsrcset="([^"]+)"',lambda m:'srcset="'+', '.join(move_url(part.strip().split()[0],route,localized,locale)+' '+part.strip().split()[1] for part in m[1].split(','))+'"',src)
    src=re.sub(r'(<a class="skip"[^>]*>).*?</a>',lambda m:m[1]+ESC(d["skip"])+'</a>',src)
    if route=="":
        title,desc=d["home_title"],d["home_intro"]
        src=re.sub(r'(<header class="home-intro"><h1>).*?(</h1><p>).*?(</p></header>)',lambda m:m[1]+ESC(title)+m[2]+ESC(desc)+m[3],src)
        src=src.replace('>Brand Identities</h2>','>'+ESC(d["identity_title"])+'</h2>').replace('>AI Campaigns &amp; Imagery</h2>','>'+ESC(d["campaign_title"])+'</h2>')
        src=src.replace('aria-label="Explore the work"',f'aria-label="{ESC(d["work"])}"').replace('>Pause rotation</button>','>'+ESC(d["pause"])+'</button>')
    elif route in ("identities/","campaigns/"):
        title,desc=(d["identity_title"],d["identity_intro"]) if route=="identities/" else (d["campaign_title"],d["campaign_intro"])
        src=src.replace('>Back to portfolio</a>','>'+ESC(d["back"])+'</a>')
        src=re.sub(r'(<h1 class="title">).*?(</h1><p class="sub">).*?(</p></div>)',lambda m:m[1]+ESC(title)+m[2]+ESC(desc)+m[3]+f'<p class="language-note">{ESC(d["project_note"])}</p>',src)
        src=src.replace('aria-label="Identity projects"',f'aria-label="{ESC(d["identity_projects"])}"').replace('aria-label="Projects"',f'aria-label="{ESC(d["campaigns"])}"')
        src=re.sub(r'(<a class="card" href="[^"]+")>',r'\1 hreflang="en">',src)
        src=src.replace('<h2>','<h2 lang="en">')
        src=src.replace('<h2 lang="en">Related work</h2>','<h2>'+ESC(local_seo["related"])+'</h2>')
        src=re.sub(r'(<p class="portfolio-contact"><a[^>]*>).*?(</a></p>)',lambda m:m[1]+ESC(local_seo["project_cta"])+m[2],src)
    elif route=="about/":
        title,desc=d["about_title"],d["about_desc"]
        for label,translation in zip(CLIENT_FEEDBACK["en"],CLIENT_FEEDBACK[locale]):
            src=src.replace(">"+ESC(label)+"<", ">"+ESC(translation)+"<")
        src=re.sub(r'(<div class="about-bio">\s*<h1[^>]*>.*?</h1>).*?(</div>)',lambda m:m[1]+"\n"+"\n".join("<p>"+(d[k].replace('href="identities/"','href="../identities/"') if k=="bio2" else ESC(d[k]))+"</p>" for k in ("bio1","bio2","bio3"))+m[2],src,flags=re.S)
        for old,new in zip(["Operation Lead &amp; Creative Director","Creative Director &amp; AI Lead","AI Artist, Senior Graphic Designer","Freelance Brand Designer","Creative Director, Xebra Design","Freelance graphic designer &amp; scientific illustrator"],d["roles"]): src=src.replace(old,ESC(new))
        src=src.replace('>Experience</h2>','>'+ESC(d["experience"])+'</h2>').replace('>Education</h2>','>'+ESC(d["education"])+'</h2>').replace('M.A. in Advertising',ESC(d["degrees"][0])).replace('B.A. in Graphic Design',ESC(d["degrees"][1]))
    else:
        title,desc=d["contact_title"],d["contact_desc"]
        for old,new in [(">Contact</h1>",">"+ESC(title)+"</h1>"),("Book a 15-minute call",ESC(d["book"])),("For project enquiries and collaborations, email me at",ESC(d["enquiry"])),("Copy email address",ESC(d["copy"])),("Have a question before getting in touch?",ESC(d["question"])),("Read the client FAQ",ESC(d["readfaq"]))]: src=src.replace(old,new)
        src=re.sub(r'<p class="brief-guidance">.*?</p>',lambda _:f'<p class="brief-guidance">{ESC(local_seo["brief"])}</p>',src)
        if locale in ("de","ar"):
            src=src.replace('<button class="copy-email"',f'<p>{ESC("Projektgespräche können auf Englisch stattfinden." if locale=="de" else "يمكن إجراء التواصل بشأن المشاريع باللغة الإنجليزية.")}</p><button class="copy-email"')
    # Search metadata is independent of the visible portfolio heading.
    meta_key={"":"home_meta","identities/":"identity_meta","campaigns/":"campaign_meta","about/":"about_meta"}.get(route)
    if meta_key:
        meta_title,desc=local_seo[meta_key]
        title=meta_title.removesuffix(" | Maariteal")
    # Use the translated cover description when available. Other images retain their English label.
    def localize_image(match):
        tag=match[0]
        cover=re.search(r'/media/cards/projects/([^"/]+)-[0-9]+\.webp"',tag)
        alt=local_seo["campaign_covers"].get(cover[1]) if cover else None
        identity=re.search(r'/media/cards/identities/([^"/]+)/',tag)
        if identity:
            alt=local_seo["identity_covers"].get(identity[1])
        if '/media/cards/peel-club/' in tag:
            alt=local_seo["identity_covers"]["peel-club"]
        if alt:
            return re.sub(r' alt="[^"]*"',lambda _:f' alt="{ESC(alt)}"',tag)
        return tag.replace("<img", '<img lang="en"', 1)
    src=re.sub(r'<img\s[^>]*>',localize_image,src)
    src=re.sub(r'<title>.*?</title>',f'<title>{ESC(title)} | Maariteal</title>',src)
    src=re.sub(r'(<meta name="description" content=")[^"]*(">)',lambda m:m[1]+ESC(desc)+m[2],src)
    src=re.sub(r'(<meta property="og:title" content=")[^"]*(">)',lambda m:m[1]+ESC(title+" | Maariteal")+m[2],src)
    src=re.sub(r'(<meta property="og:description" content=")[^"]*(">)',lambda m:m[1]+ESC(desc)+m[2],src)
    url="https://maariteal.com/"+localized
    src=re.sub(r'(<link rel="canonical" href=")[^"]*(">)',lambda m:m[1]+url+m[2],src)
    src=re.sub(r'(<meta property="og:url" content=")[^"]*(">)',lambda m:m[1]+url+m[2],src)
    src=re.sub(r'<script type="application/ld\+json">.*?</script>',lambda m:'<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"WebPage","url":url,"name":title,"description":desc,"inLanguage":locale},ensure_ascii=False)+"</script>",src,flags=re.S)
    src=src.replace('</head>',alternate(route)+'</head>')
    if locale=="fa":
        src=persian(src,route,title,desc,d)
    return src

def persian(src,route,title,desc,d):
    for key,value in [("twitter:title",title+" | Maariteal"),("twitter:description",desc),("twitter:image:alt",title),("og:image:alt",title)]:
        src=re.sub(r'((?:name|property)="'+key+r'" content=")[^"]*',lambda m:m[1]+ESC(value),src)
    src=src.replace("Maryam Talebi Nia</h1>","مریم طالبی‌نیا</h1>").replace("2026–present","۲۰۲۶ تا امروز")
    src=src.replace("Let’s work together.","بیایید با هم کار کنیم").replace("Tell me about your brand and what you’d like to create.<br>I typically respond within two business days.","از برندتان و پروژه‌ای که در ذهن دارید برایم بنویسید.<br>معمولاً تا دو روز کاری پاسخ می‌دهم.")
    src=src.replace("CHROMA · Game identity &amp; interface","کرومـا · هویت بصری و رابط کاربری بازی")
    src=src.replace("آشنا بماند.</p>",'آشنا بماند. <a href="../contact/">از پروژه‌تان برایم بنویسید.</a></p>')
    src=src.replace('California, US · Remote','کالیفرنیا، آمریکا · دورکاری').replace('Belgium, Europe','بلژیک، اروپا').replace('Royal Academy of Fine Arts, Belgium','آکادمی سلطنتی هنرهای زیبا، بلژیک').replace('Art University of Tehran, Iran','دانشگاه هنر تهران، ایران')
    src=re.sub(r'<dt>([0-9]{4})–([0-9]{4})</dt>',lambda m:'<dt>'+(' تا '.join(m.groups()) if m[1]!=m[2] else m[1]).translate(str.maketrans('0123456789','۰۱۲۳۴۵۶۷۸۹'))+'</dt>',src)
    src=src.replace('href="mailto:', 'dir="ltr" href="mailto:')
    return src

def main():
    for route in CORE:
        original=PUBLIC/route/"index.html"
        source=original.read_text(encoding="utf-8")
        source=re.sub(r'<link rel="alternate" hreflang="(?:en|fr|de|ar|fa|x-default)"[^>]+>\s*','',source)
        original.write_text(source.replace('</head>',alternate(route)+'</head>'),encoding="utf-8")
        for locale,d in LOCALES.items():
            path=PUBLIC/locale/route/"index.html"
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_text(translate(route,source,locale,d),encoding="utf-8")
    print("Localized 20 pages; run scripts/sync_layout.py next.")

if __name__=="__main__": main()
