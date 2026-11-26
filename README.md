# Tich School Crea · Museo digital

Museo estático construido con Astro. Las salas están en `src/content/salas/` y la Sala 01 ofrece un recorrido en A-Frame con alternativa HTML. La obra y el código se alojan en el propio repositorio.

La dirección visual, las versiones de las skills y los resultados de verificación se describen en [DISENO-Y-VERIFICACION.md](DISENO-Y-VERIFICACION.md). Las capturas de las ocho páginas están en `capturas-verificacion/final/`.

## Probar en el equipo

Instala Node.js 24.19.0 y npm 11.17.0 y ejecuta:

```sh
npm ci
npm run dev
```

Abre la dirección local que muestra Astro. Para generar y revisar el sitio final:

```sh
npm run build
npm run preview
```

El resultado está en `dist/`. Utiliza un servidor HTTP estático para probarlo: abrir los HTML directamente con `file://` no reproduce las rutas del sitio.

## Publicar en GitHub Pages

1. Crea un repositorio público en GitHub y sube este proyecto en la rama `main` junto con `package-lock.json`.
2. En Settings → Pages selecciona **GitHub Actions** como origen.
3. En Settings → Secrets and variables → Actions → Variables, configura `SITE_URL` con el origen público, por ejemplo `https://usuario.github.io`. Para un repositorio de proyecto, configura `BASE_PATH` como `/nombre-repositorio/`. Para `usuario.github.io` o un dominio propio en raíz, configura `BASE_PATH` como `/`.
4. Sube un cambio a `main` o ejecuta el flujo «Publicar museo» desde Actions. Abre la URL que devuelve Pages y verifica directamente una sala.

Por defecto, el flujo usa el origen `https://<propietario>.github.io` y la base `/<nombre-del-repositorio>/`. Las variables permiten usar raíz o un dominio propio. Las rutas del dominio antiguo Lovable solo se pueden redirigir desde ese servicio.

Para construir bajo un prefijo desde PowerShell:

```powershell
$env:SITE_URL = "https://usuario.github.io"
$env:BASE_PATH = "/nombre-repositorio/"
npm run build
```

En Cloudflare Pages o Netlify configura instalación con `npm ci`, build con `npm run build`, directorio de salida `dist`, `BASE_PATH=/` y `SITE_URL` igual al origen público. El mismo build funciona en cualquier servidor que sirva el artefacto bajo la base con la que fue compilado.

## Contenido y archivo

Cada sala es un Markdown con frontmatter en `src/content/salas/`. Cambia su descripción allí y ejecuta el build. Las salas 02–06 están en preparación. No hay producciones reales ni archivos de estudiantes en el proyecto.

La bienvenida audiovisual conserva una presentación textual. La música y la narración original están pendientes de archivos aprobados. El saludo de J.L. Santoz está en `public/recursos/`.

Para añadir una pieza GLB autorizada a la colección o cápsula, primero revisa su contenido y metadatos y copia el archivo GLB autocontenido y su imagen previa en `public/obras/`. Agrega una entrada a `src/data/piezas.json`:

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
  "alternativa": "Descripción del modelo",
  "autorizada": true
}
```

Los datos del ejemplo deben sustituirse por información comprobada. El visor admite GLB sin compresión Draco/KTX2 ni referencias externas. Verifica el resultado y registra SHA-256 para el archivo. Los archivos en `public/` se copian al sitio incluso si están ausentes del catálogo; no guardes allí material no autorizado. No guardes datos personales de menores ni documentos de autorización en el repositorio público.

El build genera `catalogo.json` y `manifiesto-sha256.json` en la raíz del sitio, a partir de las piezas autorizadas. La compilación falla si hay archivos en `public/obras/` sin una ficha autorizada que los referencie.

## Licencias y procedencia

Astro 7.4.13, MIT, commit `49d7ab655036ed06ed66121eb43b13b31b580315`; A-Frame 1.8.0, MIT, `77f0513107e00e4738628a2ca8e8f19a38474857`; model-viewer 4.4.0, Apache-2.0, `adc877c66f97e1498d8b19a8850976aee3d0197f`. Se han clonado los repositorios oficiales y revisado sus archivos LICENSE. Sus dependencias pueden incluir licencias permisivas adicionales. Sharp/libvips y Lightning CSS son herramientas de compilación y no se publican como tales en `dist/`.

El emblema y la portada proceden del museo institucional. El saludo sintético J.L. Santoz procede de la exportación del proyecto anterior, con voz Piper es_MX-ald-medium. El proyecto anterior identifica como fuentes el dataset Ald Mexican Spanish (Unlicense) y rdh (CC0). Los medios institucionales conservan sus propios derechos. Revisa el contenido antes de publicarlo.
