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

## Revisión de los seis ambientes 3D (28 de noviembre de 2026)

Un segundo agente amplió el recorrido 3D a las seis salas, cada una con su propio ambiente
(`src/data/ambientes.mjs`). Esta pasada revisó ese trabajo y mejoró la apariencia sin tocar la
navegación, los límites de movimiento ni las fichas:

- **Materiales propios generados en el navegador**, con una semilla fija y sin descargar archivos:
  madera en tablas para la Sala 01, baldosa para la hemeroteca, deck para el estudio de escucha,
  terrazo para la redacción, losas de piedra para la terraza y parquet para el archivo. Los muebles
  tienen veta de madera, los muros de la Sala 01 acabado de yeso y el terreno exterior textura de
  pasto. Cada textura se genera una vez y se reutiliza.
- **Sombras de contacto** bajo mesas, bancas, pedestales, anaqueles y árboles.
- **Luz de cielo** (hemisférica) con un sol más bajo en las salas 02 a 06, para que los volúmenes se
  lean mejor. Neblina de distancia del color del horizonte y filtrado anisotrópico en los pisos.
- **Techos claros** en la Sala 01 y en la redacción, que antes se veían grises.
- Nuevas vistas de entrada de las seis salas, a partir de las escenas reales.
- Las capturas del segundo agente pasaron de PNG a JPEG (de 13 MB a 5 MB).

Verificación en el navegador integrado (Chromium, escritorio). En las seis salas: la sala carga
(entre 0,2 y 0,6 s con caché), la cámara del visitante está activa, «Avanzar» mueve 1,4 m, tocar
el piso lleva al punto indicado y las estaciones abren su ficha, sin errores en la consola. Cada
escena usa de 10 a 19 texturas y de 46 a 206 llamadas de dibujo. A 320 px ninguna página se
desborda y todos los controles miden 44 px o más.

Sin verificar: rendimiento en teléfonos de gama media y en Safari de iOS.

## Obras de estudiantes con retrato en la Sala 01 (28 de noviembre de 2026)

La coordinación del proyecto confirmó que el colegio tiene las autorizaciones firmadas por las
familias. Se publicaron las 38 obras del catálogo: 37 con nombre y 35 con retrato. La obra 2 va sin
nombre porque su autoría sigue por confirmar, y las fichas 2, 3 y 4 no traen retrato.

- **Sala 3D.** Los seis marcos por categoría se reemplazaron por dos muros corridos de 3 m, uno a
  cada lado, con un cuadro por obra a dos alturas. Cada cuadro tiene marco de madera oscura,
  paspartú claro, el retrato y una cartela con el nombre, el curso y la categoría. Tocar el retrato
  o la cartela abre la ficha: retrato, nombre, título, curso, categoría, reseña y el botón «Ver la
  obra en…». Sobre los muros queda una franja de ventanal con vista al cielo. En celular se usan los
  retratos de 240 × 320 px; en computador, los de 360 × 480 px.
- **Galería de la página.** Cartela de museo bajo cada retrato: nombre, título en cursiva, curso,
  reseña y enlace. Cuatro columnas a 1440 px, tres a 1024, dos a 768 y una lista con miniatura en
  celular.
- **Datos.** Los retratos se extraen del catálogo con el conversor. Se recortan a 3:4, se guardan en
  WebP sin metadatos y con nombres de archivo sin datos personales, y entran al manifiesto SHA-256.
  Las obras sin título en el catálogo aparecen como «Sin título», y las que no tienen enlace, con
  «Enlace por confirmar».

Verificación en el navegador integrado: la sala carga en unos 2,5 s con caché, y los 38 cuadros
abren su ficha con el retrato y el enlace correctos. En celular emulado, la sala usa los retratos
pequeños. La galería no se desborda a 1440, 1024, 768 ni 375 px, y todos sus controles miden 44 px o
más. El build rechazó un retrato sin autorización y un archivo de retrato huérfano. Se comprobaron
los seis enlaces de YouTube (todos responden) y el tipo de los archivos de Drive.

Sin verificar: rendimiento de la sala con 38 retratos en un teléfono de gama media.

## Paquete de migración de J.L. Santos (28 de noviembre de 2026, noche)

Se revisó el paquete `recursoos completo` (5 ZIP, 231 MB; el quinto repite los otros cuatro y
agrega las portadas de sala, una canción y una presentación). Se integró lo confirmado:

- **Sala 01.** Correcciones del inventario: nombre y título de la obra 2, enlaces de las obras 3, 25
  y 36, nombre corregido de la 25 y siete cursos. Las fichas 2, 3 y 4 ya no muestran el emblema:
  usan la imagen representativa de la obra (dos fotogramas de video y la tarjeta de la Cápsula para
  la obra de Yade Medina), completa y sin recorte. Las 38 obras tienen nombre, imagen y enlace.
- **Cápsula del Tiempo.** Pasa a sala abierta con sus 28 obras, en galería y en el archivo 3D (dos
  anaqueles por lado al frente y las obras en los muros laterales, cerca de la entrada). Los
  retratos son de estudiantes ya publicados en la Sala 01; las 9 obras de Calendario A usan su
  portada ilustrada, y cuatro registros, su tarjeta de título.
- **Portadas** institucionales en la cabecera de cada sala; la Sala 02 muestra el logotipo de la
  revista «Letras en Movimiento» y sigue en preparación.
- **Bienvenida de la Sala 01** con el reproductor del navegador (reproducir, pausa, avance). No
  arranca sola.
- **Conoce a tus anfitriones**: imagen fija de cada avatar (render de busto hecho con model-viewer)
  y el modelo 3D a pedido.

No se publicó:

- La canción «So Tender» de Say Sue Me, propuesta para la Sala 02: es música comercial con
  derechos de autor.
- La presentación de Jhonar David Rodríguez González (11B): no está en el inventario de la Cápsula
  y no tiene título, reseña ni enlace.
- Los enlaces a ExhVerse y los textos de bienvenida propuestos: el paquete los deja sujetos a la
  decisión de J.L. Santos y Dirección.
- Los PDF originales de Calendario A: se enlazan en Drive, como pide el paquete.

Los avatares van con su tamaño original porque no se pudo usar la herramienta de optimización
(gltf-transform); solo se descargan con «Ver en 3D».

Verificación en el navegador integrado: las 38 fichas de la Sala 01 y las 28 de la Cápsula abren
con su imagen, su nombre y su enlace, sin errores en la consola. El avatar de J.L. Santoz carga en
menos de 1 s en local. Recepción, Sala 01, Cápsula, Sala 02 y Créditos no se desbordan a 1440,
1024, 768 ni 375 px, y todos sus controles miden 44 px o más. Se rehicieron las vistas de entrada
de la Sala 01 y de la Cápsula a partir de las escenas reales.

Sin verificar: carga de los avatares por la red del colegio y en teléfonos reales, y el contenido
sonoro de la bienvenida (es una pista estéreo continua de 5 minutos: conviene confirmar que no
incluye música de terceros).

## Indicaciones de J.L. Santos por sala (29 de noviembre de 2026)

La nueva descarga de la «Entrega de migración · Juan Manuel» trae los mismos 12 archivos que el
paquete integrado la noche anterior: mismos tamaños y mismas sumas CRC. No hay audios ni recursos
nuevos. Se repasaron sus guías (`00_Leeme_primero`, `00_Informe_para_Juan_Manuel`,
`05_Ambientacion_y_controles` y `06_Integracion_de_repositorios_y_recursos`) contra el sitio y se
implementó lo que faltaba:

- **Imagen de entrada clicable.** En cada sala, toda la imagen del recorrido abre la sala 3D. El
  botón dice «Entrar a la sala», «Conocer la revista» (Sala 02) o «Abrir la cápsula». En recepción,
  la imagen de la Sala 01 lleva el rótulo «Entrar a la sala» y abre el recorrido directamente.
- **«Ver las obras» y «Volver a recepción»**, juntos sobre el recorrido. En recepción se añadió
  «Ver las obras» junto a «Visitar la sala».
- **Textos de bienvenida** propuestos por J.L. Santos para la Sala 01, la Revista y la Cápsula, bajo
  el título de cada sala.
- **«Conoce a tus anfitriones»** como enlace en el bloque de bienvenida de la recepción.
- **Preparado, sin activar:** el enlace a la Cápsula en ExhVerse, que espera la aprobación de
  Dirección, y «Leer la revista», que espera la edición de la profesora Sofía. Ambos se probaron en
  un build temporal y se dejaron apagados.

Ya estaban hechos: fichas con autor, curso, título, reseña y «Ver la obra» en otra pestaña; botón
visible para cerrar la ficha sin perder el punto del recorrido; bienvenida de audio con controles y
sin reproducción automática; imagen fija del avatar mientras carga el modelo; reseñas de 300
caracteres o menos.

Verificación en el navegador integrado: recepción, Sala 01, Revista y Cápsula sin desbordes a 1440,
1024, 768 y 390 px, y con todos sus controles de 44 px o más. La imagen de la Cápsula abre la sala 3D
con un clic y con Enter desde el botón; «Salir» devuelve el foco al botón. Sin errores en la consola.

## Bienvenida sonora dentro de la sala 3D (29 de noviembre de 2026)

A pedido del equipo, la bienvenida de J.L. Santoz en la Sala 01 empieza a sonar cuando el visitante
entra al recorrido, sea con «Entrar a la sala», con un clic en la imagen o desde la imagen de la
recepción. Nunca suena al cargar la página.

- Usa el mismo reproductor de la cabecera, así que no hay dos audios.
- Los controles del recorrido tienen el botón «Pausar bienvenida» / «Escuchar bienvenida».
- Se pausa al salir del recorrido y al cambiar de pestaña, por ejemplo al abrir una obra. Al volver
  a entrar sigue desde donde iba.
- `play()` se llama dentro del clic y antes de cualquier espera, como exige Safari en iPhone. Si el
  navegador lo bloquea, el botón queda como «Escuchar bienvenida».

Se verificó en el navegador integrado:

- El audio suena al entrar y también al llegar desde la recepción con `#recorrido`.
- Pausar, reanudar, salir y volver a entrar funcionan. La pausa al ocultar la pestaña se probó
  simulando el evento.
- Los ocho controles miden 44 px y no hay desbordes a 1440, 1024, 768 ni 390 px.
- La Cápsula no muestra el botón, porque no tiene audio.

Sin verificar: Safari en iPhone y Android real.

## Anfitriones con postura natural y animación (29 de noviembre de 2026)

Los avatares de J.L. Santoz y Sofía (Avaturn: esqueleto tipo Mixamo y 51 gestos faciales ARKit)
llegaron en pose de «T» y sin animaciones. `herramientas/animar_anfitriones.py` (Python con numpy) les
da una postura relajada:

- Baja los brazos, separados del cuerpo 0,24 en J.L. por la chaqueta y 0,17 en Sofía.
- Dobla los codos 16° y curva levemente los dedos.

También añade dos animaciones de 8 s en bucle, calculadas sin capturas de movimiento de terceros:

- «Reposo»: respiración en la columna y los hombros, balanceo leve, miradas lentas, cuatro parpadeos
  y una sonrisa suave.
- «Hablando»: lo mismo, más sílabas de mandíbula y labios, cejas, asentimientos y gestos de
  antebrazo.

En la recepción, el modelo reproduce «Reposo». Mientras el botón «Escuchar» de ese anfitrión está
activo, pasa a «Hablando» con una transición de 400 ms. Con `prefers-reduced-motion` no se anima.

Las mallas, texturas y materiales no cambian: cada archivo crece unos 250 KB. Se rehicieron las
imágenes fijas con la nueva postura. El botón «Ver en 3D» ya no parte su texto en dos líneas.

Verificación en el navegador integrado:

- Los dos modelos cargan con sus animaciones.
- J.L. pasa de «Reposo» a «Hablando» al pulsar «Escuchar a J.L.» y vuelve al terminar el audio.
- En primer plano se ven el parpadeo y el movimiento de boca.
- Recepción sin desbordes a 1440, 1024, 768 y 390 px, con botones de 44 px.

Sin verificar: rendimiento de la animación en un celular de gama media real.

## Saludo de J.L. con ElevenLabs (29 de noviembre de 2026)

El saludo anterior de J.L. Santoz era una voz Piper muy robótica, de 4,9 s. Se reemplazó por una voz
generada con el conector de ElevenLabs de la cuenta del proyecto, en plan gratuito.

- **Generación:** modelo eleven_v4 y voz de catálogo «Fernando Martínez», hombre adulto con acento
  latinoamericano. No es un clon de la voz de JL. Se generaron dos tomas por 338 créditos de los
  10 000 mensuales.
- **Toma elegida:** la segunda. La transcripción de ElevenLabs (Scribe) coincide palabra por palabra
  con el texto y muestra pausas naturales.
- **Archivo:** se normalizó a −16 LUFS con pico de −1,7 dBFS, se le quitaron los metadatos y se
  comprimió a 64 kbps mono. Pesa 86 KB y dura 10,6 s.
- **Sitio:** la frase junto al avatar coincide con el audio. Mientras suena, el avatar usa la
  animación «Hablando». La atribución a ElevenLabs que exige el plan gratuito va en Créditos.

Pendiente: que J.L. Santos apruebe la voz y el texto.

## Sala 01 ampliada a un museo de cinco espacios (29 de noviembre de 2026)

La Sala 01 era una caja de 12 × 14 m con los 38 retratos en dos muros. Ahora es un edificio de unos
32 × 31 m con cinco espacios, que sigue la guía de J.L. Santos: paso central despejado y ensanches
para separar grupos de obras.

- **Vestíbulo (12 × 7 m):** ventanales al jardín, techo de listones, el título sobre la puerta y
  los pasos 1 y 2 del Plan Lector.
- **Galería central (8 × 14 m, 4,8 m de alto):** lucernario, vigas, alfombra y cuatro nichos de
  color, uno por cada categoría con pocas obras. Los rótulos sobre los vanos llevan a las salas
  laterales y al patio.
- **Sala de creaciones visuales (10 × 11 m, 20 obras):** clara, con dos lucernarios, una ventana
  alta y bancas.
- **Sala audiovisual (10 × 11 m, 11 obras):** en penumbra, con pantalla de título, luz sobre cada
  obra y bancas con pasillo central. Por fuera se ve como el resto del edificio.
- **Patio de lectura (16 × 10 m):** árbol, pérgolas, jardineras, mesa de lectura y el paso 3,
  «Compartir para construir memoria».

**Cómo se camina:**
- Las zonas de paso y las puertas son rectángulos.
- Tocar el piso calcula una ruta por las puertas, con búsqueda en anchura sobre las zonas.
- «Ir a» camina a cada espacio y gira la vista.
- Los botones y el teclado se deslizan a lo largo de los muros.

**Materiales:**
- Roble, yeso, piedra y alfombra se calculan con ruido periódico y mapa de relieve, sin imágenes de
  terceros.
- El tono «neutral» y un entorno reflejado generado en el navegador dan brillo creíble.

**Rendimiento:**
- Las piezas fijas con el mismo material se funden al cargar: de unas 830 mallas a 270.
- En celular, las texturas son de 512 px.

**Verificación en el navegador integrado:**
- Recorrí los cinco espacios.
- «Ir a» llevó del vestíbulo a la sala audiovisual por las puertas y terminó mirando la pantalla.
- La ruta de un toque se comprobó punto por punto.
- Las 38 obras abren su ficha y el paso 3 abre la suya.
- La Cápsula y Voces y relatos siguen cargando sin errores.
- Recepción y Sala 01 no se desbordan a 1440, 1024, 768 ni 390 px.
- Los controles miden 44 px, también el selector «Ir a» en celular.
- Se rehízo la vista de entrada (`sala01-vista*.webp`) con la escena nueva.

**Sin verificar:**
- La caminata por toque con el panel visible: el panel del navegador estaba oculto y no corrían
  los cuadros de animación.
- La fluidez en celulares reales de gama media.

## Cápsula del Tiempo en cuatro espacios y con música (29 de noviembre de 2026)

La Cápsula era un archivo rectangular de 11 × 13 m. Ahora es un recorrido de unos 18 × 40 m bajo el
cielo nocturno, con el lenguaje de la guía de J.L. Santos: paredes claras, luz suave, módulos
redondeados y nichos.

- **Antecámara circular (radio de 6 m):** cápsula plateada con aros dorados y anillo de luz, óculo
  abierto a las estrellas, cita de J.L. Santos y tres estaciones de consulta con textos nuevos.
- **Galería abovedada (7 × 15,5 m):** bóveda rebajada con nervios de luz, líneas de luz en el piso y
  cinco nichos semicirculares de color pastel, con tres retratos cada uno.
- **Archivo de memoria (8 × 7,4 m):** madera, estanterías con cajas, mesa de consulta con lámparas y
  las 4 tarjetas.
- **Observatorio (radio de 6 m):** cúpula de vidrio con meridianos, ventanal al lago, piso de terrazo
  oscuro con lascas claras, globo de alambre que gira (se queda quieto con movimiento reducido) y
  las 9 obras de Calendario A.

**Piezas comunes y navegación:**
- Se separó `museo-base.js` de la Sala 01: texturas, muros, cuadros, fusión de mallas y entorno
  reflejado.
- La navegación admite zonas circulares.
- Las rutas rodean los muebles por una o dos esquinas. Comprobado: de la entrada a la galería
  rodea la cápsula; al archivo, rodea la mesa; en el observatorio, rodea el globo.

**Música:** composición ambiental original de 96 s en bucle, a 80 pulsos por minuto
(`herramientas/musica_capsula.py`, solo numpy y ffmpeg).
- Lleva colchón de sintetizador que se abre y se cierra, bajo, arpegio con eco de lado a lado,
  campanas de frecuencia modulada y soplos de aire.
- Reverberación y ecos son circulares, para que el final empalme con el comienzo.
- Nivel de fondo: −21,5 LUFS, con picos de −10 dBFS.
- Suena con Web Audio desde el clic de entrada, con «Pausar música» en los controles.

**Verificación en el navegador integrado:**
- Las 28 obras y las estaciones abren su ficha.
- «Ir a» tiene los cuatro espacios.
- La música arranca al entrar, se pausa, se reanuda y se detiene al salir.
- La escena tiene 187 mallas visibles tras la fusión.
- La Sala 01 sigue igual tras separar las piezas comunes: 270 mallas y 38 obras.
- Se rehízo la vista de entrada (`sala06-vista*.webp`).

**Sin verificar:**
- Cómo suena la música: la evalué por espectrograma y niveles, no la escuché. Conviene que alguien
  del colegio la apruebe.
- La fluidez en celulares reales.

## Salas 02 a 05 en varios espacios, portada actual de la Sala 01 y revista de la Sala 02 (29 de noviembre de 2026, noche)

**Pedido:** llevar a las demás salas las mejoras de la Sala 01 y la Cápsula, y corregir dos faltas
señaladas por el cliente: la revista de la Sala 2 y la portada actual de la Sala 1 («dejó la
antigua»).

**Material revisado:** la «Entrega de migración · Juan Manuel» y su carpeta de Drive, sin cambios
desde el 28. Para la Sala 02 solo hay el logotipo de «Letras en Movimiento» y una canción comercial;
el PDF o enlace de la edición sigue pendiente de la profesora Sofía.

**Portadas:**
- La recepción y la portada del sitio mostraban la vista 3D antigua de la Sala 01. Ahora muestran la
  portada actual que entregó el colegio, clicable, con «Entrar a la sala» en una franja debajo, para
  no tapar el diseño.
- El directorio de la recepción muestra la portada de cada sala; la de la Sala 02 es el logotipo de
  la revista.
- Cada sala 3D de la 02 a la 05 recibe al visitante con un tótem con su portada; al tocarlo se abre
  la ficha de la sala.
- La Sala 02 nombra la revista en su texto.

**Plantas nuevas** (`public/scripts/sala02.js` a `sala05.js`, sobre `museo-base.js`):
- **Sala 02, Hemeroteca:** vestíbulo con la portada destacada de la revista; pabellón de vidrio con
  techo a dos aguas, dos mesas de consulta con ejemplares, lámparas colgantes y revisteros; galería
  de páginas destacadas con seis marcos reservados; jardín de lectura con pérgola y estanque.
- **Sala 03, Estudio de escucha:** claro con pérgola; estudio de madera con listones acústicos, nubes
  de fieltro, tres cabinas curvas (pódcasts, entrevistas, narraciones) y una escultura de ondas que
  gira; círculo de relatos al aire libre con tres gradas de piedra.
- **Sala 04, Redacción:** vestíbulo con franja de titulares y periódico mural; redacción con cuatro
  islas de edición, tablero de titulares, reloj y ventanal a una plaza; estudio de transmisión con
  set, cámaras, barra de luces y aviso «Al aire».
- **Sala 05, Galería curatorial:** podio de piedra; logia de columnas; galería dividida por un muro
  central (Calendario A y B) con lucernarios y vitrinas; terraza del atardecer con baranda de vidrio y
  pedestales.
- El material que aún no llega se muestra como marcos, vitrinas y pedestales reservados, que abren la
  ficha de su estación.

**Piezas comunes y motor:**
- `museo-base.js` suma césped, muros curvos, tótem de portada, marcos reservados y setos; la Cápsula
  usa ahora esas mismas piezas.
- Se corrigió un ruido de textura cuyo período desbordaba la tabla y dejaba franjas negras en el
  césped.
- Las rutas rodean como un solo bloque los muebles que se tocan (una mesa con sus bancas). Antes, la
  ruta al jardín de la Sala 02 se atascaba.
- Se quitó de `recorrido.js` el ambiente rectangular anterior, que ya no usa ninguna sala: el script
  bajó de 1188 a unas 820 líneas.
- `?kiosco&espacio=<id>` abre la sala a pantalla completa en uno de sus espacios.

**Música de la Sala 02:** la canción entregada («So Tender», Say Sue Me) es comercial y no tiene
permiso de publicación. En su lugar va una pieza acústica original de 91 s en bucle
(`herramientas/musica_revista.py`): guitarra punteada, piano eléctrico, bajo, percusión ligera y un
motivo de vibráfono, a −21,3 LUFS, igual que la de la Cápsula. Se corrigió un error que la dejaba
sonar completa solo en la primera mitad del bucle.

**Verificación:**
- **Rutas:** una simulación en Node, con la misma lógica de `recorrido.js`, comprueba que desde la
  entrada y desde cada espacio se llega a todos los demás en las seis salas.
- **Capturas 3D** sin interfaz de los 13 espacios nuevos, de las entradas de las salas 1 y 6, y en
  390 px. Sirvieron para corregir encuadres, el tótem que tapaba la entrada, árboles delante del
  panel del círculo de relatos y el estudio de televisión, que estaba muy oscuro.
- **Consola:** las seis salas cargan sin errores de JavaScript.
- **Navegador integrado:** el tótem y los marcos reservados abren su ficha; la música de la Sala 02
  arranca con el clic, se pausa, se reanuda y se detiene al salir.
- **Mallas tras la fusión:** de 134 a 145 por sala, frente a 270 en la Sala 01.
- **Páginas:** inicio, recepción, las seis salas y créditos, en 1440, 1024, 768 y 390 px, sin
  desborde horizontal. Las capturas de página completa se hicieron con el protocolo de Chrome, a
  ancho exacto.

**Sin verificar:**
- Cómo suena la música nueva: la evalué por niveles y bandas de frecuencia, no la escuché.
- La fluidez en celulares reales.
