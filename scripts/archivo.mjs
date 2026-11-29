import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative, sep } from 'node:path';

const pieces = JSON.parse(await readFile('src/data/piezas.json', 'utf8'));
const approved = pieces.filter(piece => piece.autorizada === true);
const publicRoot = resolve('public');
const worksRoot = resolve(publicRoot, 'obras');
const allowed = new Set();
for (const piece of approved) {
  for (const field of ['sala', 'titulo', 'descripcion', 'autoria', 'fecha', 'licencia', 'archivo', 'imagen', 'alternativa']) {
    if (typeof piece[field] !== 'string' || !piece[field].trim()) throw new Error('Falta el campo ' + field + ' en una obra autorizada');
  }
  if (!['coleccion-destacada', 'capsula-del-tiempo-2026'].includes(piece.sala)) throw new Error('Sala de obra no admitida');
  for (const path of [piece.archivo, piece.imagen]) {
    const absolute = resolve(publicRoot, path);
    if (!absolute.startsWith(worksRoot + sep)) throw new Error('Cada archivo de obra debe estar en public/obras');
    if (!(await stat(absolute)).isFile()) throw new Error('Falta el archivo ' + path);
    allowed.add(absolute);
  }
}
async function walk(folder) {
  try {
    const entries = await readdir(folder, { withFileTypes: true });
    return (await Promise.all(entries.map(entry => entry.isDirectory() ? walk(resolve(folder,entry.name)) : [resolve(folder,entry.name)]))).flat();
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
const files = await walk(worksRoot);
for (const file of files) if (!allowed.has(file)) throw new Error('Archivo en public/obras sin registro autorizado: ' + relative(publicRoot,file));

// Obras de estudiantes (Sala 01 y Cápsula del Tiempo). Solo entran obras con autorización. El
// nombre del estudiante solo puede aparecer con nombreAutorizado: true, y la imagen solo con
// retratoAutorizado: true. Cualquier campo no previsto detiene el build para que no se publique
// nada por accidente, y cada imagen de la carpeta debe pertenecer a una obra autorizada.
const { CATEGORIAS } = await import('../src/data/categorias.mjs');
const categorias = new Set(CATEGORIAS.map((c) => c.nombre));
const permitidos = new Set(['numero', 'referencia', 'titulo', 'tituloProvisional', 'curso', 'calendario', 'categoria', 'resena', 'enlace',
  'autorizada', 'nombreAutorizado', 'nombre', 'retratoAutorizado', 'retrato', 'tipoImagen']);
const imagenesObras = [];
async function validarObras(archivo, carpeta, conCategoria) {
  const obras = JSON.parse(await readFile(archivo, 'utf8'));
  if (!Array.isArray(obras)) throw new Error(archivo + ' debe ser una lista');
  const raizImagenes = resolve(publicRoot, carpeta);
  const permitidas = new Set();
  const numeros = new Set();
  for (const [i, obra] of obras.entries()) {
    const donde = `${archivo}, obra ${i + 1}`;
    for (const clave of Object.keys(obra)) if (!permitidos.has(clave)) throw new Error(`${donde}: campo no permitido «${clave}»`);
    if (obra.autorizada !== true) throw new Error(`${donde}: falta la autorización para publicar`);
    if (!Number.isInteger(obra.numero) || obra.numero < 1 || numeros.has(obra.numero)) throw new Error(`${donde}: número de ficha ausente o repetido`);
    numeros.add(obra.numero);
    if (typeof obra.titulo !== 'string' || !obra.titulo.trim()) throw new Error(`${donde}: falta «titulo»`);
    for (const campo of ['referencia', 'curso', 'resena', 'enlace', 'categoria']) {
      if (obra[campo] !== undefined && (typeof obra[campo] !== 'string' || !obra[campo].trim())) throw new Error(`${donde}: «${campo}» vacío`);
    }
    if (conCategoria && !categorias.has(obra.categoria)) throw new Error(`${donde}: categoría desconocida «${obra.categoria}»`);
    if (obra.calendario !== undefined && !['A', 'B'].includes(obra.calendario)) throw new Error(`${donde}: calendario no válido`);
    if (obra.tituloProvisional !== undefined && obra.tituloProvisional !== true) throw new Error(`${donde}: tituloProvisional debe ser true`);
    if (obra.enlace !== undefined && !/^https:\/\/[^\s]+$/.test(obra.enlace)) throw new Error(`${donde}: el enlace debe empezar por https://`);
    if (obra.resena !== undefined && obra.resena.length > 300) throw new Error(`${donde}: la reseña supera 300 caracteres`);
    if (obra.nombre !== undefined) {
      if (obra.nombreAutorizado !== true) throw new Error(`${donde}: hay un nombre sin autorización para mostrarlo`);
      if (typeof obra.nombre !== 'string' || !obra.nombre.trim()) throw new Error(`${donde}: nombre vacío`);
    }
    if (obra.tipoImagen !== undefined && !['obra', 'portada', 'tarjeta'].includes(obra.tipoImagen)) throw new Error(`${donde}: tipo de imagen no válido`);
    if (obra.retrato !== undefined) {
      if (obra.retratoAutorizado !== true) throw new Error(`${donde}: hay una imagen sin autorización para publicarla`);
      if (obra.retrato !== `${carpeta}/obra-${String(obra.numero).padStart(2, '0')}`) throw new Error(`${donde}: ruta de imagen no válida`);
      for (const tamano of ['320', '480']) {
        const absoluto = resolve(publicRoot, `${obra.retrato}-${tamano}.webp`);
        if (!(await stat(absoluto).catch(() => null))?.isFile()) throw new Error(`${donde}: falta ${obra.retrato}-${tamano}.webp`);
        permitidas.add(absoluto);
      }
    }
  }
  const presentes = await walk(raizImagenes);
  for (const file of presentes) if (!permitidas.has(file)) throw new Error(`Imagen en public/${carpeta} sin obra autorizada: ` + relative(publicRoot, file));
  imagenesObras.push(...presentes);
}
await validarObras('src/data/obras-sala01.json', 'retratos', true);
await validarObras('src/data/obras-capsula.json', 'capsula', false);

const manifest = await Promise.all([...files, ...imagenesObras].map(async file => ({archivo:relative(publicRoot,file).split(sep).join('/'),sha256:createHash('sha256').update(await readFile(file)).digest('hex')})));
await writeFile('public/catalogo.json', JSON.stringify(approved, null, 2) + '\n');
await writeFile('public/manifiesto-sha256.json', JSON.stringify(manifest, null, 2) + '\n');
