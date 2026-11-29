"""Postura natural y animaciones de los avatares de los anfitriones (GLB de Avaturn).

Los modelos llegan en pose de «T», con esqueleto y gestos faciales (ARKit), pero sin animaciones.
Este script, sin dependencias aparte de numpy:

1. Baja los brazos a una postura relajada, dobla un poco los codos y curva los dedos.
2. Añade dos animaciones en bucle de 8 s generadas por cálculo (no usa capturas de terceros):
   - «Reposo»: respiración, leve balanceo, miradas lentas, parpadeo y una sonrisa suave.
   - «Hablando»: lo mismo, más movimiento de mandíbula y labios, cejas y gestos de manos. Se usa
     mientras suena el saludo del anfitrión.

No toca las mallas, las texturas ni los materiales: solo la rotación de los huesos y el bloque de
animaciones. Uso:

    python herramientas/animar_anfitriones.py <original.glb> <salida.glb> [--separacion 0.2] [--semilla N]

`--separacion` aparta los brazos del cuerpo (0,24 para una chaqueta gruesa, 0,17 para ropa ligera).
"""
import argparse
import json
import math
import struct

import numpy as np

FPS = 30
DURACION = 8.0
GRADOS = math.pi / 180


# ——— Cuaterniones (x, y, z, w) ———
def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return np.array([
        aw * bx + ax * bw + ay * bz - az * by,
        aw * by - ax * bz + ay * bw + az * bx,
        aw * bz + ax * by - ay * bx + az * bw,
        aw * bw - ax * bx - ay * by - az * bz,
    ])


def qconj(q):
    return np.array([-q[0], -q[1], -q[2], q[3]])


def qnorm(q):
    return q / np.linalg.norm(q)


def qrot(q, v):
    return qmul(qmul(q, np.array([v[0], v[1], v[2], 0.0])), qconj(q))[:3]


def qeje(eje, angulo):
    eje = np.asarray(eje, float)
    eje = eje / np.linalg.norm(eje)
    s = math.sin(angulo / 2)
    return np.array([eje[0] * s, eje[1] * s, eje[2] * s, math.cos(angulo / 2)])


def qentre(u, v):
    u = u / np.linalg.norm(u)
    v = v / np.linalg.norm(v)
    c = np.cross(u, v)
    return qnorm(np.array([c[0], c[1], c[2], 1.0 + float(np.dot(u, v))]))


def unitario(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


IDENTIDAD = np.array([0.0, 0.0, 0.0, 1.0])


# ——— GLB ———
def leer_glb(ruta):
    datos = open(ruta, 'rb').read()
    magia, version, _ = struct.unpack('<III', datos[:12])
    assert magia == 0x46546C67 and version == 2, 'No es un GLB 2.0'
    largo_json, tipo_json = struct.unpack('<II', datos[12:20])
    assert tipo_json == 0x4E4F534A
    gltf = json.loads(datos[20:20 + largo_json])
    inicio = 20 + largo_json
    largo_bin, tipo_bin = struct.unpack('<II', datos[inicio:inicio + 8])
    assert tipo_bin == 0x004E4942
    binario = bytearray(datos[inicio + 8:inicio + 8 + largo_bin])
    return gltf, binario


def escribir_glb(ruta, gltf, binario):
    texto = json.dumps(gltf, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    texto += b' ' * (-len(texto) % 4)
    binario = bytes(binario) + b'\0' * (-len(binario) % 4)
    total = 12 + 8 + len(texto) + 8 + len(binario)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(texto), 0x4E4F534A))
        f.write(texto)
        f.write(struct.pack('<II', len(binario), 0x004E4942))
        f.write(binario)


class Esqueleto:
    def __init__(self, gltf):
        self.nodos = gltf['nodes']
        assert not any('scale' in n or 'matrix' in n for n in self.nodos), 'Se esperaba un esqueleto sin escala'
        self.nombres = [n.get('name') for n in self.nodos]
        self.padre = {}
        for i, n in enumerate(self.nodos):
            for h in n.get('children', []):
                self.padre[h] = i
        self.rot = [np.array(n.get('rotation', IDENTIDAD), float) for n in self.nodos]
        self.tras = [np.array(n.get('translation', [0, 0, 0]), float) for n in self.nodos]
        self.orden = []
        pendientes = [i for i in range(len(self.nodos)) if i not in self.padre]
        while pendientes:
            i = pendientes.pop(0)
            self.orden.append(i)
            pendientes.extend(self.nodos[i].get('children', []))

    def i(self, nombre):
        return self.nombres.index(nombre)

    def mundo(self):
        R, P = {}, {}
        for i in self.orden:
            p = self.padre.get(i)
            if p is None:
                R[i], P[i] = self.rot[i], self.tras[i]
            else:
                R[i] = qnorm(qmul(R[p], self.rot[i]))
                P[i] = P[p] + qrot(R[p], self.tras[i])
        return R, P

    def girar_mundo(self, i, delta, R=None):
        """Aplica una rotación expresada en ejes del mundo al hueso i."""
        R = R if R is not None else self.mundo()[0]
        p = self.padre.get(i)
        Rp = R[p] if p is not None else IDENTIDAD
        self.rot[i] = qnorm(qmul(qmul(qmul(qconj(Rp), delta), Rp), self.rot[i]))

    def delta_local(self, i, delta, R):
        p = self.padre.get(i)
        Rp = R[p] if p is not None else IDENTIDAD
        return qnorm(qmul(qmul(qconj(Rp), delta), Rp))


# ——— Postura relajada ———
# Ejes del mundo: X hacia la izquierda del personaje, Y arriba, Z hacia el frente.
def relajar(esq, separacion):
    for lado, signo in (('Left', 1), ('Right', -1)):
        _, P = esq.mundo()
        mano = P[esq.i(lado + 'Hand')]
        a_lo_largo = P[esq.i(lado + 'HandMiddle1')] - mano
        a_lo_ancho = P[esq.i(lado + 'HandIndex1')] - P[esq.i(lado + 'HandPinky1')]
        palma = unitario(signo * np.cross(a_lo_largo, a_lo_ancho))
        for dedo, angulos in (('Index', (8, 14, 10)), ('Middle', (10, 18, 12)), ('Ring', (12, 20, 14)), ('Pinky', (14, 22, 16))):
            for k, angulo in enumerate(angulos, start=1):
                R, P = esq.mundo()
                j, siguiente = esq.i(f'{lado}Hand{dedo}{k}'), esq.i(f'{lado}Hand{dedo}{k + 1}')
                direccion = P[siguiente] - P[j]
                esq.girar_mundo(j, qeje(np.cross(direccion, palma), angulo * GRADOS), R)
        for k, angulo in ((2, 6), (3, 8)):
            R, P = esq.mundo()
            j, siguiente = esq.i(f'{lado}HandThumb{k}'), esq.i(f'{lado}HandThumb{k + 1}')
            esq.girar_mundo(j, qeje(np.cross(P[siguiente] - P[j], palma), angulo * GRADOS), R)
        # Brazo: de horizontal a casi vertical, algo separado del cuerpo y apenas adelantado.
        R, P = esq.mundo()
        hombro, codo = esq.i(lado + 'Arm'), esq.i(lado + 'ForeArm')
        esq.girar_mundo(hombro, qentre(P[codo] - P[hombro], unitario([signo * separacion, -1, 0.05])), R)
        # Codo: un poco flexionado hacia adelante.
        R, P = esq.mundo()
        antebrazo = P[esq.i(lado + 'Hand')] - P[codo]
        esq.girar_mundo(codo, qeje(np.cross(antebrazo, [0, 0, 1]), 16 * GRADOS), R)
    return palma


# ——— Animaciones ———
def onda(t, periodo, fase=0.0):
    return math.sin(2 * math.pi * t / periodo + fase)


def campana(t, centro, ancho):
    """Curva suave 0→1→0 centrada en `centro`, con soporte de `ancho` segundos."""
    x = (t - centro) / ancho + 0.5
    if x <= 0 or x >= 1:
        return 0.0
    return math.sin(math.pi * x) ** 2


def meseta(t, inicio, fin, rampa):
    if t <= inicio or t >= fin:
        return 0.0
    subida = min(1.0, (t - inicio) / rampa)
    bajada = min(1.0, (fin - t) / rampa)
    s = min(subida, bajada)
    return s * s * (3 - 2 * s)


PARPADEOS = (1.3, 4.6, 4.95, 7.1)


def parpadeo(t):
    valor = 0.0
    for p in PARPADEOS:
        if p - 0.09 <= t <= p:
            valor = max(valor, (t - (p - 0.09)) / 0.09)
        elif p < t <= p + 0.05:
            valor = 1.0
        elif p + 0.05 < t <= p + 0.2:
            valor = max(valor, 1 - (t - p - 0.05) / 0.15)
    return valor


def silabas(semilla):
    """Ritmo de habla: frases de 1,2–2,4 s separadas por pausas, con sílabas de 0,14–0,26 s."""
    azar = np.random.default_rng(semilla)
    t, lista, frases = 0.3, [], []
    while t < DURACION - 0.9:
        fin_frase = min(t + azar.uniform(1.2, 2.4), DURACION - 0.5)
        frases.append(t)
        while t < fin_frase:
            d = azar.uniform(0.14, 0.26)
            lista.append((t + d / 2, d, azar.uniform(0.2, 0.55), azar.random() < 0.25))
            t += d
        t += azar.uniform(0.25, 0.5)
    return lista, frases


def construir_animaciones(esq, semilla):
    R, P = esq.mundo()
    B = {n: esq.i(n) for n in esq.nombres if n}
    X, Y, Z = np.array([1.0, 0, 0]), np.array([0, 1.0, 0]), np.array([0, 0, 1.0])
    ejes_codo = {lado: np.cross(P[B[lado + 'Hand']] - P[B[lado + 'ForeArm']], Z) for lado in ('Left', 'Right')}
    lista_silabas, frases = silabas(semilla)

    def deltas(t, hablando):
        b = onda(t, 4.0)  # respiración: dos ciclos por bucle
        d = {
            'Spine': [(X, -0.5 * b), (Z, 0.5 * onda(t, 8, 0.3)), (Y, 0.8 * onda(t, 8, 1.2))],
            'Spine1': [(X, -0.5 * b)],
            'Spine2': [(X, -0.7 * b), (Z, 0.4 * onda(t, 8, 1.0))],
            'Neck': [(X, 0.8 * b)],
            'Head': [(Y, 4.0 * onda(t, 8, 2.0)), (X, 1.5 * onda(t, 4, 0.7)), (Z, 1.2 * onda(t, 8, 0.5))],
            'LeftShoulder': [(Z, 0.8 * b)],
            'RightShoulder': [(Z, -0.8 * b)],
            'LeftArm': [(X, 1.5 * onda(t, 8, 1.0)), (Z, 0.6 * b)],
            'RightArm': [(X, 1.5 * onda(t, 8, 2.6)), (Z, -0.6 * b)],
            'LeftForeArm': [(ejes_codo['Left'], 1.0 * onda(t, 8, 2.0))],
            'RightForeArm': [(ejes_codo['Right'], 1.0 * onda(t, 8, 3.4))],
        }
        if hablando:
            asentir = sum(campana(t, f + 0.15, 0.55) for f in frases)
            d['Head'] += [(X, 3.0 * asentir)]
            d['Neck'] += [(X, 1.0 * asentir)]
            derecha = meseta(t, 1.0, 4.0, 0.8)
            izquierda = meseta(t, 4.5, 7.4, 0.8)
            d['RightForeArm'] += [(ejes_codo['Right'], 24 * derecha + 4 * derecha * onda(t, 1.1))]
            d['RightArm'] += [(X, -6 * derecha)]
            d['LeftForeArm'] += [(ejes_codo['Left'], 18 * izquierda + 3 * izquierda * onda(t, 1.3))]
            d['LeftArm'] += [(X, -5 * izquierda)]
            d['Spine2'] += [(Y, 2.0 * (derecha - izquierda))]
        return d

    def pesos(t, hablando):
        p = {'eyeBlinkLeft': parpadeo(t), 'eyeBlinkRight': parpadeo(t), 'mouthSmileLeft': 0.12, 'mouthSmileRight': 0.12}
        if hablando:
            mandibula = redondo = 0.0
            for centro, dur, pico, o in lista_silabas:
                v = pico * campana(t, centro, dur * 1.15)
                mandibula = max(mandibula, v)
                if o:
                    redondo = max(redondo, 0.9 * v)
            cejas = sum(campana(t, f + 0.1, 0.7) for f in frases[::2])
            p.update({
                'jawOpen': mandibula, 'mouthLowerDownLeft': 0.4 * mandibula, 'mouthLowerDownRight': 0.4 * mandibula,
                'mouthFunnel': redondo, 'mouthStretchLeft': 0.15 * mandibula, 'mouthStretchRight': 0.15 * mandibula,
                'browInnerUp': 0.25 * cejas, 'browOuterUpLeft': 0.2 * cejas, 'browOuterUpRight': 0.2 * cejas,
                'mouthSmileLeft': 0.08, 'mouthSmileRight': 0.08,
            })
        return p

    tiempos = np.arange(int(DURACION * FPS) + 1, dtype=np.float32) / FPS
    huesos = list(deltas(0, True).keys())
    clips = {}
    for nombre, hablando in (('Reposo', False), ('Hablando', True)):
        rotaciones = {}
        for hueso in huesos:
            i = B[hueso]
            filas = []
            for t in tiempos:
                q = IDENTIDAD
                for eje, grados in deltas(float(t), hablando)[hueso]:
                    q = qmul(qeje(eje, grados * GRADOS), q)
                filas.append(qnorm(qmul(esq.delta_local(i, q, R), esq.rot[i])))
            # Misma orientación de cuaternión en fotogramas vecinos para interpolar sin saltos.
            for k in range(1, len(filas)):
                if np.dot(filas[k], filas[k - 1]) < 0:
                    filas[k] = -filas[k]
            rotaciones[i] = np.array(filas, dtype=np.float32)
        clips[nombre] = (rotaciones, [pesos(float(t), hablando) for t in tiempos])
    return tiempos, clips


def agregar_animaciones(gltf, binario, tiempos, clips):
    vistas, accesores = gltf['bufferViews'], gltf['accessors']

    def accesor(datos, tipo, con_limites=False):
        datos = np.ascontiguousarray(datos, dtype=np.float32)
        binario.extend(b'\0' * (-len(binario) % 4))
        vistas.append({'buffer': 0, 'byteOffset': len(binario), 'byteLength': datos.nbytes})
        binario.extend(datos.tobytes())
        cuenta = datos.shape[0] if tipo != 'SCALAR' else datos.size
        a = {'bufferView': len(vistas) - 1, 'componentType': 5126, 'count': int(cuenta), 'type': tipo}
        if con_limites:
            a.update({'min': [float(datos.min())], 'max': [float(datos.max())]})
        accesores.append(a)
        return len(accesores) - 1

    con_gestos = []
    for i, n in enumerate(gltf['nodes']):
        if 'mesh' in n:
            nombres = (gltf['meshes'][n['mesh']].get('extras') or {}).get('targetNames')
            if nombres:
                con_gestos.append((i, nombres))
    animaciones = []
    for nombre, (rotaciones, pesos) in clips.items():
        entrada = accesor(tiempos, 'SCALAR', con_limites=True)
        samplers, canales = [], []
        for nodo, filas in rotaciones.items():
            samplers.append({'input': entrada, 'output': accesor(filas, 'VEC4'), 'interpolation': 'LINEAR'})
            canales.append({'sampler': len(samplers) - 1, 'target': {'node': nodo, 'path': 'rotation'}})
        for nodo, nombres in con_gestos:
            matriz = np.array([[p.get(g, 0.0) for g in nombres] for p in pesos], dtype=np.float32)
            samplers.append({'input': entrada, 'output': accesor(matriz.reshape(-1), 'SCALAR'), 'interpolation': 'LINEAR'})
            canales.append({'sampler': len(samplers) - 1, 'target': {'node': nodo, 'path': 'weights'}})
        animaciones.append({'name': nombre, 'samplers': samplers, 'channels': canales})
    gltf['animations'] = animaciones
    gltf['buffers'][0]['byteLength'] = len(binario)


def main():
    argumentos = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    argumentos.add_argument('original')
    argumentos.add_argument('salida')
    argumentos.add_argument('--separacion', type=float, default=0.2)
    argumentos.add_argument('--semilla', type=int, default=7)
    a = argumentos.parse_args()
    gltf, binario = leer_glb(a.original)
    assert not gltf.get('animations'), 'El modelo ya trae animaciones: usa el GLB original.'
    esq = Esqueleto(gltf)
    palma = relajar(esq, a.separacion)
    for i, n in enumerate(gltf['nodes']):
        if 'rotation' in n or not np.allclose(esq.rot[i], IDENTIDAD):
            n['rotation'] = [round(float(x), 7) for x in esq.rot[i]]
    tiempos, clips = construir_animaciones(esq, a.semilla)
    agregar_animaciones(gltf, binario, tiempos, clips)
    escribir_glb(a.salida, gltf, binario)
    print(f'{a.salida}: postura relajada (palma derecha {np.round(palma, 2)}), animaciones {list(clips)}')


if __name__ == '__main__':
    main()
