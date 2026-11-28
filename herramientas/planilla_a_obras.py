"""Convierte la planilla de autorizaciones de la Sala 01 en src/data/obras-sala01.json.

Uso (desde la carpeta del museo):
    python herramientas/planilla_a_obras.py "ruta/Planilla-autorizaciones-Sala01.xlsx"

La planilla tiene datos de menores y NO se guarda en este repositorio. El script copia solo lo
publicable de las filas con «Sí» en «autorización para PUBLICAR»: título, curso, categoría,
reseña y enlace. Agrega el nombre únicamente si la fila tiene «Sí» en «autorización para
MOSTRAR EL NOMBRE». Nunca copia retratos, notas ni la columna del catálogo. Requiere openpyxl.
"""
import json
import sys
from pathlib import Path

from openpyxl import load_workbook

COLUMNAS = {  # encabezado (inicio del texto) -> clave
    'Título de la obra': 'titulo',
    'Curso': 'curso',
    'Categoría en la sala': 'categoria',
    'Reseña': 'resena',
    'Enlace de la obra': 'enlace',
    '¿Hay autorización para PUBLICAR': 'publicar',
    '¿Hay autorización para MOSTRAR EL NOMBRE': 'mostrar_nombre',
    'Nombre como debe aparecer': 'nombre',
}


def si(valor):
    return str(valor or '').strip().lower() in ('sí', 'si')


def main(ruta):
    hoja = load_workbook(ruta, data_only=True)['Obras']
    encabezados = [str(c.value or '') for c in hoja[1]]
    indice = {}
    for clave_texto, clave in COLUMNAS.items():
        posicion = next((i for i, e in enumerate(encabezados) if e.startswith(clave_texto)), None)
        if posicion is None:
            sys.exit(f'No encuentro la columna «{clave_texto}» en la pestaña Obras')
        indice[clave] = posicion
    obras, omitidas = [], 0
    for fila in hoja.iter_rows(min_row=2, values_only=True):
        valor = lambda clave: str(fila[indice[clave]] or '').strip()
        if not valor('titulo'):
            continue
        if not si(valor('publicar')):
            omitidas += 1
            continue
        obra = {
            'titulo': valor('titulo'),
            'curso': valor('curso'),
            'categoria': valor('categoria'),
            'enlace': valor('enlace'),
            'autorizada': True,
        }
        if valor('resena'):
            obra['resena'] = valor('resena')
        if si(valor('mostrar_nombre')) and valor('nombre'):
            obra['nombreAutorizado'] = True
            obra['nombre'] = valor('nombre')
        obras.append(obra)
    destino = Path(__file__).resolve().parent.parent / 'src' / 'data' / 'obras-sala01.json'
    destino.write_text(json.dumps(obras, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    con_nombre = sum(1 for o in obras if 'nombre' in o)
    print(f'{len(obras)} obras publicables ({con_nombre} con nombre); {omitidas} sin autorización omitidas.')
    print('Ejecuta «npm run build»: el build valida categorías, enlaces, reseñas y nombres.')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
