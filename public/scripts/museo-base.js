/* Piezas comunes de los museos 3D de las seis salas.
   - Texturas calculadas en el navegador con ruido de semilla fija y mapa de relieve: roble, yeso,
     piedra, alfombra, terrazo y césped. No se descarga ninguna imagen de terceros.
   - Muros rectos y curvos con vanos, ventanas, rótulos, halos de luz, cuadros de obra, tótems con
     la portada de la sala y marcos reservados para el material que el colegio aún no entrega.
   - Fusión de las piezas fijas en pocas mallas y entorno reflejado.
   Cada sala registra su planta en window.TichPlantas[número]; recorrido.js la usa para caminar. */
(() => {
  const G = 0.2; // grosor de los muros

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

  function kit(api) {
    const { el, sombra, lienzo, azar, SERIF, SANS, COLOR, PILARES, texturaPanel, texturaCartelaObra, base, movil, obstaculos, ambiente } = api;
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

    // Terrazo pulido: base y lascas configurables, para pisos claros u oscuros.
    const terrazo = (clave, fondo, lascas) => generar('terrazo' + clave, (() => {
      const n = crearRuido(azar(51)), r = azar(52);
      const puntos = new Float32Array(S * S);
      for (let i = 0; i < S * S * 0.012; i++) puntos[Math.floor(r() * S * S)] = 1 + Math.floor(r() * lascas.length);
      return (u, v, o) => {
        const i = Math.floor(v * S) * S + Math.floor(u * S);
        const nube = fbm(n, u * 5, v * 5, 5, 5, 3);
        let [rr, gg, bb] = fondo.map((c) => c * (0.94 + (nube - 0.5) * 0.12));
        let alto = 0.5 + (nube - 0.5) * 0.2;
        const k = puntos[i] || puntos[i + 1] || puntos[i + S];
        if (k) { [rr, gg, bb] = lascas[k - 1]; alto = 0.62; }
        o[0] = rr; o[1] = gg; o[2] = bb; o[3] = alto;
      };
    })(), 0.25, 0.42);
    // Panel de consulta de una estación (fichas del ambiente), con marco metálico.
    function panelEstacion(ficha, i, x, y, z, giro, color = '#b89457', escala = 1) {
      const g = el('a-entity', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0`, scale: `${escala} ${escala} 1` });
      el('a-box', { position: '0 0 0.02', width: 2.32, height: 1.6, depth: 0.04, material: { color, roughness: 0.35, metalness: 0.5 } }, g);
      const p = el('a-plane', { class: 'interactivo', position: '0 0 0.045', width: 2.2, height: 1.49, material: { shader: 'flat', src: texturaPanel({ ...ficha, corto: ficha.texto.split('. ')[0].replace(/\.$/, '') + '.', color }, i) } }, g);
      p.dataset.tipo = 'estacion';
      p.dataset.indice = i;
    }
    // Césped corto con matas más oscuras: jardines y claros al aire libre.
    const cesped = () => generar('cesped', (() => {
      const n = crearRuido(azar(61));
      return (u, v, o) => {
        const mata = fbm(n, u * 6, v * 6, 6, 6, 3), hoja = n(u * 200, v * 200, 200, 200), brizna = n(u * 240, v * 60, 240, 60);
        const l = 0.82 + (mata - 0.5) * 0.34 + (hoja - 0.5) * 0.18 + (brizna - 0.5) * 0.12;
        o[0] = 118 * l; o[1] = 150 * l; o[2] = 86 * l; o[3] = 0.4 + hoja * 0.4 + brizna * 0.2;
      };
    })(), 0.5, 1);

    /* ——— Muros curvos (antecámaras, cabinas, nichos) ——— */
    // Tramo de cilindro abierto entre dos ángulos (0° = sur, 90° = este, 180° = norte).
    function arco(c, r, desde, hasta, y0, y1, color, material) {
      const largo = 2 * Math.PI * r * (hasta - desde) / 360, alto = y1 - y0;
      return el('a-cylinder', {
        position: `${c.cx} ${(y0 + y1) / 2} ${c.cz}`, radius: r, height: alto, 'open-ended': true,
        'theta-start': desde, 'theta-length': hasta - desde, 'segments-radial': Math.max(8, Math.round((hasta - desde) / 4)),
        material: material ?? { ...muroDe(color, largo, alto), side: 'double' },
      });
    }
    // Punto sobre un círculo y giro para mirar a su centro.
    const enCirculo = (c, r, angulo) => ({ x: c.cx + r * Math.sin(angulo * Math.PI / 180), z: c.cz + r * Math.cos(angulo * Math.PI / 180), giro: angulo + 180 });
    function pisoCircular(c, material) {
      const p = el('a-circle', { class: 'interactivo piso', position: `${c.cx} 0.002 ${c.cz}`, rotation: '-90 0 0', radius: c.r, segments: 64, material });
      p.dataset.tipo = 'piso';
      return p;
    }
    // Cita en un panel claro, con barra de color y firma.
    function cita(texto, firma, { fondo = '#f4f5f8', barra = '#7a8aa6', tinta = COLOR.tinta, acento = COLOR.oroTinta } = {}) {
      const [cv, g] = lienzo(1024, 600, fondo);
      g.fillStyle = barra; g.fillRect(70, 86, 6, 380);
      g.fillStyle = tinta; g.font = `italic 400 52px ${SERIF}`;
      let linea = '', y = 150;
      for (const p of texto.split(' ')) {
        const prueba = linea ? linea + ' ' + p : p;
        if (g.measureText(prueba).width > 820 && linea) { g.fillText(linea, 110, y); linea = p; y += 70; } else linea = prueba;
      }
      g.fillText(linea, 110, y);
      g.fillStyle = acento; g.font = `700 26px ${SANS}`; g.fillText(firma.toUpperCase(), 110, y + 80);
      return cv.toDataURL('image/png');
    }

    /* ——— Portada de la sala y espacios reservados ——— */
    // Tótem de bienvenida con la portada que entregó el colegio. Tocarla abre la ficha de la sala.
    // La cara de atrás lleva la bienvenida (o el resumen) de la sala.
    function totem(x, z, giro, { color = '#2c241d', marco = COLOR.oro, reverso = '#f4efe6' } = {}) {
      const cuadrada = ambiente.portadaCuadrada;
      const [w, h] = cuadrada ? [1.9, 1.9] : [2.56, 1.44];
      const y = cuadrada ? 1.75 : 1.85;
      const g = el('a-entity', { position: `${x} 0 ${z}`, rotation: `0 ${giro} 0` });
      const abajo = y - h / 2 - 0.12;
      sombra(x, 0, z, w + 0.2, 0.7, 0.4);
      el('a-box', { position: `0 ${y} 0`, width: w + 0.24, height: h + 0.24, depth: 0.14, material: { color, roughness: 0.6 } }, g);
      for (const s of [-1, 1]) {
        el('a-box', { position: `${s * (w / 2 - 0.25)} ${abajo / 2} 0`, width: 0.09, height: abajo, depth: 0.09, material: { color, roughness: 0.5, metalness: 0.2 } }, g);
        el('a-box', { position: `${s * (w / 2 - 0.25)} 0.015 0`, width: 0.16, height: 0.03, depth: 0.6, material: { color, roughness: 0.5, metalness: 0.2 } }, g);
      }
      el('a-box', { position: `0 ${y} 0.085`, width: w + 0.1, height: h + 0.1, depth: 0.02, material: { color: marco, roughness: 0.35, metalness: 0.45 } }, g);
      const imagen = el('a-plane', { class: 'interactivo', position: `0 ${y} 0.097`, width: w, height: h,
        material: { shader: 'flat', src: ambiente.portada + (cuadrada ? '.webp' : (movil ? '-720.webp' : '.webp')) } }, g);
      imagen.dataset.tipo = 'portada';
      const texto = ambiente.bienvenida ?? ambiente.resumenSala ?? '';
      if (texto) el('a-plane', { position: `0 ${y} -0.085`, rotation: '0 180 0', width: w, height: w * 600 / 1024,
        material: { shader: 'flat', src: cita(texto, `Sala ${String(ambiente.numero).padStart(2, '0')} · ${ambiente.titulo}`, { fondo: reverso }) } }, g);
      const [c, sn] = [Math.abs(Math.cos(giro * Math.PI / 180)), Math.abs(Math.sin(giro * Math.PI / 180))];
      obstaculos.push({ x, z, ancho: (c * (w + 0.24) + sn * 0.6) / 2 + 0.3, fondo: (sn * (w + 0.24) + c * 0.6) / 2 + 0.3 });
      return g;
    }
    // Marco reservado: muestra qué llegará a ese lugar. Tocarlo abre la ficha de su estación.
    const texturasReservadas = new Map();
    function texturaReservada(titulo, detalle, color) {
      const clave = titulo + detalle + color;
      if (texturasReservadas.has(clave)) return texturasReservadas.get(clave);
      const [c, g] = lienzo(384, 512, '#fbf8f2');
      g.strokeStyle = color; g.lineWidth = 3; g.setLineDash([10, 8]);
      g.strokeRect(26, 26, 332, 460);
      g.setLineDash([]);
      g.globalAlpha = 0.2; g.fillStyle = color;
      g.beginPath(); g.arc(192, 196, 74, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1; g.lineWidth = 5;
      g.beginPath(); g.moveTo(150, 172); g.lineTo(234, 172); g.moveTo(150, 200); g.lineTo(234, 200); g.moveTo(150, 228); g.lineTo(206, 228); g.stroke();
      g.textAlign = 'center'; g.fillStyle = COLOR.tinta;
      g.font = `400 34px ${SERIF}`; g.fillText(titulo, 192, 334, 300);
      g.fillStyle = COLOR.oroTinta; g.font = `700 19px ${SANS}`; g.fillText(detalle.toUpperCase(), 192, 376, 300);
      g.fillStyle = COLOR.texto2; g.font = `500 19px ${SANS}`; g.fillText('Material en preparación', 192, 440, 300);
      const src = c.toDataURL('image/png');
      texturasReservadas.set(clave, src);
      return src;
    }
    function reservado(x, y, z, giro, { indice = 0, titulo, detalle = '', color = '#8a6a44', escala = 1, luz = 0.3 } = {}) {
      const g = el('a-entity', { position: `${x} ${y} ${z}`, rotation: `0 ${giro} 0`, scale: `${escala} ${escala} 1` });
      if (luz) el('a-plane', { position: '0 0.42 0.004', width: 1.5, height: 1.9, material: { shader: 'flat', src: halo(), color: '#ffdcae', transparent: true, opacity: luz, blending: 'additive', depthWrite: false } }, g);
      el('a-box', { position: '0 0 0.025', width: 0.76, height: 1.0, depth: 0.05, material: { color: '#4a3526', roughness: 0.55 } }, g);
      const p = el('a-plane', { class: 'interactivo', position: '0 0 0.052', width: 0.68, height: 0.92, material: { shader: 'flat', src: texturaReservada(titulo ?? ambiente.fichas[indice].titulo, detalle, color) } }, g);
      p.dataset.tipo = 'estacion';
      p.dataset.indice = indice;
    }
    // Seto bajo de jardín.
    function seto(x, z, ancho, fondo, alto = 0.7) {
      caja(x, alto / 2, z, ancho, alto, fondo, { color: '#55714a', roughness: 0.95 });
      caja(x, alto + 0.02, z, ancho - 0.1, 0.06, fondo - 0.1, { color: '#62804f', roughness: 0.95 });
    }

    return { G, S, generar, roble, yeso, piedra, alfombra, terrazo, cesped, acabado, muroDe, ZOCALO, caja, piso, techo, muro, vidrio, ventana, rotulo, placa, halo, charco, cuadro, colgar, panelPilar, panelEstacion, banca, planta, arco, enCirculo, pisoCircular, cita, totem, reservado, seto };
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
      if (!m.isMesh || !m.visible || !ent || ent === escena || ent.tagName === 'A-SKY' || ent.classList.contains('interactivo') || ent.closest('[data-vivo]')) return;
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
  function entorno(escena, lienzo, colores = ['#c9dff0', '#f6efe0', '#e8d8bd', '#a98660', '#6e5038'], intensidad = 0.55) {
    const THREE = window.AFRAME?.THREE;
    const renderer = escena.renderer;
    if (!THREE?.PMREMGenerator || !renderer) return;
    const [c, g] = lienzo(512, 256, '#ccc');
    const d = g.createLinearGradient(0, 0, 0, 256);
    [0, 0.42, 0.5, 0.56, 1].forEach((paso, i) => d.addColorStop(paso, colores[i]));
    g.fillStyle = d; g.fillRect(0, 0, 512, 256);
    const textura = new THREE.CanvasTexture(c);
    textura.mapping = THREE.EquirectangularReflectionMapping;
    textura.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    escena.object3D.environment = pmrem.fromEquirectangular(textura).texture;
    if ('environmentIntensity' in escena.object3D) escena.object3D.environmentIntensity = intensidad;
    pmrem.dispose();
    textura.dispose();
  }

  window.TichMuseo = { kit, fusionar, entorno };
  window.TichPlantas = window.TichPlantas || {};
})();
