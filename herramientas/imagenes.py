"""Utilidades compartidas por los conversores de obras (planilla_a_obras.py y capsula_a_obras.py).

Las imágenes salen siempre en WebP, sin metadatos, en dos tamaños 3:4 (240 × 320 y 360 × 480) y
con un nombre de archivo sin datos personales.
"""
import re
from io import BytesIO
from pathlib import Path

TAMANOS = {'320': (240, 320), '480': (360, 480)}
FONDO = (238, 231, 216)  # --paper-2 del sitio


def curso_normal(valor):
    """«9.°», «9.º», «9 °» -> «9°». Los cursos con letra («9B») quedan igual."""
    limpio = re.sub(r'\s+', ' ', str(valor or '')).strip()
    return re.sub(r'^(\d{1,2})\s*\.?\s*[°º]$', r'\1°', limpio)


def _abrir(origen):
    from PIL import Image, ImageOps
    datos = origen if isinstance(origen, (bytes, bytearray)) else Path(origen).read_bytes()
    return ImageOps.exif_transpose(Image.open(BytesIO(datos))).convert('RGB')


def _sin_bandas(imagen):
    """Quita las bandas negras de un fotograma de video (480 × 360 con 16:9 dentro)."""
    from PIL import ImageOps
    gris = ImageOps.grayscale(imagen).point(lambda v: 255 if v > 18 else 0)
    caja = gris.getbbox()
    return imagen.crop(caja) if caja else imagen


def guardar(origen, carpeta, base, modo='retrato'):
    """Guarda <carpeta>/<base>-320.webp y -480.webp.

    modo «retrato»: recorte 3:4 que conserva el rostro (centrado a lo ancho, cargado hacia arriba).
    modo «encuadre»: la imagen completa dentro de 3:4 sobre el color del papel (portadas,
    tarjetas y fotogramas, que no deben recortarse).
    """
    from PIL import Image
    imagen = _abrir(origen)
    carpeta.mkdir(parents=True, exist_ok=True)
    if modo == 'retrato':
        ancho, alto = imagen.size
        if ancho / alto > 3 / 4:
            nuevo = round(alto * 3 / 4)
            imagen = imagen.crop(((ancho - nuevo) // 2, 0, (ancho - nuevo) // 2 + nuevo, alto))
        else:
            nuevo = round(ancho * 4 / 3)
            arriba = round((alto - nuevo) * 0.25)
            imagen = imagen.crop((0, arriba, ancho, arriba + nuevo))
        for sufijo, tamano in TAMANOS.items():
            imagen.resize(tamano, Image.LANCZOS).save(carpeta / f'{base}-{sufijo}.webp', 'WEBP', quality=82, method=6)
    else:
        imagen = _sin_bandas(imagen)
        for sufijo, (ancho, alto) in TAMANOS.items():
            lienzo = Image.new('RGB', (ancho, alto), FONDO)
            copia = imagen.copy()
            copia.thumbnail((ancho - 16, alto - 16), Image.LANCZOS)
            lienzo.paste(copia, ((ancho - copia.width) // 2, (alto - copia.height) // 2))
            lienzo.save(carpeta / f'{base}-{sufijo}.webp', 'WEBP', quality=84, method=6)
    return base


def limpiar(carpeta, conservar):
    """Borra de la carpeta las imágenes cuyo nombre base no está en «conservar»."""
    for archivo in carpeta.glob('*.webp'):
        if archivo.name.rsplit('-', 1)[0] not in conservar:
            archivo.unlink()
