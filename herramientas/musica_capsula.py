"""Música de fondo de la Cápsula del Tiempo: composición original generada por código.

Ambiente electrónico, luminoso y algo futurista, a 80 pulsos por minuto, en un bucle de 96 s sin
corte audible. Cuatro acordes (Re maj9, Si m11, Sol maj7♯11 y La 6/9) con:
- un colchón de sintetizador que se abre y se cierra despacio;
- un bajo suave;
- un arpegio de notas pulsadas con eco que rebota de lado a lado;
- campanas de frecuencia modulada cada cuatro compases;
- un soplo de aire en cada cambio de acorde.

Todo se calcula en un búfer circular, incluidas la reverberación y los ecos. Así el final empalma
con el comienzo. Solo usa numpy y ffmpeg; no incorpora grabaciones ni muestras de terceros. El sitio lo reproduce
con Web Audio en bucle exacto, sin el silencio que deja el reproductor de MP3 al repetir.

    python herramientas/musica_capsula.py public/recursos/audio/capsula-ambiente.mp3
"""
import argparse
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
BPM = 80
PULSO = 60 / BPM            # 0,75 s
COMPAS = 4 * PULSO          # 3 s
LARGO = 32 * COMPAS         # 96 s
N = int(round(LARGO * SR))
rng = np.random.default_rng(2026)

ACORDES = [  # notas MIDI
    [50, 57, 61, 64, 66],  # Re maj9
    [47, 54, 57, 62, 64],  # Si m11
    [43, 50, 54, 59, 61],  # Sol maj7♯11
    [45, 52, 54, 59, 64],  # La 6/9
]
BAJOS = [38, 35, 31, 33]


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def sumar(destino, senal, inicio):
    """Suma una señal en el búfer circular a partir de la muestra `inicio`."""
    idx = (np.arange(len(senal)) + inicio) % N
    np.add.at(destino, idx, senal)


def filtro(senal, corte, pendiente=2.0, bajo=None):
    """Paso bajo (y opcionalmente paso alto) de fase cero en el dominio de la frecuencia."""
    espectro = np.fft.rfft(senal)
    f = np.fft.rfftfreq(len(senal), 1 / SR)
    g = 1 / (1 + (f / corte) ** (2 * pendiente))
    if bajo:
        g *= 1 - 1 / (1 + (f / bajo) ** 4)
    return np.fft.irfft(espectro * g, n=len(senal))


def colchon():
    """Pad: dos voces desafinadas por nota, con armónicos que decaen como una onda de sierra suave."""
    izq, der = np.zeros(N), np.zeros(N)
    dur = 8 * COMPAS + 6
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / 4.0) * np.clip((dur - t) / 5.0, 0, 1)
    for k, acorde in enumerate(ACORDES):
        inicio = int((k * 8 * COMPAS - 1.5) * SR)
        for nota in acorde:
            f0 = hz(nota)
            for desafino, lado in ((-0.07, 0.35), (0.07, 0.65)):
                f = f0 * 2 ** (desafino / 12)
                fase = rng.uniform(0, 2 * np.pi)
                s = np.zeros_like(t)
                for h in range(1, 14):
                    if f * h > 5000:
                        break
                    s += np.sin(2 * np.pi * f * h * t + fase * h) / h ** 1.25
                s *= env * 0.05
                sumar(izq, s * (1 - lado), inicio)
                sumar(der, s * lado, inicio)
    # Se abre y se cierra despacio: mezcla de una versión oscura y una brillante.
    lfo = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(N) / SR / (LARGO / 2))
    return [filtro(c, 700) * (1 - lfo) + filtro(c, 2600) * lfo for c in (izq, der)]


def bajo():
    s = np.zeros(N)
    dur = 8 * COMPAS + 2
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / 2.5) * np.clip((dur - t) / 2.5, 0, 1)
    for k, nota in enumerate(BAJOS):
        f = hz(nota)
        onda = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t)
        pulso = 0.85 + 0.15 * np.cos(2 * np.pi * t / PULSO)  # respira con el pulso
        sumar(s, onda * env * pulso * 0.16, int((k * 8 * COMPAS - 1) * SR))
    return s


def pulsada(f, dur=1.4):
    t = np.arange(int(dur * SR)) / SR
    env = np.minimum(1, t / 0.004) * np.exp(-t / 0.32)
    return (np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3.01 * f * t)) * env


def arpegio():
    izq, der = np.zeros(N), np.zeros(N)
    figura = [0, 1, 2, 3, 4, 3, 2, 1]
    paso = PULSO / 2
    for k, acorde in enumerate(ACORDES):
        notas = sorted(acorde)[1:] + [sorted(acorde)[1] + 12]
        for i in range(int(8 * COMPAS / paso)):
            t0 = k * 8 * COMPAS + i * paso
            # El arpegio crece y se retira dentro de cada acorde.
            dentro = i / (8 * COMPAS / paso)
            vol = 0.06 * (0.45 + 0.55 * np.sin(np.pi * dentro)) * (1.15 if i % 2 == 0 else 0.85)
            s = pulsada(hz(notas[figura[i % 8]] + 12)) * vol
            lado = 0.35 if i % 2 else 0.65
            sumar(izq, s * (1 - lado), int(t0 * SR))
            sumar(der, s * lado, int(t0 * SR))
    # Eco que rebota de lado a lado (corchea con puntillo).
    retardo = int(PULSO * 0.75 * SR)
    ei, ed = np.zeros(N), np.zeros(N)
    for r in range(1, 5):
        g = 0.42 ** r
        fuente_i, fuente_d = (der, izq) if r % 2 else (izq, der)
        ei += np.roll(fuente_i, r * retardo) * g
        ed += np.roll(fuente_d, r * retardo) * g
    return [filtro(izq + ei, 3800, bajo=180), filtro(der + ed, 3800, bajo=180)]


def campanas():
    izq, der = np.zeros(N), np.zeros(N)
    dur = 6.0
    t = np.arange(int(dur * SR)) / SR
    for c in range(8):
        acorde = ACORDES[c // 2]
        f = hz(sorted(acorde)[-1 - (c % 2)] + 24)
        indice = 3.2 * np.exp(-t / 1.1)
        s = np.sin(2 * np.pi * f * t + indice * np.sin(2 * np.pi * f * 3.5 * t)) * np.exp(-t / 2.4) * np.minimum(1, t / 0.003)
        s *= 0.035
        lado = 0.25 if c % 2 else 0.75
        inicio = int((c * 4 * COMPAS + PULSO * 2) * SR)
        sumar(izq, s * (1 - lado), inicio)
        sumar(der, s * lado, inicio)
    return [izq, der]


def aire():
    canales = []
    for semilla in (1, 2):
        ruido = filtro(np.random.default_rng(semilla).standard_normal(N), 6000, bajo=1400)
        tt = np.arange(N) / SR
        env = np.zeros(N)
        for k in range(4):
            centro = k * 8 * COMPAS
            d = np.minimum(np.abs(tt - centro), LARGO - np.abs(tt - centro))  # distancia circular
            env += np.exp(-(d / 2.2) ** 2)
        canales.append(ruido * env * 0.008)
    return canales


def reverberacion(senal, segundos=4.5, semilla=0):
    """Convolución circular con una respuesta de ruido que decae: el eco final empalma con el inicio."""
    largo = int(segundos * SR)
    t = np.arange(largo) / SR
    respuesta = np.random.default_rng(semilla).standard_normal(largo) * np.exp(-t / (segundos / 6.9))
    respuesta = filtro(np.pad(respuesta, (0, 0)), 5200, bajo=200)
    respuesta /= np.sqrt(np.sum(respuesta ** 2))
    ir = np.zeros(N)
    ir[:largo] = respuesta
    return np.fft.irfft(np.fft.rfft(senal) * np.fft.rfft(ir), n=N)


def main():
    a = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    a.add_argument('salida')
    args = a.parse_args()
    pad, arp, cam, air = colchon(), arpegio(), campanas(), aire()
    b = bajo()
    mezcla = []
    for i in range(2):
        seco = pad[i] * 1.0 + arp[i] * 0.9 + cam[i] + air[i] + b * 0.9
        humedo = reverberacion(pad[i] * 0.5 + arp[i] * 0.8 + cam[i] * 1.2 + air[i], semilla=10 + i)
        mezcla.append(seco * 0.75 + humedo * 0.55)
    estereo = np.stack(mezcla, axis=1)
    estereo -= estereo.mean(axis=0)
    # Nivel de fondo: unos −22 dBFS eficaces, sin pasar de −1 dBFS de pico. Ganancia fija (sin
    # compresión dinámica) para que el bucle empalme igual en todo el archivo.
    eficaz = np.sqrt(np.mean(estereo ** 2))
    estereo *= min(10 ** (-22 / 20) / eficaz, 0.89 / np.max(np.abs(estereo)))
    with tempfile.TemporaryDirectory() as d:
        ruta = os.path.join(d, 'capsula.wav')
        with wave.open(ruta, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((estereo * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', ruta, '-map_metadata', '-1',
                        '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '112k',
                        '-id3v2_version', '0', args.salida], check=True)
    print(f'{args.salida}: {LARGO:.0f} s en bucle, {BPM} ppm')


if __name__ == '__main__':
    main()
