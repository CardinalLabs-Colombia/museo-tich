"""Música de fondo de la Sala 02 (Revista escolar Letras en Movimiento): composición original por código.

Ambiente acústico, cálido y tranquilo, a 84 pulsos por minuto, en un bucle de 32 compases (unos 91 s)
sin corte audible. Cuatro acordes de dos compases cada uno (La maj7, Fa♯ m9, Re maj9 y Mi 6sus) con:
- una guitarra punteada con los dedos, con su bajo en los tiempos 1 y 3;
- un piano eléctrico suave con trémolo;
- un bajo redondo;
- percusión muy ligera (bombo apagado, maraca y chasquido);
- un motivo de vibráfono que aparece dos veces en el bucle.

La canción que entregó el colegio para esta sala («So Tender», de Say Sue Me) es comercial y no tiene
permiso de publicación; esta pieza la sustituye con un carácter parecido sin tomar nada de ella.
Todo se calcula en un búfer circular, incluidas la reverberación y los ecos, para que el final empalme
con el comienzo. Solo usa numpy y ffmpeg; no incorpora grabaciones ni muestras de terceros.

    python herramientas/musica_revista.py public/recursos/audio/revista-ambiente.mp3
"""
import argparse
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
BPM = 84
PULSO = 60 / BPM            # ≈ 0,714 s
COMPAS = 4 * PULSO
LARGO = 32 * COMPAS         # ≈ 91,4 s
N = int(round(LARGO * SR))
rng = np.random.default_rng(84)

GUITARRA = [  # cinco cuerdas por acorde, de grave a agudo (MIDI)
    [45, 52, 56, 61, 64],   # La maj7
    [42, 49, 52, 56, 61],   # Fa♯ m9 (sin la novena arriba, que pone el piano)
    [50, 57, 61, 64, 66],   # Re maj9
    [52, 57, 59, 61, 64],   # Mi 6sus
]
PIANO = [[61, 64, 68, 71], [57, 61, 64, 68], [57, 61, 64, 66], [56, 59, 61, 66]]
BAJOS = [33, 30, 38, 40]
FIGURAS = [[0, 2, 1, 3, 0, 4, 2, 3], [0, 2, 3, 4, 1, 3, 2, 4]]
# Motivo de vibráfono (pulso, nota, duración en pulsos), sobre la escala pentatónica de La.
MOTIVO = [(0, 76, 1.5), (1.5, 73, 0.5), (2, 71, 2), (4, 69, 1.5), (5.5, 71, 0.5), (6, 73, 2),
          (8, 76, 1), (9, 78, 1), (10, 76, 2), (12, 73, 1.5), (13.5, 71, 0.5), (14, 69, 2)]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def sumar(destino, senal, inicio):
    idx = (np.arange(len(senal)) + inicio) % N
    np.add.at(destino, idx, senal)


def filtro(senal, corte, pendiente=2.0, bajo=None):
    espectro = np.fft.rfft(senal)
    f = np.fft.rfftfreq(len(senal), 1 / SR)
    g = 1 / (1 + (f / corte) ** (2 * pendiente))
    if bajo:
        g *= 1 - 1 / (1 + (f / bajo) ** 4)
    return np.fft.irfft(espectro * g, n=len(senal))


def envolvente_circular(fase, profundidad):
    """Variación lenta que empalma en el bucle: 1 − profundidad … 1."""
    t = np.arange(N) / N
    return 1 - profundidad * (0.5 - 0.5 * np.cos(2 * np.pi * (t - fase)))


def punteo(f, dur=2.4, posicion=0.2):
    """Cuerda punteada: armónicos que se apagan más rápido cuanto más agudos, con leve inarmonicidad."""
    t = np.arange(int(dur * SR)) / SR
    s = np.zeros_like(t)
    for h in range(1, 16):
        fh = f * h * np.sqrt(1 + 0.00012 * h * h)
        if fh > 9000:
            break
        a = abs(np.sin(np.pi * h * posicion)) / h
        s += a * np.sin(2 * np.pi * fh * t) * np.exp(-t * (1.1 + 0.32 * h * h))
    golpe = rng.standard_normal(len(t)) * np.exp(-t / 0.004) * 0.08
    return (s + golpe) * np.minimum(1, t / 0.002)


def guitarra():
    izq, der = np.zeros(N), np.zeros(N)
    paso = PULSO / 2
    for c in range(32):
        acorde = GUITARRA[(c // 2) % 4]
        figura = FIGURAS[c % 2]
        for i, cuerda in enumerate(figura):
            t0 = c * COMPAS + i * paso + rng.normal(0, 0.006)
            vel = (1.0 if i % 4 == 0 else 0.72 if i % 2 == 0 else 0.6) * rng.uniform(0.88, 1.08)
            s = punteo(hz(acorde[cuerda])) * vel * 0.085
            lado = 0.42 + cuerda * 0.04
            sumar(izq, s * (1 - lado), int(t0 * SR))
            sumar(der, s * lado, int(t0 * SR))
    variacion = envolvente_circular(0.25, 0.25)
    return [filtro(c, 5200, bajo=90) * variacion for c in (izq, der)]


def piano():
    izq, der = np.zeros(N), np.zeros(N)
    dur = 3.4
    t = np.arange(int(dur * SR)) / SR
    tremolo = 0.5 + 0.5 * np.sin(2 * np.pi * 4.2 * t)
    for c in range(32):
        acorde = PIANO[(c // 2) % 4]
        golpes = [(0, 1.0)] + ([(1.5 * PULSO, 0.55)] if c % 2 else [])
        for desfase, vel in golpes:
            for nota in acorde:
                f = hz(nota)
                indice = 1.1 * np.exp(-t / 0.5) + 0.15
                s = np.sin(2 * np.pi * f * t + indice * np.sin(2 * np.pi * f * t))
                s += 0.06 * np.sin(2 * np.pi * f * 7.02 * t) * np.exp(-t / 0.15)
                s *= np.exp(-t / 1.6) * np.minimum(1, t / 0.006) * np.clip((dur - t) / 0.3, 0, 1) * vel * 0.03
                inicio = int((c * COMPAS + desfase) * SR)
                sumar(izq, s * (0.35 + 0.3 * tremolo), inicio)
                sumar(der, s * (0.65 - 0.3 * tremolo), inicio)
    variacion = envolvente_circular(0.7, 0.45)
    return [filtro(c, 3000) * variacion for c in (izq, der)]


def bajo():
    s = np.zeros(N)
    for c in range(32):
        f = hz(BAJOS[(c // 2) % 4])
        for desfase, dur, vel in [(0, 1.3, 1.0), (2 * PULSO, 0.8, 0.75)]:
            t = np.arange(int(dur * SR)) / SR
            onda = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
            env = np.minimum(1, t / 0.012) * np.exp(-t / 0.9) * np.clip((dur - t) / 0.08, 0, 1)
            sumar(s, onda * env * vel * 0.09, int((c * COMPAS + desfase) * SR))
    return filtro(s, 900)


def percusion():
    izq, der = np.zeros(N), np.zeros(N)
    t = np.arange(int(0.5 * SR)) / SR
    bombo = np.sin(2 * np.pi * (48 * t + 30 * (1 - np.exp(-t / 0.04)) * 0.04)) * np.exp(-t / 0.16) * 0.12
    ruido = filtro(rng.standard_normal(len(t)), 9000, bajo=4500)
    maraca = ruido * np.exp(-t / 0.028) * 0.022
    chasquido = filtro(rng.standard_normal(len(t)), 3200, bajo=1400) * np.exp(-t / 0.05) * 0.05
    for c in range(32):
        for p in range(4):
            t0 = c * COMPAS + p * PULSO
            if p in (0, 2):
                sumar(izq, bombo * 0.5, int(t0 * SR)); sumar(der, bombo * 0.5, int(t0 * SR))
            else:
                sumar(izq, chasquido * 0.55, int(t0 * SR)); sumar(der, chasquido * 0.45, int(t0 * SR))
            for k, vel in ((0, 0.6), (1, 1.0)):
                t1 = t0 + k * PULSO / 2 + rng.normal(0, 0.004)
                sumar(der if k else izq, maraca * vel * 0.8, int(t1 * SR))
                sumar(izq if k else der, maraca * vel * 0.35, int(t1 * SR))
    variacion = envolvente_circular(0.5, 0.6)
    return [c * variacion for c in (izq, der)]


def vibrafono():
    izq, der = np.zeros(N), np.zeros(N)
    for inicio_compas in (8, 24):
        for pulso, nota, dur in MOTIVO:
            d = dur * PULSO + 1.8
            t = np.arange(int(d * SR)) / SR
            f = hz(nota)
            s = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.3))
            s *= np.exp(-t / 1.4) * np.minimum(1, t / 0.003) * (1 + 0.25 * np.sin(2 * np.pi * 5.5 * t)) * 0.03
            t0 = inicio_compas * COMPAS + pulso * PULSO
            sumar(izq, s * 0.55, int(t0 * SR)); sumar(der, s * 0.45, int(t0 * SR))
    # Eco de corchea con puntillo, rebotando.
    retardo = int(PULSO * 0.75 * SR)
    ei, ed = np.roll(der, retardo) * 0.35, np.roll(izq, retardo) * 0.35
    return [izq + ei + np.roll(ed, retardo) * 0.3, der + ed + np.roll(ei, retardo) * 0.3]


def reverberacion(senal, segundos=2.6, semilla=0):
    largo = int(segundos * SR)
    t = np.arange(largo) / SR
    respuesta = np.random.default_rng(semilla).standard_normal(largo) * np.exp(-t / (segundos / 6.9))
    respuesta = filtro(respuesta, 4800, bajo=220)
    respuesta /= np.sqrt(np.sum(respuesta ** 2))
    ir = np.zeros(N)
    ir[:largo] = respuesta
    return np.fft.irfft(np.fft.rfft(senal) * np.fft.rfft(ir), n=N)


def main():
    a = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    a.add_argument('salida')
    args = a.parse_args()
    gui, pia, per, vib = guitarra(), piano(), percusion(), vibrafono()
    b = bajo()
    mezcla = []
    for i in range(2):
        seco = gui[i] * 1.25 + pia[i] * 1.1 + per[i] + vib[i] * 1.2 + b * 0.75
        humedo = reverberacion(gui[i] * 0.6 + pia[i] * 0.8 + vib[i] * 1.2 + per[i] * 0.3, semilla=20 + i)
        mezcla.append(seco * 0.8 + humedo * 0.45)
    estereo = np.stack(mezcla, axis=1)
    estereo -= estereo.mean(axis=0)
    eficaz = np.sqrt(np.mean(estereo ** 2))
    estereo *= min(10 ** (-22 / 20) / eficaz, 0.89 / np.max(np.abs(estereo)))
    with tempfile.TemporaryDirectory() as d:
        ruta = os.path.join(d, 'revista.wav')
        with wave.open(ruta, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((estereo * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', ruta, '-map_metadata', '-1',
                        '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '112k',
                        '-id3v2_version', '0', args.salida], check=True)
    print(f'{args.salida}: {LARGO:.1f} s en bucle, {BPM} ppm')


if __name__ == '__main__':
    main()
