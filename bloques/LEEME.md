# Bloques compartidos del blog

Cada archivo de esta carpeta es un elemento que se repite en todos los artículos.
Edita el bloque aquí y, al guardar en `main`, la acción **Publicar** lo copia a
todas las páginas que tengan la marca correspondiente y avisa a Bing (IndexNow).

| Archivo | Marca en las páginas |
|---|---|
| `transparencia.html` | `<!-- bloque:transparencia -->` … `<!-- /bloque:transparencia -->` |
| `quien-escribe.html` | `<!-- bloque:quien-escribe -->` … `<!-- /bloque:quien-escribe -->` (los enlaces relacionados de cada artículo quedan fuera) |
| `pie.html` | `<!-- bloque:pie -->` … `<!-- /bloque:pie -->` |

El contenido se escribe dentro del HTML de cada página (no se carga con JavaScript)
para que ChatGPT, Claude, Perplexity y Google lo lean.

El estilo de todos los artículos vive en `/css/blog.css`.
