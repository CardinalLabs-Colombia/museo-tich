# Diseño y verificación

Bitácora de la revisión de diseño del 26 de noviembre de 2026. La estética declarada antes de
tocar el CSS está en [DESIGN.md](DESIGN.md).

## Skills de diseño usadas

Instaladas en la carpeta de trabajo (`.claude/skills/`, fuera de este repositorio), con la licencia
leída y la versión fijada por commit en `.claude/skills-lock.json`. Ninguna es dependencia del sitio
publicado.

| Skill | Origen y commit | Licencia | Qué cambió en el museo |
|---|---|---|---|
| impeccable 4.11.1 | pbakaus/impeccable `2fc5e14` | Apache-2.0 | Auditoría y pulido. Se quitaron los rótulos en mayúsculas sobre cada título (prohibidos por su *craft floor*), se cambiaron las flechas Unicode por iconos SVG propios, se pasó de tarjetas idénticas a un directorio de salas y se alojó la tipografía en el sitio. También se tematizaron la selección, el foco y la barra de desplazamiento. Funcionó en su modo sin motor: el binario no está instalado. |
| design-taste-frontend 2.5.1 | Leonxlnx/taste-skill `d1a2bb4` | MIT | Su verificador (`consistency.mjs`) y su capturador (`shoot.mjs`) en Chrome sin interfaz a 1440, 1024, 768 y 390. Se adoptaron sus reglas compatibles con un museo: retícula de 12 columnas, márgenes iguales, texto a la izquierda e imagen a la derecha, contraste de 7:1, objetivos de 44 px, `srcset` en las imágenes y una sola entrada animada en la portada. |
| emil-design-eng, animate, animation-performance, review-animations | emilkowalski/skill `64eb3de` | MIT | Criterio de movimiento: curva de salida exponencial, 150–250 ms en la interfaz, solo `transform` y `opacity`, nada que aparezca por scroll y quietud total con movimiento reducido. Con `animation-performance` se cambió el subrayado de la navegación de `background-size` (repinta cada cuadro) a `transform: scaleX`. |

## Qué se mejoró

- **Portada.** El título ya no se escribe encima de la ilustración, que tiene su propio texto. La
  ilustración se muestra enmarcada, como el afiche de la entrada. "Iniciar experiencia" vuelve a
  hacer lo que hacía el museo original: bienvenida con narración en español frase por frase,
  subtítulos sincronizados con la voz, música original generada en el navegador, botón de silencio
  y "Entrar al museo". Sin JavaScript, el botón es un enlace a la recepción.
- **Recepción.** J.L. Santoz reproduce su saludo grabado y aprobado. Sofía vuelve a hablar con la
  voz femenina del navegador, como en el original; su MP3 no se incluye porque su licencia es CC BY-SA.
  Las salas pasan a ser un directorio con color de ala por sala, con la Sala 01 destacada con su
  vista 3D.
- **Sala 01 en 3D.** Se rehízo la sala: piso de madera, muro de acento azul con el título y los tres
  paneles del Plan Lector, seis marcos con cartela reservados para producciones, una banca y luz de
  galería. El visitante camina tocando el piso, con los botones o con el teclado. Tocar un panel o un
  marco abre su ficha. Hay pantalla completa y modo kiosco (`?kiosco`). Se corrigió un fallo grave:
  la cámara del visitante no era la activa, así que los controles no movían nada visible.
- **Salas en preparación.** Muestran el número de sala como señalética, su color, el estado y un
  enlace a la Sala 01.
- **Base.** Fraunces y Manrope, las tipografías del original, ahora alojadas en el sitio; iconos
  SVG; metadatos para compartir; favicon; página de créditos y licencias; página 404; JSON-LD con
  la dirección institucional (ciudad, sin calle).

## Verificación en navegador real

Todas las páginas se renderizaron desde el build estático en Chrome sin interfaz. Las capturas de
página completa están en `capturas-verificacion/` (`<página>-<ancho>.jpg`, a 1440, 1024, 768 y
390 px). Las del estado anterior a esta revisión, a 1440 y 390, están en `capturas-verificacion/antes/`.

Pruebas de interacción en el navegador integrado de Claude (Chromium, escritorio):

- La bienvenida abre el diálogo, elige la voz «Microsoft Sabina – Spanish (Mexico)», avanza los
  subtítulos al ritmo de la voz, silencia y entra a la recepción. Correcto.
- El saludo de J.L. se reproduce y el botón vuelve a su estado al terminar. Correcto.
- Sala 3D: carga, cámara activa, tocar el piso lleva al visitante al punto (2, −2) y tocar un panel
  abre su ficha. Correcto.
- A 320 px ninguna página se desborda de lado, y todos los controles miden 44 px o más.
- El build bajo subruta (`BASE_PATH=/museo-tich/`) no deja rutas absolutas sueltas ni recursos
  faltantes.

### Verificador de Taste (`consistency.mjs`), estado final

Cada fila cuenta las reglas en PASS, WARN y FAIL de las 145 que revisa, y los hallazgos FAIL por ancho.

| Página | Reglas PASS / WARN / FAIL | Hallazgos FAIL por ancho (1440 · 1024 · 768 · 390) |
|---|---|---|
| Portada | 132 / 6 / 7 | 12 · 1 · 14 · 12 |
| Recepción | 125 / 9 / 11 | 26 · 5 · 24 · 24 |
| Sala 01 | 125 / 6 / 14 | 26 · 6 · 23 · 23 |
| Sala 02 (modelo de las salas en preparación) | 129 / 6 / 10 | 24 · 4 · 23 · 23 |

Las cifras son del pase completo anterior al último ajuste del pie y del contenedor. La compuerta
de la portada (abajo) se ejecutó después.

Antes de esta revisión, la portada tenía 14 reglas en FAIL y 81 hallazgos. Ahora tiene 7 reglas en
FAIL y en 1024 queda un solo hallazgo.

**Lo que queda en FAIL y por qué no se forzó** (son las excepciones declaradas en DESIGN.md):

- `copy-headline`, `copy-fact`, `copy-headings`, `cta`: piden un título comercial que nombre "qué se
  vende y a quién", y llamadas a la acción en cada sección. El museo conserva el lema institucional
  y los nombres de los pilares (Voces, Lecturas, Experiencias).
- `no-visual`, `text-only`: piden una fotografía en cada sección. El brief prohíbe las fotos de
  banco, y aún no hay material propio autorizado.
- `section-height`, `one-section`, `hero-screen`, `hero-fill`, `section-air`, `container-edges` (en
  la cabecera y el pie): el kit de Taste asume una barra de navegación fija sobre el contenido, un
  pie de pantalla completa y cabeceras que llenan la primera pantalla. En el museo la cabecera está
  en el flujo, y la sala 3D debe verse en la primera pantalla sin tener que bajar.

No se editó ningún archivo del kit ni se ocultó nada al verificador.

### Compuerta final de Taste (`gate.mjs`) sobre la portada

Resultado: **`GATE: OPEN 11`**. Se usaron las tres rondas. Entre rondas se corrigieron el pie (ahora
en la retícula de 12 columnas), el contenedor (`.wrap`) y el marcado de la cabecera y del texto de
portada. La revisión de textos (`copy-lint`) no encontró frases de relleno ni muletillas.

Excepciones registradas en `.taste-skill/waivers.json` (archivo local, no versionado):

| Regla | Dónde | Razón |
|---|---|---|
| copy-headline | título de portada | El brief pide conservar el lema «Una historia que merece ser contada». |
| copy-fact | título de portada | El dato (Villavicencio, Meta) está en la entrada bajo el título. |
| copy-headings | Voces · Lecturas · Experiencias | Son los nombres institucionales de los pilares del museo original. |
| no-visual | sección «De lectores a creadores» | No hay fotos propias autorizadas y el brief prohíbe las de banco. |
| moment-none | la página | El momento con autoría es la bienvenida audiovisual; no se añaden efectos gratuitos. |

Quedan abiertas 11: `hero-screen`, `section-height`, `one-section`, `screen-short`, `screen-height`,
`sparse`, `neighbour` y `container-edges` (pie). Todas derivan del ritmo "una sección = una pantalla
exacta" con cabecera fija y pie de pantalla completa, que el museo no adopta.

## Lo que no se verificó

- Teléfonos físicos y Safari en iOS: voz del sistema, audio tras un toque y gestos táctiles en la
  sala 3D. Las pruebas táctiles se hicieron en vista emulada.
- Rendimiento de la sala 3D en un teléfono de gama media (requiere grabar con las herramientas del
  navegador en el dispositivo).
- Lectores de pantalla reales: los nombres accesibles y el orden de los títulos sí se revisaron.
- La voz de la bienvenida depende del dispositivo del visitante. Si no hay voz en español, la
  bienvenida sigue con subtítulos y música y lo explica en pantalla.
