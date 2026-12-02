#!/usr/bin/env python3
"""Arma el índice del blog en /blog/ (es) y /en/blog/ (en) a partir de los artículos.

Cada artículo es su propia fuente: se leen título, descripción, fechas e imagen de su
HTML y su JSON-LD. El resultado se escribe como HTML estático (legible por buscadores
e IA) entre las marcas <!-- indice:articulos --> y <!-- /indice:articulos -->.

Convenciones:
- Miniatura (también imagen para compartir): portada.webp, .jpg o .png de 1200x630
  dentro de la carpeta del artículo. Si no existe, se usa og:image; si tampoco, una
  portada tipográfica con los colores de la marca.
- Serie: <meta property="article:section" content="…">. Si falta, los títulos que
  empiezan con "¿Es legal" / "Is it legal" van a esa serie.
- Se omiten artículos con noindex.
Uso: python3 scripts/indice_blog.py   (lo ejecuta el workflow Publicar)
"""
import html, json, os, re, sys
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://wendymolinares.com'
LANGS = {
    'es': {'dir': 'blog', 'url': '/blog/', 'read': 'Lectura', 'cta': 'Leer artículo', 'latest': 'Lo más reciente', 'all': 'Más artículos',
           'months': ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
           'legal': '¿Es legal…?', 'other': 'IA en tu negocio', 'empty': ''},
    'en': {'dir': 'en/blog', 'url': '/en/blog/', 'read': 'Reading time', 'cta': 'Read article', 'latest': 'Latest', 'all': 'More articles',
           'months': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
           'legal': 'Is it legal…?', 'other': 'AI in your business',
           'empty': '<p class="empty">English articles are on their way. Meanwhile, <a class="tlink" href="/blog/" hreflang="es">read the blog in Spanish</a> or the <a class="tlink" href="/en/ethical-ai-in-business/">quick guide to ethical AI in business</a>.</p>'},
}
MARK = re.compile(r'(<!-- indice:articulos -->)(.*?)(<!-- /indice:articulos -->)', re.S)
e = lambda s: html.escape(s or '', quote=True)


def meta(s, prop):
    m = re.search(r'<meta\s+(?:property|name)="%s"\s+content="([^"]*)"' % re.escape(prop), s)
    return html.unescape(m.group(1)) if m else None


def leer(path, slug, L):
    s = open(path, encoding='utf-8').read()
    if re.search(r'<meta name="robots" content="[^"]*noindex', s):
        return None
    post = {}
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            d = json.loads(m.group(1))
        except ValueError:
            continue
        for g in d.get('@graph', [d]):
            if g.get('@type') in ('BlogPosting', 'Article'):
                post = g
                break
    title = post.get('headline') or re.sub(r'\s*\|.*$', '', html.unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1)))
    desc = post.get('description') or meta(s, 'description') or ''
    pub = post.get('datePublished') or meta(s, 'article:published_time') or '2000-01-01'
    body = re.sub(r'<(script|style|svg|nav|footer)[^>]*>.*?</\1>', ' ', s[s.find('<main'):] if '<main' in s else s, flags=re.S)
    words = len(re.sub(r'<[^>]+>', ' ', body).split())
    img = next((f'{L["url"]}{slug}/portada.{x}' for x in ('webp', 'jpg', 'png')
                if os.path.isfile(os.path.join(os.path.dirname(path), 'portada.' + x))), None) or meta(s, 'og:image')
    serie = meta(s, 'article:section') or (L['legal'] if re.match(r'¿?(Es legal|Is it legal)', title) else L['other'])
    return {'slug': slug, 'title': title, 'desc': desc, 'date': pub[:10], 'min': max(1, round(words / 220)),
            'img': img, 'serie': serie, 'url': f'{L["url"]}{slug}/'}


def fecha(iso, L, lang):
    y, m, d = (int(x) for x in iso.split('-'))
    return f'{d} de {L["months"][m-1]} de {y}' if lang == 'es' else f'{L["months"][m-1]} {d}, {y}'


def cover(p, i, big=False):
    if p['img']:
        return f'<img src="{e(p["img"])}" width="1200" height="630" alt="" loading="{"eager" if big else "lazy"}" decoding="async">'
    return f'<span class="ph ph{4 if big else i % 5 + 1}" aria-hidden="true"><span class="ph-s">{e(p["serie"])}</span></span>'


def render(posts, L, lang):
    if not posts:
        return '\n' + L['empty'] + '\n'
    out = []
    f = posts[0]
    out.append(f'''<article class="billboard reveal">
 <a class="bb-media" href="{f["url"]}" tabindex="-1" aria-hidden="true">{cover(f, 0, True)}</a>
 <div class="bb-txt">
  <p class="label">{L["latest"]} · {e(f["serie"])}</p>
  <h2><a href="{f["url"]}">{e(f["title"])}</a></h2>
  <p class="lead">{e(f["desc"])}</p>
  <p class="pmeta"><time datetime="{f["date"]}">{fecha(f["date"], L, lang)}</time><span class="bar" aria-hidden="true"></span>{L["read"]}: {f["min"]} min</p>
  <a class="btn" href="{f["url"]}">{L["cta"]} <span aria-hidden="true">→</span></a>
 </div>
</article>''')
    if len(posts) > 1:
        cards = ''.join(f'''
  <li class="card"><a href="{p["url"]}"><span class="thumb">{cover(p, i)}</span><span class="cbody"><span class="label">{e(p["serie"])}</span><h3>{e(p["title"])}</h3><span class="cdesc">{e(p["desc"])}</span><span class="pmeta"><time datetime="{p["date"]}">{fecha(p["date"], L, lang)}</time><span class="bar" aria-hidden="true"></span>{p["min"]} min</span></span></a></li>'''
                        for i, p in enumerate(posts[1:], 1))
        out.append(f'<div class="cards-head"><h2>{L["all"]}</h2></div>\n<ul class="cards">{cards}\n</ul>')
    ld = {'@context': 'https://schema.org', '@type': 'Blog', '@id': SITE + L['url'] + '#blog', 'url': SITE + L['url'], 'inLanguage': lang,
          'author': {'@id': SITE + '/#wendy'}, 'publisher': {'@id': SITE + '/#wendy'},
          'blogPost': [{'@type': 'BlogPosting', 'headline': p['title'], 'url': SITE + p['url'], 'datePublished': p['date'], 'description': p['desc'],
                        **({'image': (SITE + p['img']) if p['img'].startswith('/') else p['img']} if p['img'] else {})} for p in posts]}
    out.append('<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>')
    return '\n' + '\n'.join(out) + '\n'


def main():
    changed = False
    for lang, L in LANGS.items():
        base = os.path.join(ROOT, L['dir'])
        idx = os.path.join(base, 'index.html')
        if not os.path.isfile(idx):
            continue
        posts = []
        for slug in sorted(os.listdir(base)):
            f = os.path.join(base, slug, 'index.html')
            if os.path.isfile(f):
                p = leer(f, slug, L)
                if p:
                    posts.append(p)
        posts.sort(key=lambda p: p['date'], reverse=True)
        s = open(idx, encoding='utf-8').read()
        if not MARK.search(s):
            sys.exit(f'Falta la marca <!-- indice:articulos --> en {idx}')
        new = MARK.sub(lambda m: m.group(1) + render(posts, L, lang) + m.group(3), s)
        # un índice vacío no se indexa hasta tener artículos
        robots = 'index,follow,max-image-preview:large' if posts else 'noindex,follow'
        new = re.sub(r'<meta name="robots" content="[^"]*">', f'<meta name="robots" content="{robots}">', new, count=1)
        if new != s:
            open(idx, 'w', encoding='utf-8').write(new)
            changed = True
        print(f'{L["url"]}: {len(posts)} artículos')
    return changed


if __name__ == '__main__':
    main()
