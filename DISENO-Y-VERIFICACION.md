# Diseño y verificación

El museo se presenta como una experiencia educativa e institucional. La dirección visual mantiene azul oscuro, crema y dorado, tipografía editorial y recursos propios del colegio. La animación se limita a la interacción y respeta la preferencia de movimiento reducido.

## Skills consultadas

Las siguientes skills se instalaron en el perfil de Codex después de leer sus licencias y fijar los commits de origen. Estarán disponibles para selección en un turno nuevo.

| Skill | Versión o commit de origen | Licencia | Aplicación |
| --- | --- | --- | --- |
| emil-design-eng, animate, review-animations, animation-performance | emilkowalski/skills `64eb3deb9a5fbfa041faf783e0bc3fd635872e9c` | MIT | Interacciones discretas, duración corta, foco, preferencia de movimiento reducido y propiedades de bajo coste. |
| design-taste-frontend / Taste Skill | Leonxlnx/taste-skill v2.5.0, `822e0b9d872e10deb931afad2c6c2bd943cf4c7b` | MIT | Comprobación en navegador, adaptación por ancho, ritmo de portada y contraste. |
| impeccable | pbakaus/impeccable `2fc5e1459efbbf06d92c7306517c286bf12490cf`, versión de skill 4.11.1 | Apache-2.0 | Revisión de jerarquía, estados y calidad visual del flujo existente. |

Se copiaron los textos completos de licencia junto a cada skill instalada. La documentación y los comprobadores de estas herramientas no son dependencias del sitio publicado.

## Capturas

En `capturas-verificacion/final/` hay una carpeta por página con capturas de página completa en 1440×900, 1024×768, 768×1024 y 390×844. Se generaron desde el build estático con el navegador integrado de Codex (Chromium), usando anchos de viewport emulados. Los archivos `contacto-*.jpg` agrupan visualmente las ocho páginas para cada ancho.

Las capturas muestran los estados iniciales. La Sala 01 se abrió también en el navegador con A-Frame y sus controles; una captura inicial no equivale a probar gestos en un teléfono físico.

## Lectura de las pruebas automatizadas

El primer informe de `consistency.mjs` de Taste se conserva en `informe-inicio/report.json`. Es una evaluación de la versión anterior a los ajustes. Identificó baja proporción de contraste en varios textos secundarios y la siguiente sección asomando en la primera pantalla. Se oscurecieron los textos y se aumentó la altura de la portada.

El verificador de composición `assets/layout/check.mjs` terminó con error `Cannot read properties of undefined (reading 'map')` al procesar esta estructura Astro, por lo que no produjo un resultado PASS/WARN/FAIL completo. Las capturas finales se realizaron por separado. Algunas reglas del verificador comercial piden fotografías y llamadas de venta en cada sección; no se aplican mecánicamente a salas educativas con colecciones en preparación y sin inventario autorizado.

El segundo informe de consistencia, en `diagnostico-final/report.json`, se ejecutó tras los ajustes de diseño y antes de optimizar la imagen, sin alterar el diseño. Registró 81 FAIL y 23 WARN. Entre los resultados PASS figuran desbordamiento, cortes de texto, enlaces, movimiento reducido y ajuste de la portada; el contraste de texto quedó marcado por el umbral AAA de 7:1 para un párrafo medido en 6,51:1. Otros resultados pendientes incluyen ritmo y alineación, encabezados y ausencia de recursos visuales o de llamadas comerciales; requieren interpretación por tratarse de un museo y no deben presentarse como una auditoría completamente aprobada. El detector estático de Impeccable no registró hallazgos.

La prueba de rendimiento de portada `rendimiento-final.json` se realizó con una sola medición en 1440 y 390 px. Registró 0 FAIL y 3 WARN; la imagen se optimizó de 2.397.191 bytes a 180.964 bytes. La herramienta avisó sobre la carga del equipo y el ancho de imagen enviado al móvil, de modo que los tiempos no representan mediciones de visitantes reales. El PNG original se conserva en `recursos-originales/`.

El build del proyecto genera ocho páginas estáticas y los archivos del catálogo y manifiesto. El aviso de Vite sobre un módulo de más de 500 kB corresponde al visor de modelos. La aplicación no incluye una pieza GLB real; la reproducción con un archivo institucional, los dispositivos físicos y los navegadores móviles nativos requieren validación cuando se incorporen recursos.

## Contenido pendiente

La narración y música de bienvenida no están disponibles como grabaciones aprobadas. Las cinco salas pendientes muestran el estado institucional de preparación. Antes de añadir cada producción se deben revisar autorización, derechos, ausencia de datos personales de menores y metadatos; véase el README.
