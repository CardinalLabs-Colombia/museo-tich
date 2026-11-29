/* Sala 01 · De lectores a creadores: un museo pequeño de cinco espacios conectados.
   Vestíbulo (sur) → galería central con cuatro nichos → sala de creaciones visuales (oeste) y sala
   audiovisual (este) → patio de lectura (norte). Medidas en metros; se entra por el sur (+z) y se
   mira hacia el norte (−z). recorrido.js usa la planta para caminar y llama a construir().
   Las texturas (madera, yeso, piedra y alfombra) se calculan en el navegador con ruido de semilla
   fija, con mapa de relieve: no se descarga ninguna imagen de terceros. */
(() => {
  const G = 0.2; // grosor de los muros

  // Zonas por donde se camina, ya descontado un margen de 0,45 m a cada muro.
  const zonas = {
    vestibulo: { x: [-5.55, 5.55], z: [6.45, 12.55] },
    galeria: { x: [-3.55, 3.55], z: [-7.55, 5.55] },
    visual: { x: [-15.55, -6.45], z: [-6.55, 3.55] },
    audiovisual: { x: [6.45, 15.55], z: [-6.55, 3.55] },
    patio: { x: [-7.55, 7.55], z: [-17.55, -8.45] },
  };
  // Puertas: el rectángulo de paso une dos zonas; a y b son puntos a cada lado para trazar rutas.
  const puertas = [
    { entre: ['vestibulo', 'galeria'], x: [-1.15, 1.15], z: [5.3, 6.7], a: { x: 0, z: 6.9 }, b: { x: 0, z: 5.1 } },
    { entre: ['galeria', 'visual'], x: [-6.7, -3.3], z: [-2.15, -0.05], a: { x: -3.2, z: -1.1 }, b: { x: -6.9, z: -1.1 } },
    { entre: ['galeria', 'audiovisual'], x: [3.3, 6.7], z: [-2.15, -0.05], a: { x: 3.2, z: -1.1 }, b: { x: 6.9, z: -1.1 } },
    { entre: ['galeria', 'patio'], x: [-1.35, 1.35], z: [-8.7, -7.3], a: { x: 0, z: -7.1 }, b: { x: 0, z: -8.9 } },
  ];
  // Destinos del selector «Ir a»: posición y hacia dónde mirar (grados; 0 = norte, 90 = oeste).
  const destinos = {
    vestibulo: { x: 0, z: 11.8, giro: 0 },
    galeria: { x: 0, z: 4.6, giro: 0 },
    visual: { x: -8.2, z: -1.1, giro: 90 },
    audiovisual: { x: 8.2, z: -1.1, giro: -90 },
    patio: { x: 0, z: -9.6, giro: 0 },
  };
  const INICIO = { x: 0, y: 1.6, z: 11.8 };

  /* ——— Ruido de valor periódico, para que las texturas encajen al repetirse ——— */
  function crearRuido(r) {
    const perm = new Uint16Array(512), val = new Float32Array(256);
    for (let i = 0; i < 256; i++) { perm[i] = i; val[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 256; i++) perm[256 + i] = perm[i];
    return (x, y, px, py) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
      const xa = ((x0 % px) + px) % px, xb = (xa + 1) % px, ya = ((y0 % py) + py) % py, yb = (ya + 1) % py;
      const a = val[perm[xa + perm[ya]]], b = val[perm[xb + perm[ya]]], c = val[perm[xa + perm[yb]]], d = val[perm[xb + perm[yb]]];
      return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
    };
  }
  function fbm(n, x, y, px, py, octavas) {
    let suma = 0, amplitud = 0.5, total = 0;
    for (let o = 0; o < octavas; o++) {
      suma += amplitud * n(x, y, px, py);
      total += amplitud;
      x *= 2; y *= 2; px *= 2; py *= 2; amplitud *= 0.5;
    }
    return suma / total;
  }

  function construir(api) {
    const { el, sombra, lienzo, azar, SERIF, SANS, COLOR, PILARES, texturaPanel, texturaTitulo, texturaCartelaObra, obras, base, movil, obstaculos } = api;
    const S = movil ? 512 : 1024;
    const cache = new Map();

    // Genera color y relieve en una sola pasada. pixel(u, v, salida) escribe [r, g, b, altura].
    function generar(clave, pixel, relieve, rugosidad) {
      if (cache.has(clave)) return cache.get(clave);
      const [c, g] = lienzo(S, S, '#000');
      const img = g.createImageData(S, S), d = img.data, alturas = new Float32Array(S * S), o = [0, 0, 0, 0];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          pixel(x / S, y / S, o);
          const i = y * S + x;
          d[i * 4] = o[0]; d[i * 4 + 1] = o[1]; d[i * 4 + 2] = o[2]; d[i * 4 + 3] = 255;
          alturas[i] = o[3];
        }
      }
      g.putImageData(img, 0, 0);
      const resultado = { color: c.toDataURL('image/jpeg', 0.9), normal: mapaNormal(alturas), relieve, rugosidad };
      cache.set(clave, resultado);
      return resultado;
    }
    function mapaNormal(alturas) {
      const [c, g] = lienzo(S, S, '#8080ff');
      const img = g.createImageData(S, S), d = img.data, f = S / 64;
      const h = (x, y) => alturas[((y + S) % S) * S + ((x + S) % S)];
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const nx = -(h(x + 1, y) - h(x - 1, y)) * f, ny = (h(x, y + 1) - h(x, y - 1)) * f;
          const l = Math.hypot(nx, ny, 1), i = (y * S + x) * 4;
          d[i] = (nx / l * 0.5 + 0.5) * 255; d[i + 1] = (ny / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      return c.toDataURL('image/jpeg', 0.92);
    }

    // Roble claro en tablas de dos largos por fila, con veta, poro, juntas y tono propio por tabla.
    const roble = () => generar('roble', (() => {
      const n = crearRuido(azar(11)), r = azar(12), filas = 6;
      const tono = Array.from({ length: filas * 3 }, () => (r() - 0.5) * 0.16);
      const desfase = Array.from({ length: filas }, (_, f) => (f % 2) * 0.5 + r() * 0.2);
      return (u, v, o) => {
        const fila = Math.floor(v * filas), vf = v * filas - fila;
        const uu = (u + desfase[fila]) % 1, tabla = Math.floor(uu * 2), uf = uu * 2 - tabla;
        const id = fila * 2 + tabla;
        const veta = fbm(n, u * 3 + id * 0.37, v * 64, 3, 64, 3);
        const poro = n(u * 128, v * 256, 128, 256);
        const mancha = fbm(n, u * 6 + 3, v * 6 + 5, 6, 6, 2);
        let l = 1 + tono[id] + (veta - 0.5) * 0.34 + (mancha - 0.5) * 0.12 + (poro - 0.5) * 0.07;
        let alto = 0.55 + (veta - 0.5) * 0.45 + (poro - 0.5) * 0.18;
        if (vf < 0.012 || uf < 0.004) { l *= 0.5; alto = 0; }
        o[0] = 192 * l; o[1] = 160 * l; o[2] = 124 * l; o[3] = alto;
      };
    })(), 0.7, 0.62);
    // Yeso casi blanco: se tiñe con el color de cada muro.
    const yeso = () => generar('yeso', (() => {
      const n = crearRuido(azar(21));
      return (u, v, o) => {
        const l = 0.97 + (fbm(n, u * 3, v * 3, 3, 3, 3) - 0.5) * 0.022 + (n(u * 96, v * 96, 96, 96) - 0.5) * 0.01;
        o[0] = 255 * l; o[1] = 253 * l; o[2] = 249 * l; o[3] = fbm(n, u * 24, v * 24, 24, 24, 2);
      };
    })(), 0.06, 0.95);
    // Losas de piedra para el patio, con juntas y bordes gastados.
    const piedra = () => generar('piedra', (() => {
      const n = crearRuido(azar(31)), r = azar(32), filas = 4;
      const tono = Array.from({ length: filas * 3 }, () => (r() - 0.5) * 0.14);
      return (u, v, o) => {
        const fila = Math.floor(v * filas), vf = v * filas - fila;
        const uu = (u + (fila % 2) * 0.5) % 1, losa = Math.floor(uu * 2), uf = uu * 2 - losa;
        const id = fila * 2 + losa;
        const moteado = fbm(n, u * 10, v * 10, 10, 10, 4);
        const borde = Math.min(vf, 1 - vf, uf * 0.5, (1 - uf) * 0.5);
        let l = 1 + tono[id] + (moteado - 0.5) * 0.26;
        let alto = 0.6 + (moteado - 0.5) * 0.4 - Math.max(0, 0.03 - borde) * 8;
        if (borde < 0.008) { l *= 0.62; alto = 0; }
        o[0] = 188 * l; o[1] = 178 * l; o[2] = 162 * l; o[3] = alto;
      };
    })(), 0.9, 0.9);
    // Alfombra de la sala audiovisual: fibra fina, se tiñe con el color del material.
    const alfombra = () => generar('alfombra', (() => {
      const n = crearRuido(azar(41));
      return (u, v, o) => {
        const fibra = n(u * 256, v * 256, 256, 256), nube = fbm(n, u * 8, v * 8, 8, 8, 2);
        const l = 0.86 + (fibra - 0.5) * 0.22 + (nube - 0.5) * 0.1;
        o[0] = o[1] = o[2] = 255 * l; o[3] = fibra;
      };
    })(), 0.5, 1);

    function acabado(tex, ancho, alto, metros, extra = {}) {
      const repetir = `${Math.max(0.2, ancho / metros).toFixed(3)} ${Math.max(0.2, alto / metros).toFixed(3)}`;
      return {
        src: tex.color, normalMap: tex.normal, normalScale: `${tex.relieve} ${tex.relieve}`,
        repeat: repetir, normalTextureRepeat: repetir, roughness: tex.rugosidad, metalness: 0, ...extra,
      };
    }
    const muroDe = (color, ancho, alto) => acabado(yeso(), ancho, alto, 2.4, { color });
    const ZOCALO = { color: '#3a2d22', roughness: 0.6 };

    /* ——— Piezas de construcción ——— */
    function caja(x, y, z, w, h, d, material, rotacion) {
      return el('a-box', { position: `${x} ${y} ${z}`, width: w, height: h, depth: d, ...(rotacion ? { rotation: rotacion } : {}), material: typeof material === 'string' ? { color: material, roughness: 0.85 } : material });
    }
    function piso(x1, x2, z1, z2, material) {
      const p = el('a-plane', { class: 'interactivo piso', position: `${(x1 + x2) / 2} 0.002 ${(z1 + z2) / 2}`, rotation: '-90 0 0', width: x2 - x1, height: z2 - z1, material });
      p.dataset.tipo = 'piso';
      return p;
    }
    function techo(x1, x2, z1, z2, y, color, brillo = 0.3) {
      el('a-plane', { position: `${(x1 + x2) / 2} ${y} ${(z1 + z2) / 2}`, rotation: '90 0 0', width: x2 - x1, height: z2 - z1, material: { color, roughness: 1, emissive: color, emissiveIntensity: brillo } });
    }
    // Muro a lo largo de x (eje 'x', en z = fijo) o de z (eje 'z', en x = fijo). Cada vano es
    // { desde, hasta, alto } y puede tener antepecho (ventanas): deja muro abajo y dintel arriba.
    function muro(eje, fijo, desde, hasta, alto, color, vanos = []) {
      const tramos = [];
      let ini = desde;
      for (const v of [...vanos].sort((a, b) => a.desde - b.desde)) {
        if (v.desde > ini) tramos.push([ini, v.desde, 0, alto]);
        if (v.antepecho) tramos.push([v.desde, v.hasta, 0, v.antepecho]);
        tramos.push([v.desde, v.hasta, v.alto, alto]);
        ini = v.hasta;
      }
      if (hasta > ini) tramos.push([ini, hasta, 0, alto]);
      for (const [a, b, y0, y1] of tramos) {
        if (y1 - y0 < 0.01) continue;
        const largo = b - a, centro = (a + b) / 2, h = y1 - y0;
        const [x, z, w, d] = eje === 'x' ? [centro, fijo, largo, G] : [fijo, centro, G, largo];
        caja(x, (y0 + y1) / 2, z, w, h, d, muroDe(color, largo, h));
        if (y0 === 0) caja(x, 0.06, z, eje === 'x' ? largo : G + 0.03, 0.12, eje === 'x' ? G + 0.03 : largo, ZOCALO);
      }
    }
    function vidrio(x, y, z, ancho, alto, rotacion) {
      el('a-plane', { position: `${x} ${y} ${z}`, rotation: rotacion, width: ancho, height: alto,
        material: { shader: 'flat', color: '#cfe6ee', opacity: 0.13, transparent: true, depthWrite: false, side: 'double' } });
    }
    // Ventana en un vano: vidrio, parteluces y travesaños de madera oscura.
    function ventana(eje, fijo, desde, hasta, y0, y1, divisiones, color = '#4a3a2c') {
      const largo = hasta - desde, centro = (desde + hasta) / 2, alto = y1 - y0, yc = (y0 + y1) / 2;
      if (eje === 'z') vidrio(fijo, yc, centro, largo, alto, '0 90 0');
      else vidrio(centro, yc, fijo, largo, alto, '0 0 0');
      for (let i = 0; i <= divisiones; i++) {
        const p = desde + i * largo / divisiones;
        if (eje === 'z') caja(fijo, yc, p, 0.09, alto, 0.07, color); else caja(p, yc, fijo, 0.07, alto, 0.09, color);
      }
      for (const y of [y0 + 0.03, y1 - 0.03]) {
        if (eje === 'z') caja(fijo, y, centro, 0.12, 0.07, largo, color); else caja(centro, y, fijo, largo, 0.07, 0.12, color);
      }
    }

    /* ——— Rótulos, halos de luz y obras ——— */
    function rotulo(titulo, detalle, { fondo = COLOR.tinta, tinta = COLOR.papel, acento = COLOR.oro, ancho = 1024, alto = 256 } = {}) {
      const [c, g] = lienzo(ancho, alto, fondo);
      g.textAlign = 'center';
      g.fillStyle = tinta; g.font = `400 ${Math.round(alto * 0.36)}px ${SERIF}`;
      g.fillText(titulo, ancho / 2, alto * (detalle ? 0.5 : 0.62), ancho - 80);
      if (detalle) { g.fillStyle = acento; g.font = `700 ${Math.round(alto * 0.13)}px ${SANS}`; g.fillText(detalle.toUpperCase(), ancho / 2, alto * 0.78, ancho - 80); }
      return c.toDataURL('image/png');
    }
    function placa(x, y, z, ancho, alto, giro, src) {
      return el('a-plane', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0`, width: ancho, height: alto, material: { shader: 'flat', src } });
    }
    const halo = (() => {
      let src = null;
      return () => {
        if (src) return src;
        const [c, g] = lienzo(256, 320, 'rgba(0,0,0,0)');
        g.clearRect(0, 0, 256, 320);
        const d = g.createRadialGradient(128, 70, 4, 128, 140, 118);
        d.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        d.addColorStop(0.5, 'rgba(255, 255, 255, 0.32)');
        d.addColorStop(1, 'rgba(255, 255, 255, 0)');
        g.fillStyle = d; g.fillRect(0, 0, 256, 320);
        return (src = c.toDataURL('image/png'));
      };
    })();
    function charco(x, y, z, ancho, fondo, color, opacidad, rotacion = '-90 0 0') {
      el('a-plane', { position: `${x} ${y} ${z}`, rotation: rotacion, width: ancho, height: fondo,
        material: { shader: 'flat', src: halo(), color, transparent: true, opacity: opacidad, blending: 'additive', depthWrite: false } });
    }
    const tamano = movil ? '320' : '480';
    const marcoObra = { color: '#4a3526', roughness: 0.55 };
    // giro: 0 mira al sur (+z), 180 al norte, 90 al este (+x), −90 al oeste.
    function cuadro(o, indice, { x, z, giro, y = 1.6, escala = 1, luz = 0 }) {
      const g = el('a-entity', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0`, scale: `${escala} ${escala} 1` });
      if (luz) {
        el('a-plane', { position: '0 0.42 0.004', width: 1.5, height: 1.9, material: { shader: 'flat', src: halo(), color: '#ffdcae', transparent: true, opacity: luz, blending: 'additive', depthWrite: false } }, g);
        el('a-box', { position: '0 0.7 0.1', width: 0.34, height: 0.035, depth: 0.07, material: { color: '#2a2520', emissive: '#fff1d6', emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.5 } }, g);
      }
      el('a-box', { position: '0 0 0.025', width: 0.7, height: 1.06, depth: 0.05, material: marcoObra }, g);
      el('a-plane', { position: '0 0 0.052', width: 0.62, height: 0.98, material: { shader: 'flat', color: '#fbf9f4' } }, g);
      const foto = el('a-plane', { class: 'interactivo', position: '0 0.09 0.056', width: 0.54, height: 0.72,
        material: o.retrato ? { shader: 'flat', src: base + o.retrato + '-' + tamano + '.webp' } : { shader: 'flat', color: '#eee7d8' } }, g);
      const cartela = el('a-plane', { class: 'interactivo', position: '0 -0.38 0.056', width: 0.54, height: 0.18, material: { shader: 'flat', src: texturaCartelaObra(o) } }, g);
      for (const parte of [foto, cartela]) { parte.dataset.tipo = 'obra'; parte.dataset.indice = indice; }
    }
    // Cuelga una lista de obras repartida en un tramo de muro.
    function colgar(lista, { eje, fijo, desde, hasta, giro, escala = 1, luz = 0, y = 1.6 }) {
      const paso = (hasta - desde) / lista.length;
      lista.forEach(([o, i], k) => {
        const p = desde + paso * (k + 0.5);
        cuadro(o, i, eje === 'x' ? { x: p, z: fijo, giro, escala, luz, y } : { x: fijo, z: p, giro, escala, luz, y });
      });
    }
    function panelPilar(i, x, y, z, giro) {
      const g = el('a-entity', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0` });
      el('a-box', { position: '0 0 0.02', width: 2.52, height: 1.75, depth: 0.04, material: { color: COLOR.oro, roughness: 0.4, metalness: 0.3 } }, g);
      const p = el('a-plane', { class: 'interactivo', position: '0 0 0.045', width: 2.4, height: 1.63, material: { shader: 'flat', src: texturaPanel(PILARES[i], i) } }, g);
      p.dataset.tipo = 'pilar';
      p.dataset.indice = i;
    }
    function banca(x, z, largo, girada = false, color = '#6d4c33') {
      const [w, d] = girada ? [0.46, largo] : [largo, 0.46];
      sombra(x, 0, z, w, d, 0.5);
      caja(x, 0.43, z, w, 0.07, d, acabado(roble(), w, d, 1.6, { color }));
      for (const s of [-1, 1]) {
        const [px, pz] = girada ? [x, z + s * (largo / 2 - 0.15)] : [x + s * (largo / 2 - 0.15), z];
        caja(px, 0.2, pz, girada ? 0.4 : 0.06, 0.4, girada ? 0.06 : 0.4, '#2c241d');
      }
      obstaculos.push({ x, z, ancho: w / 2 + 0.35, fondo: d / 2 + 0.35 });
    }
    function planta(x, z, alto = 1.5) {
      sombra(x, 0, z, 0.7, 0.7, 0.45);
      el('a-cylinder', { position: `${x} 0.28 ${z}`, radius: 0.3, height: 0.56, 'segments-radial': 20, material: { color: '#c9b79c', roughness: 0.9 } });
      for (const [dx, dy, dz, r, c] of [[0, 0.75, 0, 0.42, '#5d7a4a'], [-0.18, 1.05, 0.08, 0.32, '#6c8a55'], [0.16, 1.2, -0.1, 0.28, '#53703f']]) {
        el('a-icosahedron', { position: `${x + dx} ${dy * alto / 1.5 + 0.2} ${z + dz}`, radius: r, detail: 1, material: { color: c, roughness: 0.9, flatShading: true } });
      }
      obstaculos.push({ x, z, ancho: 0.65, fondo: 0.65 });
    }

    /* ——— Luz: cielo, sol y relleno cálido (el entorno reflejado se añade al cargar) ——— */
    el('a-entity', { light: 'type: hemisphere; color: #fdf6e8; groundColor: #9a7853; intensity: 0.75' });
    el('a-entity', { light: 'type: ambient; color: #fff3e0; intensity: 0.3' });
    el('a-entity', { light: 'type: directional; color: #fff0d4; intensity: 1.15', position: '-5 10 7' });
    el('a-entity', { light: 'type: point; color: #ffd29a; intensity: 1.4; distance: 11; decay: 1.6', position: '11 3.2 -1.5' });

    const PAPEL = '#f6f2ea';
    const porCategoria = (nombre) => obras.map((o, i) => [o, i]).filter(([o]) => o.categoria === nombre);

    /* ——— Vestíbulo (x −6…6, z 6…13): ventanales, título y pasos 1 y 2 ——— */
    piso(-6, 6, 6, 13, acabado(roble(), 12, 7, 2.2, { color: '#d9bf9f' }));
    techo(-6, 6, 6, 13, 4.2, '#efe6d6');
    for (let x = -5.4; x <= 5.4; x += 0.9) caja(x, 4.13, 9.5, 0.1, 0.12, 7, acabado(roble(), 0.1, 7, 1.6, { color: '#d6b994' }));
    muro('x', 13, -6, 6, 4.2, PAPEL, [{ desde: -1.3, hasta: 1.3, alto: 2.9 }]);
    for (const s of [-1, 1]) caja(s * 0.64, 1.45, 12.95, 1.26, 2.9, 0.06, acabado(roble(), 1.26, 2.9, 1.4, { color: '#8a6243' }));
    muro('x', 6, -6, 6, 4.8, PAPEL, [{ desde: -1.6, hasta: 1.6, alto: 3.4 }]);
    for (const s of [-1, 1]) {
      muro('z', s * 6, 6, 13, 4.2, PAPEL, [{ desde: 6.6, hasta: 12.4, alto: 3.7, antepecho: 0.45 }]);
      ventana('z', s * 6, 6.6, 12.4, 0.45, 3.7, 5);
      banca(s * 4.75, 9.5, 2.2, true);
      planta(s * 5.2, 12.3);
      planta(s * 5.45, 6.75, 1.8);
    }
    caja(0, 3.8, 6.12, 6.0, 0.78, 0.04, { color: COLOR.tinta, roughness: 0.7 });
    el('a-plane', { position: '0 3.8 6.15', width: 4.45, height: 0.78, material: { shader: 'flat', src: texturaTitulo(), transparent: true } });
    panelPilar(0, -3.75, 1.78, 6.1, 0);
    panelPilar(1, 3.75, 1.78, 6.1, 0);
    for (const x of [-3, 0, 3]) for (const z of [8, 11]) {
      el('a-circle', { position: `${x} 4.19 ${z}`, rotation: '90 0 0', radius: 0.22, material: { shader: 'flat', color: '#fff8e6' } });
      charco(x, 0.01, z, 3.2, 3.2, '#ffe2b8', 0.07);
    }
    el('a-plane', { position: '0 0.006 11.4', rotation: '-90 0 0', width: 2.6, height: 1.6, material: { color: '#40506d', roughness: 1 } });

    /* ——— Galería central (x −4…4, z −8…6): lucernario, vigas y cuatro nichos ——— */
    piso(-4, 4, -8, 6, acabado(roble(), 8, 14, 2.2, { color: '#cfae8a' }));
    el('a-plane', { position: '0 0.006 -1', rotation: '-90 0 0', width: 2.2, height: 12.6, material: { color: '#2d3b5c', roughness: 1 } });
    el('a-plane', { position: '0 0.007 -1', rotation: '-90 0 0', width: 1.9, height: 12.3, material: { color: '#3c4d74', roughness: 1 } });
    techo(-4, -1.1, -8, 6, 4.8, '#f1ebe0');
    techo(1.1, 4, -8, 6, 4.8, '#f1ebe0');
    el('a-plane', { position: '0 4.79 -1', rotation: '90 0 0', width: 2.2, height: 14, material: { shader: 'flat', color: '#fdfbf3' } });
    for (let z = -7.2; z <= 5.4; z += 1.4) caja(0, 4.66, z, 8, 0.2, 0.16, acabado(roble(), 8, 0.2, 1.6, { color: '#9b7552' }));
    for (let z = -6.5; z <= 4.5; z += 2.75) charco(0, 0.012, z, 3.6, 2.6, '#fff3dc', 0.08);

    const NICHOS = [
      { lado: -1, desde: 2.4, hasta: 5.2, categoria: 'Relatos y testimonios', color: '#e7cf8c', detalle: 'Voces propias' },
      { lado: 1, desde: 2.4, hasta: 5.2, categoria: 'Reflexiones de lectura', color: '#a9cbdb', detalle: 'Pensar lo leído' },
      { lado: -1, desde: -7.4, hasta: -4.6, categoria: 'Narraciones sonoras', color: '#b7cfac', detalle: 'Para escuchar' },
      { lado: 1, desde: -7.4, hasta: -4.6, categoria: 'Experiencias interactivas', color: '#e0ab9d', detalle: 'Para explorar' },
    ];
    for (const s of [-1, 1]) {
      const vanos = NICHOS.filter((n) => n.lado === s).map((n) => ({ desde: n.desde, hasta: n.hasta, alto: 3.2 }));
      vanos.push({ desde: -2.6, hasta: 0.4, alto: 3.0 });
      muro('z', s * 4, -8, 6, 4.8, PAPEL, vanos);
    }
    for (const n of NICHOS) {
      const s = n.lado, fondo = s * 5.6, centro = (n.desde + n.hasta) / 2, ancho = n.hasta - n.desde;
      piso(Math.min(s * 4, fondo), Math.max(s * 4, fondo), n.desde, n.hasta, acabado(roble(), 1.6, ancho, 2.2, { color: '#cfae8a' }));
      techo(Math.min(s * 4, fondo), Math.max(s * 4, fondo), n.desde, n.hasta, 3.2, '#f4eee4', 0.2);
      muro('z', fondo, n.desde - 0.1, n.hasta + 0.1, 3.2, n.color);
      for (const z of [n.desde, n.hasta]) muro('x', z, Math.min(s * 4, fondo), Math.max(s * 4, fondo), 3.2, PAPEL);
      const lista = porCategoria(n.categoria);
      colgar(lista, { eje: 'z', fijo: fondo - s * (G / 2 + 0.005), desde: n.desde + 0.2, hasta: n.hasta - 0.2, giro: s < 0 ? 90 : -90, escala: 1.15, luz: 0.42, y: 1.62 });
      placa(s * 3.88, 3.95, centro, 2.5, 0.62, s < 0 ? 90 : -90, rotulo(n.categoria, `${n.detalle} · ${lista.length} ${lista.length === 1 ? 'obra' : 'obras'}`));
      charco(s * 4.8, 0.013, centro, 1.8, 2.4, '#ffe6bf', 0.12);
    }
    // Pasos hacia las salas laterales (x 4…6, z −2,6…0,4) y rótulos sobre cada vano.
    for (const s of [-1, 1]) {
      piso(Math.min(s * 4, s * 6), Math.max(s * 4, s * 6), -2.6, 0.4, acabado(roble(), 2, 3, 2.2, { color: '#cfae8a' }));
      techo(Math.min(s * 4, s * 6), Math.max(s * 4, s * 6), -2.6, 0.4, 3.0, '#f4eee4', 0.2);
      for (const z of [-2.6, 0.4]) muro('x', z, Math.min(s * 4, s * 6), Math.max(s * 4, s * 6), 3.0, PAPEL);
    }
    placa(-3.88, 3.75, -1.1, 2.8, 0.7, 90, rotulo('Creaciones visuales', `Sala oeste · ${porCategoria('Creaciones visuales').length} obras`));
    placa(3.88, 3.75, -1.1, 2.8, 0.7, -90, rotulo('Creaciones audiovisuales', `Sala este · ${porCategoria('Creaciones audiovisuales').length} obras`));
    muro('x', -8, -8, 8, 4.8, PAPEL, [{ desde: -1.8, hasta: 1.8, alto: 3.4 }]);
    placa(0, 3.95, -7.88, 3, 0.74, 0, rotulo('Patio de lectura', 'Paso 3 · Compartir'));

    /* ——— Sala de creaciones visuales (x −16…−6, z −7…4): luminosa, con lucernarios ——— */
    piso(-16, -6, -7, 4, acabado(roble(), 10, 11, 2.2, { color: '#ead3b4' }));
    for (const z of [-7, 4]) muro('x', z, -16, -6, 4.2, '#f6f1e8');
    muro('z', -16, -7, 4, 4.2, '#f6f1e8', [{ desde: -6.6, hasta: 3.6, alto: 3.95, antepecho: 3.15 }]);
    ventana('z', -16, -6.6, 3.6, 3.15, 3.95, 8);
    muro('z', -6, -7, 4, 4.2, '#f6f1e8', [{ desde: -2.6, hasta: 0.4, alto: 3.0 }]);
    techo(-16, -6, -7, 4, 4.2, '#f3eee4', 0.22);
    for (const x of [-13.4, -8.6]) {
      el('a-plane', { position: `${x} 4.18 -1.5`, rotation: '90 0 0', width: 3.2, height: 3.2, material: { shader: 'flat', color: '#fffdf6' } });
      for (const [dx, dz, w, d] of [[0, -1.65, 3.4, 0.12], [0, 1.65, 3.4, 0.12], [-1.65, 0, 0.12, 3.4], [1.65, 0, 0.12, 3.4]]) caja(x + dx, 4.08, -1.5 + dz, w, 0.22, d, '#ece5d8');
      charco(x, 0.012, -1.5, 5, 5, '#fff6e6', 0.13);
    }
    {
      const lista = porCategoria('Creaciones visuales');
      const norte = lista.slice(0, 8), sur = lista.slice(8, 16), oeste = lista.slice(16);
      colgar(norte, { eje: 'x', fijo: -6.895, desde: -15.6, hasta: -6.4, giro: 0, luz: 0.16 });
      colgar(sur, { eje: 'x', fijo: 3.895, desde: -6.4, hasta: -15.6, giro: 180, luz: 0.16 });
      const mitad = Math.ceil(oeste.length / 2);
      colgar(oeste.slice(0, mitad), { eje: 'z', fijo: -15.895, desde: 3.4, hasta: 0.6, giro: 90, luz: 0.16 });
      colgar(oeste.slice(mitad), { eje: 'z', fijo: -15.895, desde: -3.6, hasta: -6.4, giro: 90, luz: 0.16 });
      placa(-15.89, 2.05, -1.5, 3.2, 1.2, 90, rotulo('Creaciones visuales', `Plan Lector 2026 · ${lista.length} obras`, { fondo: '#f6f1e8', tinta: COLOR.tinta, acento: COLOR.oroTinta, alto: 384 }));
    }
    banca(-11, -4.3, 2.8);
    banca(-11, 1.3, 2.8);

    /* ——— Sala audiovisual (x 6…16, z −7…4): penumbra, pantalla y luz de obra ——— */
    const AZUL = '#2a3858';
    piso(6, 16, -7, 4, acabado(alfombra(), 10, 11, 1.2, { color: '#4a4f63' }));
    for (const z of [-7, 4]) muro('x', z, 6, 16, 4.2, PAPEL);
    muro('z', 16, -7, 4, 4.2, PAPEL);
    muro('z', 6, -7, 4, 4.2, PAPEL, [{ desde: -2.6, hasta: 0.4, alto: 3.0 }]);
    // Revestimiento azul solo hacia adentro: por fuera la sala se ve como el resto del edificio.
    const forro = (x, y, z, ancho, alto, giro) => el('a-plane', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0`, width: ancho, height: alto, material: muroDe(AZUL, ancho, alto) });
    forro(11, 2.1, -6.895, 10, 4.2, 0);
    forro(11, 2.1, 3.895, 10, 4.2, 180);
    forro(15.895, 2.1, -1.5, 11, 4.2, -90);
    forro(6.105, 2.1, -4.8, 4.4, 4.2, 90);
    forro(6.105, 2.1, 2.2, 3.6, 4.2, 90);
    forro(6.105, 3.6, -1.1, 3.0, 1.2, 90);
    techo(6, 16, -7, 4, 4.2, '#2b3652', 0.1);
    for (const x of [8, 11, 14]) for (const z of [-5, 2]) el('a-circle', { position: `${x} 4.19 ${z}`, rotation: '90 0 0', radius: 0.12, material: { shader: 'flat', color: '#ffe7c2' } });
    {
      const [c, g] = lienzo(1280, 720, '#0b1630');
      const fondo = g.createRadialGradient(640, 330, 40, 640, 360, 760);
      fondo.addColorStop(0, '#24457a'); fondo.addColorStop(1, '#060d1f');
      g.fillStyle = fondo; g.fillRect(0, 0, 1280, 720);
      g.textAlign = 'center';
      g.fillStyle = COLOR.oro; g.font = `700 34px ${SANS}`; g.fillText('SALA 01 · PLAN LECTOR 2026', 640, 236);
      g.fillStyle = '#f7f3ea'; g.font = `italic 400 104px ${SERIF}`; g.fillText('Creaciones audiovisuales', 640, 370, 1180);
      g.fillStyle = '#c9d4ea'; g.font = `400 36px ${SANS}`;
      g.fillText(`${porCategoria('Creaciones audiovisuales').length} obras · Toca un retrato para ver su ficha`, 640, 450);
      g.beginPath(); g.arc(640, 560, 46, 0, Math.PI * 2); g.strokeStyle = COLOR.oro; g.lineWidth = 5; g.stroke();
      g.beginPath(); g.moveTo(626, 536); g.lineTo(626, 584); g.lineTo(666, 560); g.closePath(); g.fillStyle = COLOR.oro; g.fill();
      caja(15.86, 2.15, -1.5, 0.08, 3.1, 5.6, { color: '#11151f', roughness: 0.5 });
      placa(15.81, 2.15, -1.5, 5.3, 2.98, -90, c.toDataURL('image/jpeg', 0.9));
      charco(15.2, 0.012, -1.5, 3, 6, '#5d86d6', 0.14);
    }
    {
      const lista = porCategoria('Creaciones audiovisuales');
      const mitad = Math.floor(lista.length / 2);
      colgar(lista.slice(0, mitad), { eje: 'x', fijo: -6.895, desde: 7.0, hasta: 14.8, giro: 0, escala: 1.05, luz: 0.55 });
      colgar(lista.slice(mitad), { eje: 'x', fijo: 3.895, desde: 14.8, hasta: 7.0, giro: 180, escala: 1.05, luz: 0.55 });
    }
    for (const x of [11.3, 12.9]) for (const [z, largo] of [[-3.8, 2.3], [1.55, 2.3]]) banca(x, z, largo, true, '#7a3339');

    /* ——— Patio de lectura (x −8…8, z −18…−8): árbol, pérgolas, jardineras y paso 3 ——— */
    piso(-8, 8, -18, -8, acabado(piedra(), 16, 10, 2.6, { color: '#f2ece2' }));
    const MADERA_PERGOLA = (w, h) => acabado(roble(), w, h, 1.6, { color: '#8a6446' });
    for (const s of [-1, 1]) {
      muro('z', s * 8, -18, -8, 0.95, '#ebe4d6');
      for (const x of [5.2, 7.7]) {
        for (const z of [-17.4, -14.6, -11.8, -9]) caja(s * x, 1.65, z, 0.16, 3.3, 0.16, MADERA_PERGOLA(0.16, 3.3));
        caja(s * x, 3.38, -13.2, 0.18, 0.2, 9.2, MADERA_PERGOLA(0.2, 9.2));
      }
      for (let z = -17.5; z <= -8.9; z += 0.55) caja(s * 6.45, 3.53, z, 3.1, 0.09, 0.09, MADERA_PERGOLA(3.1, 0.1));
      // Jardinera al pie del muro norte, con arbustos.
      caja(s * 5.2, 0.24, -17.4, 4.8, 0.48, 0.9, acabado(piedra(), 4.8, 0.5, 2, { color: '#ddd5c8' }));
      el('a-plane', { position: `${s * 5.2} 0.49 -17.4`, rotation: '-90 0 0', width: 4.6, height: 0.7, material: { color: '#4f3d2c', roughness: 1 } });
      for (const dx of [-1.6, 0, 1.6]) {
        el('a-icosahedron', { position: `${s * 5.2 + dx} 0.85 -17.4`, radius: 0.48, detail: 1, material: { color: dx ? '#5e7c4a' : '#6f8d57', roughness: 0.95, flatShading: true } });
      }
      obstaculos.push({ x: s * 5.2, z: -17.4, ancho: 2.75, fondo: 0.8 });
      banca(s * 6.4, -12.4, 2.4, true);
      planta(s * 6.4, -9.4, 1.3);
    }
    muro('x', -18, -8, 8, 3.4, '#ebe4d6');
    caja(0, 1.85, -17.86, 5.2, 3.0, 0.06, acabado(roble(), 5.2, 3, 1.4, { color: '#a77b55' }));
    panelPilar(2, 0, 1.78, -17.82, 0);
    // Fachada de la galería vista desde el patio: marco de la puerta y rótulo.
    for (const x of [-1.9, 1.9]) caja(x, 1.75, -8.12, 0.2, 3.5, 0.06, acabado(roble(), 0.2, 3.5, 1.6, { color: '#7d5a3d' }));
    caja(0, 3.5, -8.12, 4, 0.2, 0.06, acabado(roble(), 4, 0.2, 1.6, { color: '#7d5a3d' }));
    placa(0, 4.05, -8.13, 3.6, 0.6, 180, rotulo('Galería del Plan Lector', 'Vestíbulo · Nichos · Salas'));
    {
      const [tx, tz] = [-2.6, -13.6];
      sombra(tx, 0, tz, 3.2, 3.2, 0.5);
      el('a-cylinder', { position: `${tx} 0.24 ${tz}`, radius: 1.25, height: 0.48, 'segments-radial': 32, material: acabado(piedra(), 4, 1, 2, { color: '#d9d1c4' }) });
      el('a-cylinder', { position: `${tx} 0.485 ${tz}`, radius: 1.12, height: 0.02, 'segments-radial': 32, material: { color: '#4b3a2a', roughness: 1 } });
      el('a-cylinder', { position: `${tx} 1.6 ${tz}`, radius: 0.16, height: 2.4, 'segments-radial': 10, material: { color: '#6b5444', roughness: 1 } });
      for (const [dx, dy, dz, r, c] of [[0, 3.4, 0, 1.6, '#5f7d49'], [-0.9, 3.0, 0.5, 1.15, '#6e8c55'], [0.9, 3.1, -0.4, 1.2, '#55723f'], [0.2, 4.1, 0.3, 1.0, '#7a9660'], [-0.4, 3.6, -0.9, 1.0, '#58763f']]) {
        el('a-icosahedron', { position: `${tx + dx} ${dy} ${tz + dz}`, radius: r, detail: 1, material: { color: c, roughness: 0.95, flatShading: true } });
      }
      obstaculos.push({ x: tx, z: tz, ancho: 1.6, fondo: 1.6 });
    }
    {
      // Mesa de lectura con libros.
      const [mx, mz] = [2.6, -13.2];
      sombra(mx, 0, mz, 1.6, 0.9, 0.5);
      caja(mx, 0.74, mz, 1.6, 0.06, 0.9, acabado(roble(), 1.6, 0.9, 1.6, { color: '#9c7350' }));
      for (const dx of [-0.7, 0.7]) caja(mx + dx, 0.36, mz, 0.06, 0.72, 0.8, '#3a2d22');
      for (const [dx, dz, c, rot] of [[-0.3, -0.1, '#b4433f', 8], [-0.25, -0.1, '#efe6d4', 8], [0.35, 0.15, '#2f4f7a', -12]]) {
        caja(mx + dx, 0.79, mz + dz, 0.32, 0.04, 0.24, c, `0 ${rot} 0`);
      }
      obstaculos.push({ x: mx, z: mz, ancho: 1.15, fondo: 0.8 });
    }

    return { pisoExterior: -0.18 };
  }

  // Une las piezas fijas que comparten material en una sola malla: el museo pasa de unas 750
  // llamadas de dibujo a menos de 200, lo que importa en celulares. Las piezas que se tocan
  // (pisos, retratos, paneles) y las transparentes quedan como están. Espera a que carguen las
  // texturas para copiar la repetición de cada pieza en sus coordenadas UV.
  function fusionar(escena, alTerminar) {
    const THREE = window.AFRAME?.THREE;
    if (!THREE) return;
    const candidatos = [];
    escena.object3D.updateMatrixWorld(true);
    escena.object3D.traverse((m) => {
      const ent = m.el;
      if (!m.isMesh || !m.visible || !ent || ent === escena || ent.tagName === 'A-SKY' || ent.classList.contains('interactivo')) return;
      const t = m.material;
      if (!t || Array.isArray(t) || t.transparent || t.opacity < 1 || t.blending !== THREE.NormalBlending) return;
      candidatos.push(m);
    });
    const pendiente = (m) => {
      const datos = m.el.getAttribute('material') || {};
      return (datos.src && !m.material.map?.image) || (datos.normalMap && !m.material.normalMap?.image);
    };
    const esperar = (intento) => {
      if (candidatos.some(pendiente) && intento < 40) { setTimeout(() => esperar(intento + 1), 150); return; }
      unir(candidatos.filter((m) => !pendiente(m)));
      alTerminar?.();
    };
    const fuente = (textura) => textura?.image?.currentSrc || textura?.image?.src || '';
    function unir(lista) {
      const grupos = new Map();
      for (const m of lista) {
        const t = m.material;
        const clave = [t.type, t.color?.getHexString(), t.emissive?.getHexString(), t.emissiveIntensity, t.roughness, t.metalness,
          t.flatShading, t.side, t.normalScale?.x, fuente(t.map), fuente(t.normalMap)].join('|');
        if (!grupos.has(clave)) grupos.set(clave, []);
        grupos.get(clave).push(m);
      }
      for (const grupo of grupos.values()) {
        if (grupo.length < 2) continue;
        const partes = grupo.map((m) => {
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          g.applyMatrix4(m.matrixWorld);
          const uv = g.getAttribute('uv'), mapa = m.material.map;
          if (uv && mapa) {
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * mapa.repeat.x + mapa.offset.x, uv.getY(i) * mapa.repeat.y + mapa.offset.y);
          }
          return g;
        });
        const total = partes.reduce((suma, g) => suma + g.getAttribute('position').count, 0);
        const posicion = new Float32Array(total * 3), normal = new Float32Array(total * 3), uv = new Float32Array(total * 2);
        let k = 0;
        for (const g of partes) {
          const p = g.getAttribute('position'), n = g.getAttribute('normal'), u = g.getAttribute('uv');
          posicion.set(p.array, k * 3);
          if (n) normal.set(n.array, k * 3);
          if (u) uv.set(u.array, k * 2);
          k += p.count;
          g.dispose();
        }
        const geometria = new THREE.BufferGeometry();
        geometria.setAttribute('position', new THREE.BufferAttribute(posicion, 3));
        geometria.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
        geometria.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geometria.computeBoundingSphere();
        const material = grupo[0].material.clone();
        for (const mapa of ['map', 'normalMap']) {
          if (!material[mapa]) continue;
          const t = material[mapa].clone();
          t.repeat.set(1, 1); t.offset.set(0, 0);
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.needsUpdate = true;
          material[mapa] = t;
        }
        const malla = new THREE.Mesh(geometria, material);
        malla.matrixAutoUpdate = false;
        escena.object3D.add(malla);
        for (const m of grupo) m.visible = false;
      }
    }
    esperar(0);
  }

  // Entorno reflejado: un panorama sencillo (cielo, horizonte cálido y piso de madera) da a los
  // materiales brillo y luz indirecta creíbles sin cargar mapas HDR.
  function entorno(escena, lienzo) {
    const THREE = window.AFRAME?.THREE;
    const renderer = escena.renderer;
    if (!THREE?.PMREMGenerator || !renderer) return;
    const [c, g] = lienzo(512, 256, '#ccc');
    const d = g.createLinearGradient(0, 0, 0, 256);
    d.addColorStop(0, '#c9dff0'); d.addColorStop(0.42, '#f6efe0'); d.addColorStop(0.5, '#e8d8bd'); d.addColorStop(0.56, '#a98660'); d.addColorStop(1, '#6e5038');
    g.fillStyle = d; g.fillRect(0, 0, 512, 256);
    const textura = new THREE.CanvasTexture(c);
    textura.mapping = THREE.EquirectangularReflectionMapping;
    textura.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    escena.object3D.environment = pmrem.fromEquirectangular(textura).texture;
    if ('environmentIntensity' in escena.object3D) escena.object3D.environmentIntensity = 0.55;
    pmrem.dispose();
    textura.dispose();
  }

  window.TichSala01 = { INICIO, zonas, puertas, destinos, construir, entorno, fusionar };
})();
