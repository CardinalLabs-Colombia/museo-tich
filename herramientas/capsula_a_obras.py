"""Convierte el inventario de la Cápsula del Tiempo en src/data/obras-capsula.json y sus imágenes
en public/capsula/.

Uso (desde la carpeta del museo):
    python herramientas/capsula_a_obras.py "ruta/03_Capsula_del_Tiempo.csv" --raiz "ruta/carpeta del paquete" --confirmo-autorizaciones

El inventario (CSV de JL Santos) y las imágenes tienen datos de menores y NO se guardan en este
repositorio. El inventario no trae columnas de autorización: el script solo corre con
--confirmo-autorizaciones, que deja constancia de que el colegio confirmó las autorizaciones
firmadas por las familias (nombre, imagen y obra). Copia número, referencia, título, estudiante,
curso, reseña y enlace. Los títulos que el inventario señala como provisionales se marcan así en
el sitio. Los retratos se recortan a 3:4; las portadas y las tarjetas de título se muestran
completas. Requiere Pillow.
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

from imagenes import curso_normal, guardar, limpiar

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / 'src' / 'data' / 'obras-capsula.json'
IMAGENES = RAIZ / 'public' / 'capsula'
# Registros de la carga inicial cuya imagen es una tarjeta con el título, no un retrato.
TARJETAS = {'CT07', 'CT14', 'CT16', 'CT17'}


def texto(valor):
    return re.sub(r'\s+', ' ', str(valor or '')).strip()


def buscar(raiz, relativa):
    """Las rutas del inventario empiezan por «Capsula del Tiempo/…»; se acepta también la carpeta
    descomprimida con otro nombre."""
    partes = Path(relativa).parts
    for candidata in (raiz.joinpath(*partes), raiz.joinpath(*partes[1:])):
        if candidata.is_file():
            return candidata
    return None


def main():
    argumentos = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    argumentos.add_argument('inventario')
    argumentos.add_argument('--raiz', required=True, help='carpeta que contiene «Capsula del Tiempo» (o su contenido)')
    argumentos.add_argument('--confirmo-autorizaciones', action='store_true')
    opciones = argumentos.parse_args()
    if not opciones.confirmo_autorizaciones:
        sys.exit('Falta --confirmo-autorizaciones: confirma con el colegio las autorizaciones antes de publicar.')

    contenido = Path(opciones.inventario).read_text(encoding='utf-8-sig')
    filas = list(csv.DictReader(contenido.splitlines(), dialect=csv.Sniffer().sniff(contenido[:2000])))
    raiz = Path(opciones.raiz)
    obras, conservar, faltan = [], set(), []
    for numero, fila in enumerate(filas, 1):
        referencia = texto(fila['Referencia']).split(' ')[0]
        observaciones = texto(fila.get('Observaciones'))
        obra = {
            'numero': numero,
            'referencia': referencia,
            'titulo': texto(fila['Título']) or 'Sin título',
            'autorizada': True,
        }
        if 'provisional' in observaciones.lower() and texto(fila['Título']):
            obra['tituloProvisional'] = True
        if texto(fila['Autor']):
            obra['nombreAutorizado'] = True
            obra['nombre'] = texto(fila['Autor'])
        if texto(fila['Curso']):
            obra['curso'] = curso_normal(fila['Curso'])
        if texto(fila['Lote']) == 'Calendario A':
            obra['calendario'] = 'A'
        if texto(fila['Reseña']):
            obra['resena'] = texto(fila['Reseña'])
        enlace = texto(fila['Enlace de visualización'])
        if enlace.startswith('https://'):
            obra['enlace'] = enlace
        imagen = buscar(raiz, texto(fila['Imagen incluida'])) if texto(fila['Imagen incluida']) else None
        if imagen:
            if obra.get('calendario') == 'A':
                modo, tipo = 'encuadre', 'portada'
            elif referencia in TARJETAS:
                modo, tipo = 'encuadre', 'tarjeta'
            else:
                modo, tipo = 'retrato', None
            base = guardar(imagen, IMAGENES, f'obra-{numero:02d}', modo)
            obra['retratoAutorizado'] = True
            obra['retrato'] = 'capsula/' + base
            if tipo:
                obra['tipoImagen'] = tipo
            conservar.add(base)
        elif texto(fila['Imagen incluida']):
            faltan.append(referencia)
        obras.append(obra)

    limpiar(IMAGENES, conservar)
    DESTINO.write_text(json.dumps(obras, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(obras)} obras de la cápsula: {sum("retrato" in o for o in obras)} con imagen, '
          f'{sum("enlace" in o for o in obras)} con enlace, {sum("tituloProvisional" in o for o in obras)} con título provisional.')
    if faltan:
        print('No encontré la imagen de:', ', '.join(faltan))
    print('Ejecuta «npm run build»: el build valida nombres, imágenes y enlaces.')


if __name__ == '__main__':
    main()
