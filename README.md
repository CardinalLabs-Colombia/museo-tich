# Tich School Crea · Museo digital

Museo digital estático de Tich School (Villavicencio, Meta). Está construido con Astro y no tiene
backend ni depende de créditos de terceros. El repositorio es a la vez el museo y su archivo: cada
sala es un Markdown, cada pieza autorizada queda con sus metadatos y su huella SHA-256, y el build
produce una carpeta `dist/` que cualquier servidor estático puede publicar tal cual.

- **Portada** (`/`): bienvenida audiovisual con narración en español (voz del navegador),
  subtítulos sincronizados y música original generada en el navegador. "Entrar en silencio" va
  directo a la recepción.
- **Recepción** (`/museo/`): anfitriones digitales (J.L. Santoz con su saludo grabado, Sofía con la
  voz del navegador) y el directorio de las seis salas.
- **Sala 01** (`/museo/de-lectores-a-creadores-2026/`): museo 3D navegable en A-Frame, con cinco
  espacios conectados: vestíbulo, galería central con nichos, sala de creaciones visuales, sala
  audiovisual y patio de lectura. Tiene los tres pasos del Plan Lector y un retrato enmarcado por
  cada obra de estudiante, que abre su ficha con el enlace a la obra.
- **Cápsula del Tiempo** (`/museo/capsula-del-tiempo-2026/`): 28 obras en galería y en un recorrido 3D
  de cuatro espacios. Al entrar suena una música de fondo original, que se puede pausar.
- **Salas 02 a 05**: ambientes 3D visitables con "Exposición en preparación" y su portada.
- **Créditos y licencias** (`/creditos/`) y página de error 404.

Las decisiones de diseño están en [DESIGN.md](DESIGN.md), y la verificación con capturas en
[DISENO-Y-VERIFICACION.md](DISENO-Y-VERIFICACION.md).

## Probar en el equipo

Requiere Node.js 24.19.0 y npm 11.17.0.

```sh
npm ci
npm run dev       # servidor de desarrollo
npm run build     # genera dist/
npm run preview   # sirve dist/ en http://127.0.0.1:4321
```

Usa siempre un servidor: abrir los HTML con `file://` no reproduce las rutas del sitio ni carga la
sala 3D.

**Modo kiosco.** Para una pantalla del colegio o un proyector, abre la Sala 01 con `?kiosco` al
final de la dirección (`/museo/de-lectores-a-creadores-2026/?kiosco`): se muestra solo la sala 3D a
pantalla completa. Los enlaces "Explorar el recorrido 3D" usan `#recorrido` y entran a la sala
directamente.

## Publicar gratis

### GitHub Pages (recomendado)

El flujo `.github/workflows/deploy.yml` construye y publica en cada cambio de `main`.

1. Crea un repositorio en GitHub (público, para usar Pages en el plan gratuito) y sube este proyecto
   a la rama `main`, incluido `package-lock.json`.
2. En **Settings → Pages**, en *Source*, elige **GitHub Actions**.
3. Sube un cambio a `main` o ejecuta el flujo **Publicar museo** desde la pestaña *Actions*.
4. El museo queda en `https://<usuario>.github.io/<repositorio>/`.

El flujo calcula solo la URL y la subruta. Para un dominio propio o un repositorio
`<usuario>.github.io`, define en **Settings → Secrets and variables → Actions → Variables**:
`SITE_URL` (por ejemplo `https://museo.ejemplo.edu.co`) y `BASE_PATH` como `/`.

### Netlify o Cloudflare Pages (respaldo)

Conecta el repositorio y configura:

| Campo | Valor |
|---|---|
| Comando de instalación | `npm ci` |
| Comando de build | `npm run build` |
| Carpeta de salida | `dist` |
| Variables | `BASE_PATH=/` y `SITE_URL=<la URL pública>` |

### Cualquier servidor estático

Copia el contenido de `dist/` a la carpeta pública. Si el museo va en una subcarpeta, compila con esa
subruta. En PowerShell:

```powershell
$env:SITE_URL = "https://usuario.github.io"; $env:BASE_PATH = "/nombre-repositorio/"; npm run build
```

Las direcciones del museo anterior en Lovable (`/museo/...`) se conservan con los mismos nombres.
Solo cambia el dominio, y la redirección desde Lovable solo puede hacerse en ese servicio.

## Llenar las salas

### Cambiar textos de una sala

Cada sala es un archivo en `src/content/salas/` con este encabezado:

```yaml
numero: 3
slug: voces-y-relatos          # no lo cambies: es la dirección pública
titulo: "Voces y relatos"
calendario: "Ambos calendarios"
resumen: "Podcasts, entrevistas y narraciones."
estado: preparacion            # activa | preparacion
acento: verde                  # amarillo | rojo | verde | cielo | dorado
```

El texto bajo el encabezado es la descripción de la sala.

### Añadir una pieza 3D (.glb) a la colección o a la cápsula

1. Confirma la autorización institucional, los derechos y que no haya datos personales de menores
   en el archivo ni en sus metadatos.
2. Copia el `.glb` autocontenido (sin Draco/KTX2 ni referencias externas) y su imagen previa en
   `public/obras/`.
3. Agrega la ficha en `src/data/piezas.json`:

```json
{
  "sala": "capsula-del-tiempo-2026",
  "titulo": "Título autorizado",
  "descripcion": "Descripción institucional",
  "autoria": "Tich School",
  "fecha": "2026",
  "licencia": "https://ejemplo.org/licencia",
  "archivo": "obras/ejemplo.glb",
  "imagen": "obras/ejemplo.webp",
  "alternativa": "Descripción del modelo para lectores de pantalla",
  "autorizada": true
}
```

El build genera `catalogo.json` y `manifiesto-sha256.json` y **falla** si hay archivos en
`public/obras/` sin una ficha autorizada. Así, nada se publica por accidente. Los datos de ejemplo
deben sustituirse por información comprobada. No guardes documentos de autorización en el
repositorio público.

### El museo de la Sala 01

`public/scripts/sala01.js` define la planta y construye los cinco espacios. El visitante entra por
el sur.

- **Vestíbulo:** ventanales, el título y los pasos 1 y 2 del Plan Lector.
- **Galería central:** lucernario y cuatro nichos de color, uno por cada categoría con pocas obras
  (Relatos y testimonios, Reflexiones de lectura, Narraciones sonoras y Experiencias interactivas).
- **Sala oeste:** las creaciones visuales, bajo lucernarios.
- **Sala este:** la sala audiovisual, en penumbra, con pantalla y luz de obra.
- **Patio de lectura:** árbol, pérgolas y el paso 3.

Las obras se cuelgan según su categoría en `src/data/obras-sala01.json`. Si cambia la cantidad de
obras de una categoría, se reparten solas en el tramo de muro que les corresponde.

**Caminar.** Se camina tocando el piso, y las rutas atraviesan las puertas. El selector «Ir a»
lleva a cada espacio y orienta la vista. Los botones y el teclado se deslizan a lo largo de los
muros.

**Texturas.** La madera, el yeso, la piedra y la alfombra se calculan en el navegador con ruido de
semilla fija y mapa de relieve: 1024 px en computador y 512 px en celular. No se descarga ninguna
imagen de terceros.

**Luz y rendimiento.**
- El renderizado usa el tono «neutral» y un entorno reflejado generado en el momento.
- Al cargar, las piezas fijas que comparten material se funden en una sola malla, y la escena pasa
  de unas 830 piezas a 270 dibujables.

Ver [Obras de estudiantes en la Sala 01](#obras-de-estudiantes-en-la-sala-01).

## Licencias y procedencia

- Astro 7.4.13 (MIT), A-Frame 1.8.0 (MIT, copia local en `public/vendor/`) y model-viewer 4.4.0
  (Apache-2.0). Los textos de licencia se publican en `/licencias/`.
- Fraunces y Manrope, alojadas en el propio sitio (SIL Open Font License 1.1).
- Emblema y afiche: recursos institucionales de Tich School, sin licencia abierta.
- Saludo de J.L. Santoz (`public/recursos/jl-santoz.mp3`): voz sintética generada con ElevenLabs
  (modelo eleven_v4, voz de catálogo «Fernando Martínez») desde la cuenta del proyecto. Se normalizó a
  −16 LUFS y se comprimió a 64 kbps mono. El plan gratuito de ElevenLabs pide atribución: está en
  `/creditos/`.
- La música de bienvenida es una composición generativa original que se produce en el navegador.
  La narración y la voz de Sofía usan la síntesis de voz del dispositivo del visitante.

La lista completa está en la página `/creditos/` del sitio.

### Ambientes 3D

Las seis salas tienen un recorrido local en A-Frame, cada una como un museo pequeño de varios espacios. Los ambientes, sus espacios («Ir a»), su texto introductorio y sus fichas de consulta se editan en `src/data/ambientes.mjs`. Cada sala tiene su planta en `public/scripts/salaNN.js` (zonas, puertas, destinos y construcción), sobre las piezas comunes de `public/scripts/museo-base.js`. Los controles, el paisaje y el movimiento están en `public/scripts/recorrido.js`. Las vistas de entrada son capturas de los recorridos reales. A-Frame se carga al iniciar la visita. Las fichas HTML se pueden leer sin WebGL.

Los paisajes se dibujan localmente con geometría sencilla y texturas generadas en el navegador. Las rutas pasan por las puertas y rodean los muebles. Con `?kiosco&espacio=<id>` la sala se abre a pantalla completa en uno de sus espacios (pantallas del colegio y capturas).

| Sala | Espacios | Planta |
| --- | --- | --- |
| 01 · De lectores a creadores | vestíbulo, galería con nichos, sala visual, sala audiovisual, patio | `sala01.js` |
| 02 · Revista escolar | vestíbulo con la portada de la revista, pabellón de vidrio con mesas de consulta, galería de páginas destacadas, jardín de lectura | `sala02.js` |
| 03 · Voces y relatos | claro con pérgola, estudio con tres cabinas de escucha, círculo de relatos | `sala03.js` |
| 04 · Tich en noticias | vestíbulo con periódico mural, sala de redacción con tablero de titulares, estudio de transmisión | `sala04.js` |
| 05 · Colección destacada | logia de columnas, galería de los dos calendarios, terraza del atardecer | `sala05.js` |
| 06 · Cápsula del tiempo | antecámara, galería abovedada, archivo de memoria, observatorio | `sala06.js` |

En las salas 02 a 05, un tótem muestra la portada que entregó el colegio y abre la ficha de la sala. Mientras llega el material, las obras son marcos, vitrinas y pedestales reservados; cada uno abre la ficha de su estación.

El catálogo aportado contiene 38 fichas de la Sala 01. El documento fuente y la planilla se mantienen fuera del repositorio. Al repositorio solo llegan, con el conversor, los datos y retratos de las obras autorizadas (ver la sección siguiente). El estado de preparación de las demás salas corresponde al contenido de sus exposiciones.

## Obras de estudiantes en la Sala 01

El colegio cuenta con las autorizaciones firmadas por las familias (confirmado el 28 de noviembre de
2026). Cada obra autorizada se publica con título, curso, categoría, reseña y enlace. El nombre y el
retrato del estudiante aparecen solo cuando la planilla marca esa autorización.

1. El colegio diligencia la planilla de autorizaciones (`Planilla-autorizaciones-Sala01.xlsx`). La
   planilla y el catálogo (`.docx`) contienen datos de menores y **se guardan fuera de este
   repositorio**: `.gitignore` bloquea `.xlsx`, `.xls`, `.csv` y `.docx`.
2. Desde la carpeta del museo:

   ```powershell
   python herramientas/planilla_a_obras.py "C:\ruta\Planilla-autorizaciones-Sala01.xlsx" --catalogo "C:\ruta\Catalogo.docx" --imagenes "C:\ruta\Imagenes de apoyo Sala 01"
   npm run build
   ```

   El script copia a `src/data/obras-sala01.json` solo las filas con «Sí» en publicar. Agrega el
   nombre solo con «Sí» en mostrar el nombre, y el retrato solo con «Sí» en publicar el retrato.
   Los retratos salen del catálogo, recortados a 3:4, en WebP sin metadatos y con nombres de archivo
   sin datos personales (`public/retratos/obra-05-320.webp` y `-480.webp`). Si una autorización se
   retira, el script borra ese retrato. Las fichas sin retrato en el catálogo toman una imagen
   representativa de la obra de la carpeta `--imagenes` (archivos que empiezan por `S01-NN`), que
   se muestra completa, sin recorte. Requiere Python con `openpyxl` y `Pillow`.
3. El build (`scripts/archivo.mjs`) se detiene ante una obra sin autorización, un nombre o un
   retrato sin permiso, un archivo de `public/retratos/` que no pertenezca a una obra autorizada, un
   campo no previsto, una categoría desconocida, un enlace sin `https://` o una reseña de más de 300
   caracteres. Los retratos entran en `manifiesto-sha256.json`.

La Sala 01 muestra «Obras de la sala» agrupadas por categoría, con el retrato, el nombre, el título,
el curso, la reseña y el enlace. En el museo 3D, cada obra es un cuadro en el espacio de su
categoría: al tocar el retrato o su cartela se abre la ficha con el botón para ver la obra. Las obras sin enlace
muestran «Enlace por confirmar», y las que no tienen retrato, el emblema del colegio. Los metadatos
schema.org describen las obras con autoría institucional, sin nombres ni retratos.

## Cápsula del Tiempo

La Cápsula (`/museo/capsula-del-tiempo-2026/`) muestra las 28 obras del inventario de J.L. Santos
(corte del 28 de noviembre de 2026): 19 de la carga inicial y 9 de Calendario A. Cada obra enlaza
a su original en Drive, Canva, YouTube, Genially o Spotify; los originales no se copian al sitio.

```powershell
python herramientas/capsula_a_obras.py "C:\ruta\03_Capsula_del_Tiempo.csv" --raiz "C:\ruta\Capsula del Tiempo" --confirmo-autorizaciones
npm run build
```

El inventario no trae columnas de autorización, así que el script solo corre con
`--confirmo-autorizaciones`. Escribe `src/data/obras-capsula.json` y las imágenes en
`public/capsula/`: los retratos se recortan a 3:4, y las portadas de Calendario A y las tarjetas de
título se muestran completas. Los títulos que el inventario marca como provisionales aparecen con
«(título provisional)». El build valida esta lista con las mismas reglas que la de la Sala 01. En
la sala 3D, las obras cuelgan en los muros laterales cerca de la entrada, junto a los anaqueles del
archivo.

## Portadas, bienvenida y anfitriones

- **Portadas de las salas** (`public/recursos/portadas/`): recursos institucionales entregados con el
  paquete de migración, en la cabecera de cada sala, en el directorio de la recepción y en el tótem
  de entrada de cada sala 3D. La portada actual de la Sala 01 es también la imagen clicable de la
  recepción y de la portada del sitio. La Sala 02 muestra el logotipo de la revista
  «Letras en Movimiento».
- **Bienvenida de la Sala 01** (`public/recursos/audio/bienvenida-sala01.mp3`): grabación editada por
  J.L. Santos, recomprimida a 96 kbps. Se escucha con el reproductor del navegador, con
  reproducción, pausa y avance. Empieza a sonar cuando el visitante entra a la sala 3D, porque esa
  acción es su clic, y nunca al cargar la página. Se pausa con «Pausar bienvenida» en los controles,
  al salir del recorrido o al cambiar de pestaña. Si el navegador bloquea el sonido, el botón queda
  como «Escuchar bienvenida».
- **Conoce a tus anfitriones** (recepción): avatares 3D de J.L. Santoz y Sofía
  (`public/anfitriones/*.glb`, 13 y 19 MB). Se ve una imagen fija y el modelo solo se descarga con
  «Ver en 3D». Los modelos llegaron en pose de «T» y sin animaciones; `herramientas/animar_anfitriones.py`
  les da una postura relajada y dos animaciones en bucle, generadas por cálculo:
  - «Reposo»: respiración, miradas lentas y parpadeo.
  - «Hablando»: boca, cejas y gestos de manos, mientras suena el saludo del anfitrión.

  Con movimiento reducido, el avatar queda quieto. El script parte de los GLB originales, guardados
  fuera del repositorio:

  ```powershell
  python herramientas/animar_anfitriones.py "..\Avatares originales\jl-santoz.glb" public/anfitriones/jl-santoz.glb --separacion 0.24 --semilla 7
  python herramientas/animar_anfitriones.py "..\Avatares originales\sofia.glb" public/anfitriones/sofia.glb --separacion 0.17 --semilla 11
  ```

  Las imágenes fijas (`*.webp`, 480 × 600) son capturas del modelo en esa postura. Las reseñas de
  trayectoria se agregarán cuando los anfitriones las aprueben.
- **Entrada y bienvenida de cada sala** (`src/content/salas/*.md`), según la guía de ambientación de
  J.L. Santos. Toda la imagen de entrada del recorrido es clicable.
  - `bienvenida`: texto breve que se muestra bajo el título de la sala.
  - `accionEntrada`: rótulo del botón de entrada. Si falta, dice «Entrar a la sala».
  - `recorridoExterno`: enlace a un recorrido externo, como ExhVerse. Solo se activa con la
    aprobación de Dirección; la Cápsula lo tiene preparado como comentario.
  - `edicion`: enlace a la edición autorizada de la revista. Muestra «Leer la revista» junto a la
    portada.

## La Cápsula del Tiempo en 3D y su música

`public/scripts/sala06.js` construye cuatro espacios sobre las piezas comunes de
`public/scripts/museo-base.js`, que también usa la Sala 01. Sigue la guía de J.L. Santos: paredes
claras, luz suave, módulos redondeados y obras agrupadas en nichos.

- **Antecámara circular:** la cápsula metálica sobre su pedestal con anillos de luz, un óculo al
  cielo nocturno, la cita «Esto somos hoy» y las tres estaciones de consulta.
- **Galería abovedada:** nervios de luz y cinco nichos curvos con los 15 retratos.
- **Archivo de memoria:** estanterías, mesa de consulta y las 4 tarjetas.
- **Observatorio de Calendario A:** cúpula de vidrio, piso estrellado, un globo de luz que gira y
  las 9 obras con sus portadas.

Las obras se reparten solas según su tipo de imagen y su calendario en
`src/data/obras-capsula.json`. La navegación admite zonas circulares, y las rutas rodean los
muebles por sus esquinas.

**Música de fondo** (`public/recursos/audio/capsula-ambiente.mp3`, 96 s en bucle, 1,3 MB): es una
composición ambiental original, calculada con numpy, sin grabaciones ni muestras de terceros.

```powershell
python herramientas/musica_capsula.py public/recursos/audio/capsula-ambiente.mp3
```

- Empieza con el clic de entrada al recorrido y sube en 2,5 s.
- Se reproduce con Web Audio, para que el bucle empalme sin silencio.
- Se pausa con «Pausar música», al salir o al cambiar de pestaña.

**Música de la Revista escolar** (`public/recursos/audio/revista-ambiente.mp3`, 91 s en bucle,
1,3 MB): pieza acústica original a 84 pulsos por minuto, con guitarra punteada, piano eléctrico,
bajo, percusión muy ligera y un motivo de vibráfono. Funciona igual que la de la Cápsula. La canción
que llegó con el paquete para esta sala es comercial y no tiene permiso de publicación, así que no
se usa; si el colegio consigue la licencia, basta con reemplazar el archivo.

```powershell
python herramientas/musica_revista.py public/recursos/audio/revista-ambiente.mp3
```
