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
const manifest = await Promise.all(files.map(async file => ({archivo:relative(publicRoot,file).split(sep).join('/'),sha256:createHash('sha256').update(await readFile(file)).digest('hex')})));
await writeFile('public/catalogo.json', JSON.stringify(approved, null, 2) + '\n');
await writeFile('public/manifiesto-sha256.json', JSON.stringify(manifest, null, 2) + '\n');

// Obras de la Sala 01. Solo entran obras con autorización. El nombre del estudiante solo puede
// aparecer cuando la autorización firmada lo incluye (nombreAutorizado: true). Cualquier campo
// extra (por ejemplo, un retrato) detiene el build para que no se publique por accidente.
const { CATEGORIAS } = await import('../src/data/categorias.mjs');
const categorias = new Set(CATEGORIAS.map((c) => c.nombre));
const obras = JSON.parse(await readFile('src/data/obras-sala01.json', 'utf8'));
if (!Array.isArray(obras)) throw new Error('obras-sala01.json debe ser una lista');
const permitidos = new Set(['titulo', 'curso', 'categoria', 'resena', 'enlace', 'autorizada', 'nombreAutorizado', 'nombre']);
obras.forEach((obra, i) => {
  const donde = `obras-sala01.json, obra ${i + 1}`;
  for (const clave of Object.keys(obra)) if (!permitidos.has(clave)) throw new Error(`${donde}: campo no permitido «${clave}»`);
  if (obra.autorizada !== true) throw new Error(`${donde}: falta la autorización para publicar`);
  for (const campo of ['titulo', 'curso', 'categoria', 'enlace']) {
    if (typeof obra[campo] !== 'string' || !obra[campo].trim()) throw new Error(`${donde}: falta «${campo}»`);
  }
  if (!categorias.has(obra.categoria)) throw new Error(`${donde}: categoría desconocida «${obra.categoria}»`);
  if (!/^https:\/\/[^\s]+$/.test(obra.enlace)) throw new Error(`${donde}: el enlace debe empezar por https://`);
  if (obra.resena !== undefined && (typeof obra.resena !== 'string' || obra.resena.length > 300)) throw new Error(`${donde}: la reseña supera 300 caracteres`);
  if (obra.nombre !== undefined) {
    if (obra.nombreAutorizado !== true) throw new Error(`${donde}: hay un nombre sin autorización para mostrarlo`);
    if (typeof obra.nombre !== 'string' || !obra.nombre.trim()) throw new Error(`${donde}: nombre vacío`);
  }
});
