// Categorías de las obras de la Sala 01: una por cada marco de la galería 3D, en el mismo orden.
export const CATEGORIAS = [
  { nombre: 'Relatos y testimonios', ancla: 'relatos-y-testimonios' },
  { nombre: 'Reflexiones de lectura', ancla: 'reflexiones-de-lectura' },
  { nombre: 'Creaciones audiovisuales', ancla: 'creaciones-audiovisuales' },
  { nombre: 'Narraciones sonoras', ancla: 'narraciones-sonoras' },
  { nombre: 'Experiencias interactivas', ancla: 'experiencias-interactivas' },
  { nombre: 'Creaciones visuales', ancla: 'creaciones-visuales' },
];

// Nombre de la plataforma para el botón «Ver la obra».
export function plataforma(enlace) {
  const host = new URL(enlace).hostname.replace(/^www\./, '');
  const nombres = { 'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'canva.com': 'Canva', 'canva.link': 'Canva', 'drive.google.com': 'Google Drive', 'docs.google.com': 'Google Docs', 'view.genially.com': 'Genially', 'open.spotify.com': 'Spotify' };
  return nombres[host] ?? host;
}
