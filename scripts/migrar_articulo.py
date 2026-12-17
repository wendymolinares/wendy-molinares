#!/usr/bin/env python3
"""Pasa un artículo del diseño anterior (css/blog.css) a la plantilla de lectura (css/lectura.css)
con el diseño unificado: portada y resumen juntos, chips como menú y cuerpo en una columna.

Conserva el contenido, el JSON-LD y los bloques compartidos; cambia cabecera, navegación,
estructura y pie (bloque pie-v2). Uso:
  python3 scripts/migrar_articulo.py blog/<slug>/index.html [URL de la versión en inglés]
  python3 scripts/migrar_articulo.py --unificar <ruta>/index.html   (artículo ya en lectura.css)
"""
import json, re, sys

def main(path, en=None):
    s = open(path, encoding='utf-8').read()
    if 'css/lectura.css' in s:
        sys.exit('Ya está migrado: ' + path)
    find = lambda pat, src=s: re.search(pat, src, re.S).group(0)
    es = re.search(r'<link rel="canonical" href="([^"]+)"', s).group(1)
    d = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S).group(1))
    post = next(x for x in d.get('@graph', [d]) if x.get('@type') in ('BlogPosting', 'Article'))
    if en:
        post['workTranslation'] = {'@id': en + '#article'}
    post.setdefault('image', 'https://wendymolinares.com/img/wendy-molinares.webp')
    ld = json.dumps(d, ensure_ascii=False)
    main = s[s.index('<main'):s.index('</main>')]
    part = lambda pat: find(pat, main)
    crumbs, eyebrow, h1 = part(r'<nav class="crumbs".*?</nav>'), part(r'<p class="eyebrow">.*?</p>'), part(r'<h1>.*?</h1>')
    answer, byline = part(r'<p class="answer">.*?</p>'), part(r'<div class="byline">.*?</div>')
    if 'by-photo' not in byline:
        byline = byline.replace('<div class="byline">', '<div class="byline">\n      <img class=\"by-photo\" src=\"/img/wendy-molinares-avatar.webp\" width=\"40\" height=\"40\" alt=\"\" decoding=\"async\">', 1)
    tldr, toc = part(r'<section class="tldr".*?</section>'), part(r'<nav class="toc".*?</nav>')
    body = main[main.index(toc) + len(toc):main.index('<section class="close"')]
    body = re.sub(r'</div></div>\s*<div class="wrap"><div class="col">', '', body).strip()
    if body.endswith('</div></div>'):
        body = body[:-12]
    if '#lista' not in toc and 'id="lista"' in body:
        toc = toc.replace('<li><a href="#preguntas">', '<li><a href="#lista">Lista rápida</a></li>\n  <li><a href="#preguntas">')
    body = re.sub(r'(</ol>)(\s*<p>Para el panorama completo)', r'\1\n  <p class="check-out" data-tpl="{n} de {t} revisadas" aria-live="polite"></p>\2', body, count=1)
    close = '<!-- bloque:cta-articulo -->\n<!-- /bloque:cta-articulo -->'  # cierre compartido: bloques/cta-articulo.html
    title, desc = find(r'<title>.*?</title>'), find(r'<meta name="description"[^>]*>')
    ogt = re.search(r'<meta property="og:title" content="([^"]*)"', s)
    ogd = re.search(r'<meta property="og:description" content="([^"]*)"', s)
    sect = 'IA en tu negocio'
    if re.search(r'<h1>¿Es legal', h1): sect = '¿Es legal…?'
    guide = open('ia-etica-en-negocios/index.html', encoding='utf-8').read()
    nav = guide[guide.index('<body>') + 6:guide.index('<main id="main">')]
    nav = nav.replace('<a href="/en/ethical-ai-in-business/" hreflang="en" lang="en">EN</a>',
                      f'<a href="{en.replace("https://wendymolinares.com", "")}" hreflang="en" lang="en">EN</a>' if en else '<a href="/en/blog/" hreflang="en" lang="en">EN</a>')
    pie = open('bloques/pie-v2.html', encoding='utf-8').read().strip()
    alt = f'<link rel="alternate" hreflang="es" href="{es}">\n<link rel="alternate" hreflang="en" href="{en}">\n<link rel="alternate" hreflang="x-default" href="{es}">\n' if en else ''
    out = f'''<!doctype html>
<html lang="es" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta name="author" content="Wendy Molinares">
{title}
{desc}
<link rel="canonical" href="{es}">
{alt}<meta property="og:type" content="article">
<meta property="og:site_name" content="Wendy Molinares">
<meta property="og:title" content="{ogt.group(1) if ogt else post['headline']}">
<meta property="og:description" content="{ogd.group(1) if ogd else post.get('description', '')}">
<meta property="og:url" content="{es}">
<meta property="og:locale" content="es_MX">
{'<meta property="og:locale:alternate" content="en_US">' + chr(10) if en else ''}<meta property="article:published_time" content="{post['datePublished']}">
<meta property="article:section" content="{sect}">
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico">
<link rel="icon" type="image/png" sizes="192x192" href="/favicon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<meta name="theme-color" content="#1B171A">
<link rel="stylesheet" href="https://wendymolinares.com/fonts/fonts.css">
<link rel="stylesheet" href="/css/wm-base.css?v=3">
<link rel="stylesheet" href="/css/lectura.css?v=6">
<script>(()=>{{const r=document.documentElement;r.classList.replace('no-js','js');try{{for(const k of['dys','calm']){{const v=localStorage.getItem('wm-'+k);if(v==='1'||(v===null&&k==='calm'&&matchMedia('(prefers-reduced-motion: reduce)').matches))r.classList.add(k)}}}}catch(e){{}}}})()</script>
<script src="https://wendymolinares.com/wm-consent.js" defer></script>
<script src="/js/wm-base.js?v=1" defer></script>
<script src="/js/wm-lectura.js?v=3" defer></script>
<script type="application/ld+json">{ld}</script>
</head>
<body>
<div class="progress" aria-hidden="true"></div>
{nav}<main id="main" class="lectura">
<article>
<header class="art-head">
 <div class="wrap">
  {crumbs}
  {eyebrow}
  {h1}
  {answer}
  {byline}
 </div>
</header>
<div class="art">
 <div class="wrap grid">
  {toc}
  <div class="body">
{tldr}
{body}
  </div>
 </div>
</div>
</article>
{close}
</main>
<!-- bloque:pie-v2 -->
{pie}
<!-- /bloque:pie-v2 -->
</body>
</html>
'''
    t = re.sub(r'<[^>]+>', '', title)
    if len(t) > 70:
        print(f'AVISO: el <title> mide {len(t)} caracteres; Bing pide 70 o menos: {t}')
    open(path, 'w', encoding='utf-8').write(out)
    print('Migrado:', path)
    unificar(path)


def unificar(path):
    """Diseño unificado: resumen montado sobre la portada, chips debajo y una sola columna."""
    s = open(path, encoding='utf-8').read()
    if 'class="lectura uni"' in s:
        return
    s = s.replace('<main id="main" class="lectura">', '<main id="main" class="lectura uni">')
    s = re.sub(r'/css/lectura\.css\?v=\d+', '/css/lectura.css?v=6', s)
    s = re.sub(r'/js/wm-lectura\.js\?v=\d+', '/js/wm-lectura.js?v=3', s)
    s = re.sub(r'/css/wm-base\.css\?v=\d+', '/css/wm-base.css?v=3', s)
    toc = re.search(r'[ \t]*<nav class="toc".*?</nav>\n', s, re.S).group(0)
    tldr = re.search(r'<section class="tldr".*?</section>\n', s, re.S).group(0)
    s = s.replace(toc, '', 1).replace(tldr, '', 1)
    old = re.search(r' <div class="wrap grid">\n\s*<div class="body">\n', s).group(0)
    s = s.replace(old, ' <div class="col">\n' + tldr + toc.strip() + '\n  <div class="body">\n', 1)
    open(path, 'w', encoding='utf-8').write(s)
    print('Unificado:', path)

if __name__ == '__main__':
    if sys.argv[1] == '--unificar':
        unificar(sys.argv[2])
    else:
        main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
