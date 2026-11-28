# DESIGN.md · Tich School Crea

Estética declarada antes de escribir CSS. Todo cambio visual del museo parte de este documento.
Si una decisión cambia, se cambia aquí primero.

## Qué es y para quién

Museo digital escolar de Tich School (Villavicencio, Meta, y experiencias virtuales). Lo visitan
unas cien familias de todo el colegio, casi siempre desde el celular, en casa y por la noche, y
también docentes desde un computador del colegio. A largo plazo es la cápsula del tiempo de la
producción estudiantil de 2026: debe seguir abriendo dentro de diez años.

Tipo de sitio (vocabulario de Taste): **place**, un lugar que se visita. Modo (vocabulario de
Impeccable): **Experience** en la portada y en la Sala 01 3D; **Read** en las salas y la recepción.

## Tono

Cálido, educativo y sobrio. Un museo de memoria escolar, no una página de tecnología: sin efectos
gratuitos, sin sombras de neón, sin degradados de texto. La emoción la ponen la voz, la música
original de bienvenida y las producciones de los estudiantes cuando lleguen.

## Paleta (identidad institucional existente)

| Token | Valor | Uso |
|---|---|---|
| `--ink` | `#0a1f4d` | Azul institucional: textos principales, bandas oscuras |
| `--ink-deep` | `#061636` | Portada, pie de página, bienvenida |
| `--paper` | `#f7f3ea` | Fondo de lectura (crema) |
| `--paper-2` | `#eee7d8` | Bandas secundarias, cabeceras de sala |
| `--line` | `#d9cfbb` | Filetes y bordes |
| `--text` | `#1b2b4b` | Texto corrido |
| `--text-2` | `#475266` | Texto secundario (≥ 4,5:1 sobre crema) |
| `--gold` | `#dcb468` | Acento sobre fondo oscuro |
| `--gold-ink` | `#7a561d` | Acento sobre crema (≥ 4,5:1) |
| `--red` `--yellow` `--green` `--sky` | `#c84045` `#e9bb40` `#4d9e6e` `#54a9d0` | Franja institucional de cuatro colores |

Los cuatro colores de la franja funcionan como señalética de salas, como las alas de un museo
físico: 01 amarillo, 02 rojo, 03 verde, 04 cielo; las dos salas de archivo (05 y 06) usan dorado.
Nunca llevan texto encima: solo marcas, filetes, puntos y marcos.

Claro u oscuro: crema para leer, azul profundo para la entrada (portada y bienvenida), como el
vestíbulo en penumbra de un museo que se abre a salas iluminadas.

## Tipografía

- Display: **Fraunces** (variable, OFL-1.1), la misma del museo original en Lovable. Pesos 350–500,
  tamaño óptico automático, interlineado 1.05–1.15, tracking mínimo −0.02em.
- Texto: **Manrope** (variable, OFL-1.1), también del original. 17 px / 1.65, medida 60–70 caracteres.
- Ambas se alojan en el propio sitio (sin Google Fonts en tiempo de ejecución) para que el museo no
  dependa de servicios externos. Respaldo: Georgia y la sans del sistema.
- Sin rótulos en mayúsculas encima de los títulos (prohibido por Impeccable). La información de
  ubicación ("Sala 02 de 06 · Calendario A") va debajo del título, en una línea de datos.

## Iconos

SVG propios en `src/components/Icono.astro`, trazo de 1,75 px y extremos redondeados. Ningún
carácter Unicode hace de icono.

## Composición

- Una idea por pantalla en la portada (regla de Taste): bienvenida, propósito, sala abierta.
- La portada separa el título y la ilustración institucional: la ilustración ya contiene su propio
  texto y no se escribe encima de ella. Se presenta enmarcada, como el afiche de la entrada.
- Las salas se listan como el directorio de un museo (filas), no como tarjetas idénticas.
- Bordes izquierdo y derecho iguales: un solo contenedor `.shell` de 1180 px.
- Objetivos táctiles de al menos 44 px.

## Movimiento (criterio de Emil Kowalski)

- Un solo momento con autoría por página: la entrada de la portada (el título sube 12 px y
  aparece, la ilustración se asienta desde 1,03), 700 ms, `cubic-bezier(0.22, 1, 0.36, 1)`.
- Interacción: botones suben 1 px al pasar el puntero y se hunden (escala 0,98) al pulsar;
  subrayados que se dibujan; filas del directorio que se tiñen. 150–250 ms, solo `transform`,
  `opacity` y colores.
- Sin aparición por scroll, sin parallax, sin bucles.
- Con `prefers-reduced-motion` todo queda quieto y visible desde el inicio.

## Excepciones declaradas a Taste

1. Las cartelas de museo (título y estado de una obra en la sala 3D) son contenido, no pies de foto.
2. No se usan fotografías de banco: el brief exige material propio del colegio o marcadores
   institucionales. Las comprobaciones de cantidad de fotos no aplican hasta que haya producciones
   autorizadas.
3. El título principal no nombra "categoría y comprador" como una web comercial: conserva el lema
   institucional «Una historia que merece ser contada».
4. Las seis salas usan WebGL (A-Frame) para sus recorridos 3D. Se carga solo al
   pulsar "Entrar".

## Ambientes de visita

El estado «En preparación» corresponde a las obras. Los seis espacios se pueden recorrer y ofrecen fichas de lectura en HTML. Las referencias de FlipHTML5 orientan el montaje, las luminarias y el uso de cartelas. Las escenas se construyen con geometría, luz y texturas propias.

| Sala | Ambiente | Rasgo espacial |
| --- | --- | --- |
| 01 · De lectores a creadores | Galería del Plan Lector | Madera y retratos enmarcados en una galería con ventanas a un jardín. |
| 02 · Revista escolar | Hemeroteca | Pabellón de vidrio con cubierta inclinada y mesas de consulta en terracota. |
| 03 · Voces y relatos | Estudio de escucha | Claro arbolado, pérgola abierta y estaciones de escucha. |
| 04 · Tich en noticias | Redacción escolar | Pabellón acristalado frente a una plaza. |
| 05 · Colección destacada | Galería curatorial | Terraza de piedra con pedestales y montañas al atardecer. |
| 06 · Cápsula del tiempo | Archivo de memoria | Archivo acristalado, estanque y cielo estrellado. |

Los paisajes son interpretaciones virtuales construidas con geometría y texturas del museo. Los materiales (madera, baldosa, deck, terrazo, piedra, parquet, yeso y pasto) se generan en el navegador con una semilla fija. Las sombras de contacto, la luz de cielo y la neblina de distancia dan volumen sin cargar modelos ni imágenes externas. La luz y el horizonte varían por sala. Los recorridos abiertos se delimitan visualmente con bordes bajos, y el movimiento sigue restringido a superficies transitables.

Las obras de estudiantes de la Sala 01 se publican con las autorizaciones firmadas por las familias: retrato, nombre, título, curso, reseña y enlace. Cada retrato cuelga en un marco de madera oscura con paspartú claro y una cartela con nombre, curso y categoría. Las salas 02 a 06 conservan marcadores institucionales hasta que lleguen sus piezas.
