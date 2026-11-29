"""Copia los bloques de /bloques/ a todas las páginas que tengan sus marcas.
Uso: python3 scripts/bloques.py            (aplica)
     python3 scripts/bloques.py --revisar  (solo reporta, sale con 1 si hay cambios)"""
import pathlib, re, sys
raiz = pathlib.Path(__file__).resolve().parent.parent
bloques = {p.stem: p.read_text(encoding="utf-8").strip() for p in (raiz / "bloques").glob("*.html")}
cambiadas = []
for pagina in raiz.rglob("*.html"):
    if ".git" in pagina.parts or "bloques" in pagina.parts:
        continue
    s = pagina.read_text(encoding="utf-8"); nuevo = s
    for nombre, html in bloques.items():
        patron = re.compile(r"(<!-- bloque:%s -->).*?(<!-- /bloque:%s -->)" % (nombre, nombre), re.S)
        nuevo = patron.sub(lambda m: m.group(1) + "\n" + html + "\n" + m.group(2), nuevo)
    if nuevo != s:
        cambiadas.append(str(pagina.relative_to(raiz)))
        if "--revisar" not in sys.argv:
            pagina.write_text(nuevo, encoding="utf-8")
print("\n".join(cambiadas) or "Sin cambios")
sys.exit(1 if cambiadas and "--revisar" in sys.argv else 0)
