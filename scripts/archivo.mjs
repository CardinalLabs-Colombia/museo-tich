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
