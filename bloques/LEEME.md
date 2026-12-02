# Bloques compartidos del blog

Cada archivo de esta carpeta es un elemento que se repite en todos los artículos.
Edita el bloque aquí y, al guardar en `main`, la acción **Publicar** lo copia a
todas las páginas que tengan la marca correspondiente y avisa a Bing (IndexNow).

| Archivo | Marca en las páginas |
|---|---|
| `transparencia.html` | `<!-- bloque:transparencia -->` … `<!-- /bloque:transparencia -->` |
| `quien-escribe.html` | `<!-- bloque:quien-escribe -->` … `<!-- /bloque:quien-escribe -->` (los enlaces relacionados de cada artículo quedan fuera) |
| `pie.html` | `<!-- bloque:pie -->` … `<!-- /bloque:pie -->` |
| `pie-v2.html` / `pie-v2-en.html` | Pie del diseño nuevo (artículos migrados a `css/lectura.css`), en español e inglés |
| `transparencia-en.html` | Nota de transparencia en inglés |
| `cta-articulo.html` / `cta-articulo-en.html` | Cierre (llamada a la acción) de los artículos con diseño nuevo |
| `quien-escribe-en.html` | Autora en inglés |

Artículos en inglés: `/en/blog/<slug-en>/`, con hreflang recíproco hacia su versión en `/blog/<slug>/`.
Para pasar un artículo al diseño nuevo: `python3 scripts/migrar_articulo.py blog/<slug>/index.html [URL en inglés]`.

El contenido se escribe dentro del HTML de cada página (no se carga con JavaScript)
para que ChatGPT, Claude, Perplexity y Google lo lean.

El estilo de todos los artículos vive en `/css/blog.css`.
