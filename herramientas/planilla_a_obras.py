"""Convierte la planilla de autorizaciones de la Sala 01 en src/data/obras-sala01.json y, si se
indica el catálogo, extrae los retratos autorizados a public/retratos/.

Uso (desde la carpeta del museo):
    python herramientas/planilla_a_obras.py "ruta/Planilla-autorizaciones-Sala01.xlsx" --catalogo "ruta/Catalogo.docx" --imagenes "ruta/Imagenes de apoyo"

La planilla y el catálogo tienen datos de menores y NO se guardan en este repositorio. El script
copia solo las filas con «Sí» en «autorización para PUBLICAR»: número, título, curso, categoría,
reseña y enlace. Agrega el nombre únicamente con «Sí» en «MOSTRAR EL NOMBRE» y el retrato
únicamente con «Sí» en «PUBLICAR EL RETRATO». Los retratos se recortan a 3:4, se guardan en WebP
sin metadatos y con un nombre de archivo sin datos personales (obra-05-320.webp). Los retratos
que ya no estén autorizados se borran de public/retratos/. Las fichas sin retrato en el catálogo
pueden tomar una imagen representativa de la obra de la carpeta --imagenes (archivos que empiezan
por «S01-NN»); esa imagen se muestra completa, sin recorte. Requiere openpyxl y Pillow.
"""
import argparse
import json
import re
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

from openpyxl import load_workbook

from imagenes import curso_normal, guardar, limpiar

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / 'src' / 'data' / 'obras-sala01.json'
RETRATOS = RAIZ / 'public' / 'retratos'

COLUMNAS = {  # encabezado (inicio del texto) -> clave
    'N°': 'numero',
    'Título de la obra': 'titulo',
    'Estudiante': 'estudiante',
    'Curso': 'curso',
    'Categoría en la sala': 'categoria',
    'Reseña': 'resena',
    'Enlace de la obra': 'enlace',
    '¿Hay autorización para PUBLICAR la obra': 'publicar',
    '¿Hay autorización para MOSTRAR EL NOMBRE': 'mostrar_nombre',
    'Nombre como debe aparecer': 'nombre',
}
OPCIONALES = {'¿Hay autorización para PUBLICAR EL RETRATO': 'publicar_retrato'}
SIN_DATO = {'', 'no consta', 'none', '-'}


def si(valor):
    return str(valor or '').strip().lower() in ('sí', 'si')


def texto(valor):
    limpio = re.sub(r'\s+', ' ', str(valor or '')).strip()
    return '' if limpio.lower() in SIN_DATO else limpio


def retratos_del_catalogo(ruta):
    """Devuelve {número de ficha: (línea de autor, bytes de la imagen)} en el orden del catálogo."""
    W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
    A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
    R = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
    with zipfile.ZipFile(ruta) as docx:
        rels = ET.fromstring(docx.read('word/_rels/document.xml.rels'))
        destino = {r.get('Id'): r.get('Target') for r in rels}
        cuerpo = ET.fromstring(docx.read('word/document.xml')).find(W + 'body')
        fichas, actual, en_autor = [], None, False
        for p in cuerpo.iter(W + 'p'):
            linea = ''.join(t.text or '' for t in p.iter(W + 't')).strip()
            if linea.startswith('1. TÍTULO DE LA OBRA'):
                actual = {'autor': '', 'imagen': None}
                fichas.append(actual)
                en_autor = False
                continue
            if actual is None:
                continue
            if linea.startswith('2. AUTOR Y CURSO'):
                en_autor = True
                continue
            if re.match(r'^[345]\. ', linea):
                en_autor = False
            if en_autor and linea and not actual['autor']:
                actual['autor'] = linea
            for blip in p.iter(A + 'blip'):
                rid = blip.get(R + 'embed')
                if rid and actual['imagen'] is None:
                    actual['imagen'] = docx.read('word/' + destino[rid])
    return {i: (f['autor'], f['imagen']) for i, f in enumerate(fichas, 1) if f['imagen']}


def main():
    argumentos = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    argumentos.add_argument('planilla')
    argumentos.add_argument('--catalogo', help='catálogo .docx del que se extraen los retratos autorizados')
    argumentos.add_argument('--imagenes', help='carpeta con imágenes representativas «S01-NN…» para fichas sin retrato')
    opciones = argumentos.parse_args()

    hoja = load_workbook(opciones.planilla, data_only=True)['Obras']
    encabezados = [str(c.value or '') for c in hoja[1]]
    indice = {}
    for clave_texto, clave in {**COLUMNAS, **OPCIONALES}.items():
        posicion = next((i for i, e in enumerate(encabezados) if e.startswith(clave_texto)), None)
        if posicion is None and clave_texto in COLUMNAS:
            sys.exit(f'No encuentro la columna «{clave_texto}» en la pestaña Obras')
        if posicion is not None:
            indice[clave] = posicion

    catalogo = retratos_del_catalogo(opciones.catalogo) if opciones.catalogo else {}
    apoyo = {}
    if opciones.imagenes:
        for archivo in sorted(Path(opciones.imagenes).iterdir()):
            hallado = re.match(r'S01-(\d{2})', archivo.name)
            if hallado and archivo.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'):
                apoyo.setdefault(int(hallado.group(1)), archivo)
    previas = {o['numero']: o for o in json.loads(DESTINO.read_text(encoding='utf-8'))} if DESTINO.exists() else {}
    RETRATOS.mkdir(parents=True, exist_ok=True)
    obras, omitidas, conservados = [], 0, set()
    for fila in hoja.iter_rows(min_row=2, values_only=True):
        valor = lambda clave: str(fila[indice[clave]] or '').strip() if clave in indice else ''
        if not valor('titulo') or not valor('numero').isdigit():
            continue
        numero = int(valor('numero'))
        if not si(valor('publicar')):
            omitidas += 1
            continue
        obra = {
            'numero': numero,
            'titulo': texto(valor('titulo')) or 'Sin título',
            'categoria': valor('categoria'),
            'autorizada': True,
        }
        if texto(valor('curso')):
            obra['curso'] = curso_normal(texto(valor('curso')))
        if texto(valor('resena')):
            obra['resena'] = texto(valor('resena'))
        if valor('enlace').startswith('https://'):
            obra['enlace'] = valor('enlace')
        if si(valor('mostrar_nombre')) and texto(valor('nombre')):
            obra['nombreAutorizado'] = True
            obra['nombre'] = texto(valor('nombre'))
        if si(valor('publicar_retrato')):
            ruta, tipo = None, None
            if numero in catalogo:
                autor, datos = catalogo[numero]
                # Comprobación cruzada: la ficha del catálogo debe ser del mismo estudiante.
                primer_nombre = texto(valor("estudiante")).split(' ')[0].lower()
                if primer_nombre and primer_nombre not in autor.lower():
                    sys.exit(f'La ficha {numero} del catálogo no coincide con la planilla; no se extrajo el retrato.')
                ruta = 'retratos/' + guardar(datos, RETRATOS, f'obra-{numero:02d}')
            elif numero in apoyo:
                ruta, tipo = 'retratos/' + guardar(apoyo[numero], RETRATOS, f'obra-{numero:02d}', 'encuadre'), 'obra'
            elif (RETRATOS / f'obra-{numero:02d}-480.webp').exists():
                ruta, tipo = f'retratos/obra-{numero:02d}', previas.get(numero, {}).get('tipoImagen')
            if ruta:
                obra['retratoAutorizado'] = True
                obra['retrato'] = ruta
                if tipo:
                    obra['tipoImagen'] = tipo
                conservados.add(Path(ruta).name)
        obras.append(obra)

    # Se borran los retratos que ya no tienen autorización.
    limpiar(RETRATOS, conservados)

    DESTINO.write_text(json.dumps(obras, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    con_nombre = sum(1 for o in obras if 'nombre' in o)
    con_retrato = sum(1 for o in obras if 'retrato' in o)
    sin_enlace = [o['numero'] for o in obras if 'enlace' not in o]
    print(f'{len(obras)} obras publicables: {con_nombre} con nombre y {con_retrato} con retrato; {omitidas} sin autorización omitidas.')
    if sin_enlace:
        print('Sin enlace (se muestran sin botón): fichas', ', '.join(map(str, sin_enlace)))
    print('Ejecuta «npm run build»: el build valida categorías, enlaces, reseñas, nombres y retratos.')


if __name__ == '__main__':
    main()
