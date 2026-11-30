/* Salas del museo en 3D con A-Frame 1.8.0 (MIT), cargado solo cuando el visitante entra.
   Cada sala combina estaciones de consulta con un paisaje y una estructura propios.
   Moverse: tocar el piso, botones, o teclado (flechas / WASD). Tocar una pieza abre su ficha.
   ?kiosco muestra solo la sala a pantalla completa (pantallas del colegio y capturas);
   ?kiosco&espacio=<id> la abre en uno de sus espacios (los del selector «Ir a»). */
(() => {
  const entrar = document.querySelector('#entrar-3d');
  if (!entrar) return;
  const ambiente = JSON.parse(entrar.closest('[data-ambiente]').dataset.ambiente);
  const planLector = ambiente.numero === 1;
  // Cada sala es un museo de varios espacios: su planta (scripts/salaNN.js, sobre museo-base.js)
  // define zonas, puertas, destinos del selector «Ir a» y la construcción.
  const planta = window.TichPlantas[ambiente.numero];
  // Obras autorizadas de la Sala 01, ya validadas en el build: un cuadro con retrato por obra.
  const obrasSala = ambiente.obras ?? [];
  const obstaculos = [];
  const marco = document.querySelector('#recorrido-marco');
  const poster = document.querySelector('#recorrido-poster');
  const contenedor = document.querySelector('#escena');
  const controles = document.querySelector('#controles');
  const estado = document.querySelector('#recorrido-estado');
  const ficha = document.querySelector('#ficha');
  // Bienvenida de la sala (Sala 01): suena al entrar al recorrido, porque el visitante lo pidió con su
  // clic, y nunca al cargar la página. Usa el mismo reproductor de la cabecera; se pausa desde los
  // controles, al salir del recorrido o al cambiar de pestaña (por ejemplo, al abrir una obra).
  const voz = document.querySelector('#bienvenida-audio');
  const botonVoz = controles.querySelector('[data-mover="bienvenida"]');
  const base = entrar.dataset.base;
  const parametros = new URLSearchParams(location.search);
  const kiosco = parametros.has('kiosco');
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = window.matchMedia('(max-width: 720px)').matches;

  const COLOR = { tinta: '#0a1f4d', tintaProfunda: '#061636', papel: '#f7f3ea', oro: '#dcb468', oroTinta: '#7a561d', texto: '#1b2b4b', texto2: '#475266' };
  const PILARES = [
    { titulo: 'Leer para comprender', corto: 'La lectura abre un diálogo entre las historias y la vida.', texto: 'La lectura abre un diálogo entre las historias y la vida. Comprender, preguntar e interpretar permite que cada estudiante construya una mirada propia sobre lo que lee.', color: '#e9bb40' },
    { titulo: 'Crear para expresar', corto: 'La creación da lugar a la voz y a la imaginación.', texto: 'De lectores a creadores propone transformar la experiencia de lectura en relatos, reflexiones y producciones sonoras, audiovisuales o digitales. La creación da lugar a la voz y a la imaginación de cada estudiante.', color: '#c84045' },
    { titulo: 'Compartir para construir memoria', corto: 'Cada historia merece ser escuchada.', texto: 'Compartir las producciones autorizadas reconoce los aprendizajes y fortalece la memoria de la comunidad educativa. Cada historia merece ser escuchada y cada voz merece encontrar su lugar.', color: '#54a9d0' },
  ];
  const INICIO = planta.INICIO;

  let escena = null, camara = null, cargando = false, animacion = null, ultimoTiempo = 0;
  let aframeCargado = null;
  const teclas = new Set();

  /* ——— Texturas dibujadas en canvas con las fuentes del sitio ——— */
  const SERIF = '"Fraunces Variable", Georgia, serif';
  const SANS = '"Manrope Variable", system-ui, sans-serif';
  function lienzo(ancho, alto, fondo) {
    const c = document.createElement('canvas');
    c.width = ancho; c.height = alto;
    const g = c.getContext('2d');
    g.fillStyle = fondo; g.fillRect(0, 0, ancho, alto);
    return [c, g];
  }
  function parrafo(g, texto, x, y, ancho, alto) {
    const palabras = texto.split(' ');
    let linea = '';
    for (const p of palabras) {
      const prueba = linea ? linea + ' ' + p : p;
      if (g.measureText(prueba).width > ancho && linea) { g.fillText(linea, x, y); linea = p; y += alto; }
      else linea = prueba;
    }
    if (linea) g.fillText(linea, x, y);
    return y + alto;
  }
  function texturaPanel(p, i) {
    const [c, g] = lienzo(1120, 760, COLOR.papel);
    g.fillStyle = p.color; g.fillRect(0, 0, 1120, 18);
    g.fillStyle = COLOR.oroTinta; g.font = `700 30px ${SANS}`; g.fillText(planLector ? `PASO ${i + 1} DE 3 · PLAN LECTOR` : `ESTACIÓN 0${i + 1}`, 72, 112);
    g.fillStyle = COLOR.tinta; g.font = `400 76px ${SERIF}`;
    const y = parrafo(g, p.titulo, 72, 232, 960, 88);
    g.fillStyle = COLOR.texto2; g.font = `400 36px ${SANS}`;
    parrafo(g, p.corto, 72, y + 40, 940, 52);
    g.fillStyle = COLOR.oroTinta; g.font = `700 28px ${SANS}`; g.fillText('Toca para leer la ficha completa', 72, 690);
    return c.toDataURL('image/png');
  }
  function texturaTitulo() {
    const [c, g] = lienzo(2048, 360, 'rgba(0,0,0,0)');
    g.clearRect(0, 0, 2048, 360);
    g.textAlign = 'center';
    g.fillStyle = COLOR.oro; g.font = `700 44px ${SANS}`; g.fillText('SALA 01 · PLAN LECTOR 2026 · CALENDARIO B', 1024, 96);
    g.fillStyle = COLOR.papel; g.font = `italic 400 150px ${SERIF}`; g.fillText('De lectores a creadores', 1024, 268);
    return c.toDataURL('image/png');
  }
  // Cartela bajo cada retrato: nombre (o título) en dos líneas como máximo y curso.
  function texturaCartelaObra(o) {
    const [c, g] = lienzo(540, 180, '#fbf9f4');
    g.textAlign = 'center';
    g.fillStyle = COLOR.tinta;
    g.font = o.nombre ? `400 38px ${SERIF}` : `italic 400 36px ${SERIF}`;
    const lineas = [];
    let linea = '';
    for (const p of (o.nombre || o.titulo).split(' ')) {
      const prueba = linea ? linea + ' ' + p : p;
      if (g.measureText(prueba).width > 490 && linea) { lineas.push(linea); linea = p; } else linea = prueba;
    }
    lineas.push(linea);
    if (lineas.length > 2) lineas.splice(1, lineas.length, lineas.slice(1).join(' '));
    const inicio = lineas.length === 1 ? 70 : 52;
    lineas.forEach((l, i) => g.fillText(l, 270, inicio + i * 44, 500));
    g.fillStyle = COLOR.oroTinta; g.font = `700 22px ${SANS}`;
    const pie = [o.curso && 'CURSO ' + o.curso, o.calendario && 'CALENDARIO ' + o.calendario, o.categoria && o.categoria.toUpperCase()].filter(Boolean).join(' · ');
    g.fillText(pie, 270, inicio + lineas.length * 44 + 18, 500);
    return c.toDataURL('image/png');
  }

  /* ——— Materiales procedurales del paisaje (pasto y sombras de contacto) ———
     Se dibujan en el navegador con una semilla fija: no se descarga nada y cada visita
     ve lo mismo. Cada textura se genera una vez y se reutiliza. */
  const cacheTexturas = new Map();
  function textura(clave, dibujar) {
    if (!cacheTexturas.has(clave)) cacheTexturas.set(clave, dibujar());
    return cacheTexturas.get(clave);
  }
  function azar(semilla) {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const tono = ([r, g, b], v, k = 1) => `rgb(${Math.round(r + v)}, ${Math.round(g + v * 0.9 * k)}, ${Math.round(b + v * 0.8 * k)})`;
  function grano(g, lado, fuerza, semilla) {
    const r = azar(semilla);
    const img = g.getImageData(0, 0, lado, lado);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (r() - 0.5) * fuerza;
      img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
  }
  // Pasto o tierra a distancia: manchas suaves y briznas.
  function texturaPasto(base, semilla = 41) {
    return textura(`pasto${base}`, () => {
      const S = 512, [c, g] = lienzo(S, S, base), r = azar(semilla), col = rgb(base);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = tono(col, (r() - 0.5) * 26);
        g.globalAlpha = 0.35;
        g.beginPath();
        g.arc(r() * S, r() * S, 20 + r() * 60, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 0.5;
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = tono(col, (r() - 0.45) * 46);
        g.fillRect(r() * S, r() * S, 1.5, 3 + r() * 4);
      }
      g.globalAlpha = 1;
      grano(g, S, 10, semilla);
      return c.toDataURL('image/jpeg', 0.84);
    });
  }
  // Sombra de contacto: un degradado radial bajo cada mueble lo «asienta» en el piso.
  function texturaSombra() {
    return textura('sombra', () => {
      const [c, g] = lienzo(128, 128, 'rgba(0,0,0,0)');
      g.clearRect(0, 0, 128, 128);
      const d = g.createRadialGradient(64, 64, 6, 64, 64, 64);
      d.addColorStop(0, 'rgba(20, 14, 8, 0.6)');
      d.addColorStop(0.55, 'rgba(20, 14, 8, 0.28)');
      d.addColorStop(1, 'rgba(20, 14, 8, 0)');
      g.fillStyle = d;
      g.fillRect(0, 0, 128, 128);
      return c.toDataURL('image/png');
    });
  }
  function sombra(x, y, z, ancho, fondo, opacidad = 0.55) {
    el('a-plane', {
      position: `${x} ${y + 0.012} ${z}`, rotation: '-90 0 0', width: ancho * 1.3 + 0.35, height: fondo * 1.3 + 0.35,
      material: { shader: 'flat', src: texturaSombra(), transparent: true, opacity: opacidad, depthWrite: false },
    });
  }

  /* ——— Construcción de la sala ——— */
  // Los valores objeto (materiales con texturas data:) se asignan después de insertar el
  // elemento: como texto, A-Frame partiría la URL en el «;» de «data:image/png;base64».
  function el(tipo, atributos, padre = escena) {
    const e = document.createElement(tipo);
    const objetos = [];
    for (const [k, v] of Object.entries(atributos)) {
      if (v && typeof v === 'object') objetos.push([k, v]);
      else e.setAttribute(k, v);
    }
    padre.appendChild(e);
    for (const [k, v] of objetos) e.setAttribute(k, v);
    return e;
  }
  function construir() {
    contenedor.innerHTML = `<a-scene embedded vr-mode-ui="enabled: false" device-orientation-permission-ui="enabled: false" loading-screen="enabled: false" keyboard-shortcuts="enterVR: false" inspector="url: about:blank" light="defaultLightsEnabled: false" fog="type: linear; color: ${NEBLINA[ambiente.numero]}; near: 40; far: 170" renderer="antialias: true; anisotropy: 8; toneMapping: neutral; exposure: 1.05; maxCanvasWidth: ${movil ? 1100 : 1920}; maxCanvasHeight: ${movil ? 1100 : 1920}" cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .interactivo"><a-entity id="visitante" camera="fov: 72" look-controls="touchEnabled: true; pointerLockEnabled: false; magicWindowTrackingEnabled: false; reverseMouseDrag: false" position="${INICIO.x} ${INICIO.y} ${INICIO.z}"></a-entity></a-scene>`;
    // La cámara va en el marcado inicial: si se agrega después, A-Frame activa una cámara propia.
    escena = contenedor.querySelector('a-scene');
    camara = escena.querySelector('#visitante');
    levantarPaisaje(ambiente.numero);
    planta.construir({ el, sombra, lienzo, azar, SERIF, SANS, COLOR, PILARES, texturaPanel, texturaTitulo, texturaCartelaObra, obras: obrasSala, base, movil, reducido, obstaculos, ambiente });
    activarInteraccion();
  }


  function activarInteraccion() {
    escena.addEventListener('click', alTocar);
    escena.addEventListener('loaded', () => {
      estado.textContent = 'Sala lista. Arrastra para mirar y toca el piso para caminar.'
        + (voz && !voz.paused ? ' Suena la bienvenida: puedes pausarla en los controles.' : '')
        + (musica?.sonando ? ' Suena la música de fondo: puedes pausarla en los controles.' : '');
      window.TichMuseo.entorno(escena, lienzo, planta.cielo, planta.reflejo);
      window.TichMuseo.fusionar(escena);
      const espacio = kiosco && planta.destinos[parametros.get('espacio')];
      if (espacio) {
        camara.object3D.position.set(espacio.x, INICIO.y, espacio.z);
        const mirada = camara.components['look-controls'];
        if (mirada) mirada.yawObject.rotation.y = espacio.giro * Math.PI / 180;
      }
      document.documentElement.dataset.recorrido = 'listo';
      if (!kiosco) contenedor.focus({ preventScroll: true });
      const lienzo3d = escena.canvas;
      lienzo3d?.setAttribute('aria-hidden', 'true');
      lienzo3d?.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, y: e.clientY }; });
    }, { once: true });
    escena.addEventListener('mouseenter', (e) => { if (e.target.classList?.contains('interactivo')) escena.canvas.style.cursor = e.target.dataset.tipo === 'piso' ? 'crosshair' : 'pointer'; });
    escena.addEventListener('mouseleave', () => { if (escena.canvas) escena.canvas.style.cursor = ''; });
  }


  // Color de la neblina: el horizonte de cada paisaje, para dar profundidad a montañas y árboles.
  const NEBLINA = { 1: '#cfd9c9', 2: '#cfdcc6', 3: '#c9d2bd', 4: '#d6dcdb', 5: '#d9a990', 6: '#1c2c47' };
  const PAISAJES = {
    1: { cielo: '#74afca', horizonte: '#f4e7c4', tierra: '#8d9c6e', lejano: '#6f978b', cerca: '#718959', arbol: '#58734a' },
    2: { cielo: '#6ca8bc', horizonte: '#efe9b8', tierra: '#829a63', lejano: '#80a589', cerca: '#5e8255', arbol: '#597f42' },
    3: { cielo: '#689aab', horizonte: '#ecdbad', tierra: '#697d56', lejano: '#81a392', cerca: '#52755b', arbol: '#426b4c' },
    4: { cielo: '#739bb9', horizonte: '#ece8dc', tierra: '#a4a79d', lejano: '#819ca0', cerca: '#758d82', arbol: '#5b775d' },
    5: { cielo: '#677fab', horizonte: '#f8bc82', tierra: '#697479', lejano: '#a28791', cerca: '#556c78', arbol: '#657667' },
    6: { cielo: '#0a1837', horizonte: '#677592', tierra: '#354453', lejano: '#5b6d88', cerca: '#3e5263', arbol: '#3a5358' },
  };




  function texturaCielo(paisaje, nocturno) {
    const [c, g] = lienzo(1024, 512, paisaje.cielo);
    const gradiente = g.createLinearGradient(0, 0, 0, 512);
    gradiente.addColorStop(0, paisaje.cielo);
    gradiente.addColorStop(0.27, paisaje.cielo);
    gradiente.addColorStop(0.5, paisaje.horizonte);
    gradiente.addColorStop(0.56, paisaje.tierra);
    g.fillStyle = gradiente;
    g.fillRect(0, 0, 1024, 512);
    if (nocturno) {
      for (let i = 0; i < 165; i++) {
        const x = (i * 163.7) % 1024;
        const y = 24 + (i * 53.13) % 216;
        g.fillStyle = i % 5 ? '#c3ccdd' : '#ffe6ac';
        g.globalAlpha = 0.45 + (i % 6) / 12;
        g.beginPath();
        g.arc(x, y, i % 9 ? 0.9 : 1.6, 0, Math.PI * 2);
        g.fill();
      }
    }
    return c.toDataURL('image/jpeg', 0.86);
  }

  function arbol(x, z, escala, color, alto = 0) {
    const y = alto + escala;
    sombra(x, alto, z, escala * 1.3, escala * 1.3, 0.35);
    el('a-cylinder', {
      position: `${x} ${alto + escala * 0.63} ${z}`,
      radius: 0.08 * escala, height: escala * 1.26, color: '#6d5747', 'segments-radial': 5,
    });
    for (const [dx, dy, dz, r, tono] of [[0, 0.63, 0, 0.85, color], [-0.35, 0.36, 0.19, 0.62, color], [0.35, 0.48, -0.07, 0.61, '#789166']]) {
      el('a-icosahedron', { position: `${x + dx * escala} ${y + dy * escala} ${z + dz * escala}`, radius: r * escala, detail: 0, color: tono });
    }
  }

  function levantarPaisaje(numero) {
    const paleta = PAISAJES[numero];
    const nocturno = numero === 6;
    const terraza = numero === 5;
    const alturaSuelo = terraza ? -3.4 : -0.18;
    el('a-sky', { radius: 96, src: texturaCielo(paleta, nocturno), material: { fog: false } });
    el('a-plane', { position: `0 ${alturaSuelo} 0`, rotation: '-90 0 0', width: 160, height: 160, material: { src: texturaPasto(paleta.tierra), repeat: '48 48', roughness: 1, metalness: 0 } });

    // Dos cordones irregulares dan profundidad a la vista sin depender de panoramas remotos.
    for (const [distancia, color, altura, ancho] of [[54, paleta.lejano, terraza ? 14 : 9, 14], [36, paleta.cerca, terraza ? 7 : 4.5, 10]]) {
      for (let i = 0; i < 12; i++) {
        const azimut = i * Math.PI / 6;
        const elevacion = altura * (0.75 + (i * 7 % 5) * 0.093);
        el('a-cone', {
          position: `${Math.sin(azimut) * distancia} ${elevacion * 0.24 + alturaSuelo} ${Math.cos(azimut) * distancia}`,
          'radius-bottom': ancho + (i % 3) * 4, 'radius-top': 0.6,
          height: elevacion, 'segments-radial': 5, color, rotation: `0 ${i * 17} 0`,
        });
      }
    }

    if (nocturno) {
      const lago = planta.lago ?? { x: 0, z: -16, ancho: 26, fondo: 17 };
      el('a-plane', {
        position: `${lago.x} -0.15 ${lago.z}`, rotation: '-90 0 0', width: lago.ancho, height: lago.fondo,
        material: { color: '#4a6c86', roughness: 0.27, metalness: 0.21 },
      });
      el('a-sphere', { position: '15 12 -45', radius: 2, material: { shader: 'flat', color: '#f6e2ac' } });
    } else if (terraza) {
      el('a-sphere', { position: '8 4.2 -54', radius: 2.5, material: { shader: 'flat', color: '#ffe1a3' } });
    }

    // Árboles alrededor del edificio, fuera de su planta.
    for (const [x, z, e] of planta.arboles ?? []) arbol(x, z, e, paleta.arbol, alturaSuelo);
  }

  /* ——— Movimiento ——— */
  let arrastre = null;
  // Zonas rectangulares ({ x, z }) o circulares ({ cx, cz, r }).
  const dentro = (r, p) => (r.r ? Math.hypot(p.x - r.cx, p.z - r.cz) <= r.r : p.x >= r.x[0] && p.x <= r.x[1] && p.z >= r.z[0] && p.z <= r.z[1]);
  const libre = (p) => !obstaculos.some((o) => Math.abs(o.x - p.x) < o.ancho && Math.abs(o.z - p.z) < o.fondo);
  const distancia = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  function transitable(p) {
    return Object.values(planta.zonas).some((r) => dentro(r, p)) || planta.puertas.some((r) => dentro(r, p));
  }
  // El punto transitable más cercano: un toque fuera del área de paso camina hasta su borde.
  function cercano(p) {
    if (transitable(p)) return { x: p.x, z: p.z };
    let mejor = null;
    for (const r of Object.values(planta.zonas)) {
      const d = r.r ? Math.hypot(p.x - r.cx, p.z - r.cz) || 1 : 0;
      const q = r.r ? { x: r.cx + (p.x - r.cx) * r.r / d, z: r.cz + (p.z - r.cz) * r.r / d }
        : { x: Math.max(r.x[0], Math.min(r.x[1], p.x)), z: Math.max(r.z[0], Math.min(r.z[1], p.z)) };
      if (!mejor || distancia(p, q) < distancia(p, mejor)) mejor = q;
    }
    return mejor;
  }
  // Avanza en línea recta hasta donde haya un muro o un mueble.
  function destinoSeguro(origen, destino) {
    const pasos = Math.max(1, Math.ceil(distancia(origen, destino) / 0.2));
    let seguro = { x: origen.x, z: origen.z };
    for (let paso = 1; paso <= pasos; paso++) {
      const p = { x: origen.x + (destino.x - origen.x) * paso / pasos, z: origen.z + (destino.z - origen.z) * paso / pasos };
      if (!transitable(p) || !libre(p)) break;
      seguro = p;
    }
    return seguro;
  }
  // Primer mueble que corta el tramo, si lo hay.
  function obstaculoEn(origen, destino) {
    const pasos = Math.max(1, Math.ceil(distancia(origen, destino) / 0.2));
    for (let paso = 1; paso <= pasos; paso++) {
      const p = { x: origen.x + (destino.x - origen.x) * paso / pasos, z: origen.z + (destino.z - origen.z) * paso / pasos };
      const o = obstaculos.find((b) => Math.abs(b.x - p.x) < b.ancho && Math.abs(b.z - p.z) < b.fondo);
      if (o) return o;
      if (!transitable(p)) return null;
    }
    return null;
  }
  // Une los muebles que se tocan (una mesa con sus bancas, por ejemplo) en una sola caja.
  function grupo(o) {
    let [x0, x1, z0, z1] = [o.x - o.ancho, o.x + o.ancho, o.z - o.fondo, o.z + o.fondo];
    for (let cambio = true; cambio;) {
      cambio = false;
      for (const b of obstaculos) {
        if (b.x - b.ancho > x1 || b.x + b.ancho < x0 || b.z - b.fondo > z1 || b.z + b.fondo < z0) continue;
        const caja = [Math.min(x0, b.x - b.ancho), Math.max(x1, b.x + b.ancho), Math.min(z0, b.z - b.fondo), Math.max(z1, b.z + b.fondo)];
        if (caja.some((v, i) => v !== [x0, x1, z0, z1][i])) { [x0, x1, z0, z1] = caja; cambio = true; }
      }
    }
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, ancho: (x1 - x0) / 2, fondo: (z1 - z0) / 2 };
  }
  // Rodea un mueble (o un grupo de muebles) por una o dos de sus esquinas: la ruta más corta libre.
  function rodeo(origen, destino) {
    const primero = obstaculoEn(origen, destino);
    if (!primero) return null;
    const o = grupo(primero);
    const esquinas = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => ({ x: o.x + a * (o.ancho + 0.25), z: o.z + b * (o.fondo + 0.25) }))
      .filter((c) => transitable(c) && libre(c));
    const libreEntre = (a, b) => distancia(destinoSeguro(a, b), b) < 0.01;
    let mejor = null;
    const probar = (camino) => {
      const puntos = [origen, ...camino, destino];
      for (let i = 1; i < puntos.length; i++) if (!libreEntre(puntos[i - 1], puntos[i])) return;
      const largo = puntos.slice(1).reduce((s, q, i) => s + distancia(puntos[i], q), 0);
      if (!mejor || largo < mejor.largo) mejor = { camino, largo };
    };
    for (const c of esquinas) probar([c]);
    if (!mejor) for (const c1 of esquinas) for (const c2 of esquinas) if (c1 !== c2) probar([c1, c2]);
    return mejor?.camino ?? null;
  }
  // Paso de botones y teclado: si un muro corta el camino, se desliza a lo largo de él.
  function pasoRecto(origen, destino) {
    return [destino, { x: destino.x, z: origen.z }, { x: origen.x, z: destino.z }]
      .map((q) => destinoSeguro(origen, q))
      .reduce((a, b) => (distancia(origen, b) > distancia(origen, a) + 0.05 ? b : a));
  }
  // Sala 01: ruta que pasa por las puertas (búsqueda en anchura sobre las zonas).
  function zonasDe(p) {
    const lista = Object.keys(planta.zonas).filter((k) => dentro(planta.zonas[k], p));
    return lista.length ? lista : planta.puertas.find((d) => dentro(d, p))?.entre ?? [];
  }
  function buscarPuertas(desde, hasta) {
    const cola = [[desde, []]], vistas = new Set([desde]);
    while (cola.length) {
      const [zona, camino] = cola.shift();
      if (zona === hasta) return camino;
      for (const p of planta.puertas) {
        const i = p.entre.indexOf(zona);
        if (i < 0 || vistas.has(p.entre[1 - i])) continue;
        vistas.add(p.entre[1 - i]);
        cola.push([p.entre[1 - i], [...camino, ...(i === 0 ? [p.a, p.b] : [p.b, p.a])]]);
      }
    }
    return null;
  }
  function ruta(origen, destino) {
    let mejor = null;
    for (const a of zonasDe(origen)) {
      for (const b of zonasDe(destino)) {
        const camino = buscarPuertas(a, b);
        if (!camino) continue;
        const puntos = [...camino, destino];
        let largo = 0, previo = origen;
        for (const q of puntos) { largo += distancia(previo, q); previo = q; }
        if (!mejor || largo < mejor.largo) mejor = { puntos, largo };
      }
    }
    return mejor ? mejor.puntos : [destino];
  }
  const curva = (t) => 1 - Math.pow(1 - t, 3);
  const suave = (t) => (1 - Math.cos(Math.PI * t)) / 2;
  // Camina hasta el destino. giro (grados) orienta la vista al llegar; recto evita las rutas.
  function deslizar(destino, { giro = null, recto = false } = {}) {
    const pos = camara.object3D.position;
    cancelAnimationFrame(animacion);
    const puntos = [{ x: pos.x, z: pos.z }];
    for (const q of recto ? [pasoRecto(puntos[0], destino)] : ruta(puntos[0], cercano(destino))) {
      let previo = puntos[puntos.length - 1];
      let s = destinoSeguro(previo, q);
      const desvio = !recto && distancia(s, q) > 0.01 ? rodeo(previo, q) : null;
      if (desvio) {
        puntos.push(...desvio);
        previo = puntos[puntos.length - 1];
        s = destinoSeguro(previo, q);
      }
      if (distancia(previo, s) > 0.01) puntos.push(s);
      if (distancia(s, q) > 0.01) break;
    }
    const tramos = puntos.slice(1).map((q, i) => distancia(puntos[i], q));
    const total = tramos.reduce((a, b) => a + b, 0);
    const enRecorrido = (k) => {
      let resto = k * total;
      for (let i = 0; i < tramos.length; i++) {
        if (resto <= tramos[i] || i === tramos.length - 1) {
          const f = tramos[i] ? Math.min(1, resto / tramos[i]) : 1;
          return { x: puntos[i].x + (puntos[i + 1].x - puntos[i].x) * f, z: puntos[i].z + (puntos[i + 1].z - puntos[i].z) * f };
        }
        resto -= tramos[i];
      }
      return puntos[puntos.length - 1];
    };
    const mirada = camara.components['look-controls'];
    const yawIni = mirada?.yawObject.rotation.y ?? 0;
    const pitchIni = mirada?.pitchObject.rotation.x ?? 0;
    let yawFin = null;
    if (giro !== null && mirada) {
      yawFin = giro * Math.PI / 180;
      while (yawFin - yawIni > Math.PI) yawFin -= 2 * Math.PI;
      while (yawFin - yawIni < -Math.PI) yawFin += 2 * Math.PI;
    }
    const orientar = (k) => {
      if (yawFin === null) return;
      mirada.yawObject.rotation.y = yawIni + (yawFin - yawIni) * k;
      mirada.pitchObject.rotation.x = pitchIni * (1 - k);
    };
    if (reducido || total < 0.01) {
      const fin = puntos[puntos.length - 1];
      pos.x = fin.x; pos.z = fin.z;
      orientar(1);
      return;
    }
    const duracion = Math.min(6000, 260 + total * 260);
    const t0 = performance.now();
    const facil = puntos.length > 2 || yawFin !== null ? suave : curva;
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / duracion);
      const p = enRecorrido(facil(t));
      pos.x = p.x; pos.z = p.z;
      orientar(suave(t));
      if (t < 1) animacion = requestAnimationFrame(paso);
    };
    animacion = requestAnimationFrame(paso);
  }
  function direccion(adelante, lateral) {
    const giro = camara.object3D.rotation.y;
    return {
      x: -Math.sin(giro) * adelante + Math.cos(giro) * lateral,
      z: -Math.cos(giro) * adelante - Math.sin(giro) * lateral,
    };
  }
  function mover(accion) {
    if (!camara) return;
    const pos = camara.object3D.position;
    const pasos = { adelante: [1.4, 0], atras: [-1.4, 0], izquierda: [0, -1.2], derecha: [0, 1.2] };
    if (pasos[accion]) {
      const d = direccion(...pasos[accion]);
      deslizar({ x: pos.x + d.x, z: pos.z + d.z }, { recto: true });
    }
    if (accion === 'reiniciar') {
      const mirada = camara.components['look-controls'];
      if (mirada) { mirada.pitchObject.rotation.x = 0; mirada.yawObject.rotation.y = 0; }
      cancelAnimationFrame(animacion);
      pos.set(INICIO.x, INICIO.y, INICIO.z);
    }
  }
  function bucle(ahora) {
    const dt = Math.min(0.05, (ahora - ultimoTiempo) / 1000 || 0);
    ultimoTiempo = ahora;
    if (camara && teclas.size) {
      const adelante = (teclas.has('adelante') ? 1 : 0) - (teclas.has('atras') ? 1 : 0);
      const lateral = (teclas.has('derecha') ? 1 : 0) - (teclas.has('izquierda') ? 1 : 0);
      const d = direccion(adelante * 2.4 * dt, lateral * 2.0 * dt);
      const pos = camara.object3D.position;
      const fin = pasoRecto(pos, { x: pos.x + d.x, z: pos.z + d.z });
      pos.x = fin.x; pos.z = fin.z;
    }
    if (teclas.size) requestAnimationFrame(bucle);
  }
  // Sala 01: el selector «Ir a» camina hasta cada espacio y orienta la vista.
  const irA = controles.querySelector('#ir-a');
  irA?.addEventListener('change', () => {
    const d = planta.destinos[irA.value];
    if (d && camara) {
      estado.textContent = `Caminando hacia: ${irA.selectedOptions[0].textContent}.`;
      deslizar({ x: d.x, z: d.z }, { giro: d.giro });
    }
    irA.value = '';
  });
  const TECLAS = { ArrowUp: 'adelante', w: 'adelante', W: 'adelante', ArrowDown: 'atras', s: 'atras', S: 'atras', ArrowLeft: 'izquierda', a: 'izquierda', A: 'izquierda', ArrowRight: 'derecha', d: 'derecha', D: 'derecha' };
  document.addEventListener('keydown', (e) => {
    if (contenedor.hidden || !escena || ficha?.open) return;
    if (!kiosco && !marco.contains(document.activeElement)) return;
    if (e.target.tagName === 'SELECT' || (e.target.tagName === 'BUTTON' && !e.key.startsWith('Arrow'))) return;
    const accion = TECLAS[e.key];
    if (!accion) return;
    e.preventDefault();
    cancelAnimationFrame(animacion);
    if (!teclas.size) { ultimoTiempo = performance.now(); requestAnimationFrame(bucle); }
    teclas.add(accion);
  });
  document.addEventListener('keyup', (e) => { const accion = TECLAS[e.key]; if (accion) teclas.delete(accion); });
  window.addEventListener('blur', () => teclas.clear());

  /* ——— Interacción con piso, paneles y marcos ——— */
  function alTocar(evento) {
    const objetivo = evento.target;
    if (!objetivo?.dataset?.tipo) return;
    // Un arrastre para mirar no cuenta como toque.
    const fuente = evento.detail?.mouseEvent || evento.detail?.touchEvent?.changedTouches?.[0];
    if (arrastre && fuente && Math.hypot(fuente.clientX - arrastre.x, fuente.clientY - arrastre.y) > 8) return;
    if (objetivo.dataset.tipo === 'piso') {
      const punto = evento.detail?.intersection?.point;
      if (punto) deslizar({ x: punto.x, z: punto.z });
      return;
    }
    if (!ficha) return;
    ficha.querySelector('.ficha-extra')?.remove();
    ficha.querySelector('.ficha-retrato')?.remove();
    ficha.classList.remove('ficha-obra');
    const titulo = ficha.querySelector('#ficha-titulo');
    const datos = ficha.querySelector('#ficha-datos');
    const texto = ficha.querySelector('#ficha-texto');
    const span = (contenido) => { const s = document.createElement('span'); s.textContent = contenido; return s; };
    if (objetivo.dataset.tipo === 'portada') {
      // Portada de la sala en el tótem de bienvenida: título, bienvenida y, si existe, la edición.
      titulo.textContent = ambiente.titulo;
      datos.replaceChildren(span('Sala ' + String(ambiente.numero).padStart(2, '0')), span(ambiente.calendario));
      texto.textContent = ambiente.bienvenida ? `«${ambiente.bienvenida}»` : ambiente.resumenSala;
      if (ambiente.edicion) {
        const extra = document.createElement('div');
        extra.className = 'ficha-extra';
        const ir = document.createElement('a');
        ir.className = 'boton boton-oro';
        ir.href = ambiente.edicion;
        ir.target = '_blank';
        ir.rel = 'noopener noreferrer';
        ir.textContent = 'Leer la revista';
        ir.append(span(' (se abre en otra pestaña)'));
        ir.lastChild.className = 'visualmente-oculto';
        extra.append(ir);
        ficha.querySelector('.ficha-cuerpo').append(extra);
      }
    } else if (objetivo.dataset.tipo === 'estacion') {
      const estacion = ambiente.fichas[Number(objetivo.dataset.indice)];
      titulo.textContent = estacion.titulo;
      datos.textContent = ambiente.calendario;
      texto.textContent = estacion.texto;
    } else if (objetivo.dataset.tipo === 'pilar') {
      const i = Number(objetivo.dataset.indice);
      titulo.textContent = PILARES[i].titulo;
      datos.innerHTML = `<span>Paso ${i + 1} de 3</span><span>Plan Lector 2026</span>`;
      texto.textContent = PILARES[i].texto;
    } else if (objetivo.dataset.tipo === 'obra') {
      // Ficha de la obra: retrato, autor, título, curso, categoría, reseña y enlace.
      const o = obrasSala[Number(objetivo.dataset.indice)];
      ficha.classList.add('ficha-obra');
      if (o.retrato) {
        const foto = document.createElement('img');
        foto.className = 'ficha-retrato';
        foto.src = base + o.retrato + '-480.webp';
        foto.width = 360; foto.height = 480;
        const tipo = { obra: 'Imagen de la obra', portada: 'Portada de la obra', tarjeta: 'Tarjeta de la obra' }[o.tipoImagen];
        foto.alt = tipo ? `${tipo} «${o.titulo}»` : (o.nombre ? 'Retrato de ' + o.nombre : 'Retrato del autor de la obra');
        ficha.querySelector('.ficha-cuerpo').prepend(foto);
      }
      titulo.textContent = o.nombre || o.titulo;
      datos.replaceChildren(...[o.curso && 'Curso ' + o.curso, o.calendario && 'Calendario ' + o.calendario, o.categoria].filter(Boolean).map(span));
      texto.textContent = o.nombre ? o.titulo + (o.provisional ? ' (título provisional)' : '') : '';
      const extra = document.createElement('div');
      extra.className = 'ficha-extra';
      if (o.resena) { const p = document.createElement('p'); p.textContent = o.resena; extra.append(p); }
      if (o.enlace) {
        const ir = document.createElement('a');
        ir.className = 'boton boton-oro';
        ir.href = o.enlace;
        ir.target = '_blank';
        ir.rel = 'noopener noreferrer';
        ir.textContent = 'Ver la obra en ' + o.plataforma;
        ir.append(span(' (se abre en otra pestaña)'));
        ir.lastChild.className = 'visualmente-oculto';
        extra.append(ir);
      } else {
        const p = document.createElement('p'); p.textContent = 'Enlace por confirmar.'; extra.append(p);
      }
      ficha.querySelector('.ficha-cuerpo').append(extra);
    }
    teclas.clear();
    if (!ficha.open) ficha.showModal();
  }

  /* ——— Entrar, salir y pantalla completa ——— */
  function mostrar(visible) {
    poster.hidden = visible;
    contenedor.hidden = !visible;
    controles.hidden = !visible;
  }
  function cargarAFrame() {
    if (window.AFRAME) return Promise.resolve();
    aframeCargado ??= new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = base + 'vendor/aframe.min.js';
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        aframeCargado = null;
        reject(new Error('No se pudo cargar A-Frame'));
      };
      document.head.appendChild(script);
    });
    return aframeCargado;
  }

  /* ——— Bienvenida sonora ——— */
  function sonarBienvenida() {
    // Se llama dentro del clic del visitante, antes de cualquier espera, para que los navegadores
    // (también Safari en iPhone) permitan el sonido. Si lo bloquean, queda «Escuchar bienvenida».
    if (!voz || voz.ended || !voz.paused) return;
    voz.play().catch(() => {});
  }
  function rotularVoz() {
    if (!botonVoz) return;
    const sonando = !voz.paused && !voz.ended;
    botonVoz.dataset.sonando = String(sonando);
    botonVoz.querySelector('span').textContent = sonando ? 'Pausar bienvenida' : 'Escuchar bienvenida';
  }
  if (voz) {
    for (const evento of ['play', 'pause', 'ended']) voz.addEventListener(evento, rotularVoz);
    document.addEventListener('visibilitychange', () => { if (document.hidden) voz.pause(); });
  }

  /* ——— Música de fondo (Revista y Cápsula del Tiempo) ———
     Composiciones originales en bucle (herramientas/musica_*.py). Se reproducen con Web Audio para
     que el bucle empalme sin silencio; empieza con el clic de entrada, sube despacio y se pausa con
     el botón «Pausar música», al salir del recorrido o al cambiar de pestaña. */
  const botonMusica = controles.querySelector('[data-mover="musica"]');
  const musica = botonMusica ? { url: botonMusica.dataset.musica, ctx: null, buffer: null, fuente: null, ganancia: null, carga: null, sonando: false } : null;
  function rotularMusica() {
    botonMusica.dataset.sonando = String(musica.sonando);
    botonMusica.querySelector('span').textContent = musica.sonando ? 'Pausar música' : 'Escuchar música';
  }
  function sonarMusica() {
    if (!musica) return;
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    musica.ctx ??= new Contexto();
    // resume() va dentro del clic, antes de cualquier espera, para que el navegador lo permita.
    const reanudar = musica.ctx.resume();
    musica.sonando = true;
    rotularMusica();
    musica.carga ??= fetch(musica.url)
      .then((r) => { if (!r.ok) throw new Error('sin música'); return r.arrayBuffer(); })
      .then((datos) => new Promise((ok, mal) => musica.ctx.decodeAudioData(datos, ok, mal)))
      .then((buffer) => { musica.buffer = buffer; });
    Promise.all([reanudar, musica.carga]).then(() => {
      if (!musica.sonando) return;
      if (!musica.ganancia) { musica.ganancia = musica.ctx.createGain(); musica.ganancia.gain.value = 0.0001; musica.ganancia.connect(musica.ctx.destination); }
      if (!musica.fuente) {
        musica.fuente = musica.ctx.createBufferSource();
        musica.fuente.buffer = musica.buffer;
        musica.fuente.loop = true;
        musica.fuente.connect(musica.ganancia);
        musica.fuente.start();
      }
      const t = musica.ctx.currentTime, g = musica.ganancia.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0001, g.value), t);
      g.exponentialRampToValueAtTime(0.65, t + 2.5);
    }).catch(() => { musica.sonando = false; rotularMusica(); });
    // Si el navegador no dejó arrancar el audio (sin clic, por ejemplo en modo kiosco), el botón
    // queda como «Escuchar música».
    setTimeout(() => { if (musica.ctx.state !== 'running') { musica.sonando = false; rotularMusica(); } }, 1200);
  }
  function pausarMusica() {
    if (!musica?.ctx || !musica.sonando) return;
    musica.sonando = false;
    rotularMusica();
    if (musica.ganancia) {
      const t = musica.ctx.currentTime;
      musica.ganancia.gain.cancelScheduledValues(t);
      musica.ganancia.gain.setTargetAtTime(0.0001, t, 0.12);
    }
    setTimeout(() => { if (!musica.sonando) musica.ctx.suspend(); }, 600);
  }
  if (musica) document.addEventListener('visibilitychange', () => { if (document.hidden) pausarMusica(); });

  async function iniciar() {
    mostrar(true);
    sonarBienvenida();
    sonarMusica();
    if (escena) { escena.play(); contenedor.focus({ preventScroll: true }); return; }
    if (cargando) return;
    try {
      const prueba = document.createElement('canvas');
      if (!window.WebGLRenderingContext || !(prueba.getContext('webgl2') || prueba.getContext('webgl'))) throw new Error('sin webgl');
    } catch {
      mostrar(false);
      voz?.pause();
      pausarMusica();
      estado.textContent = 'Este dispositivo no puede mostrar la sala 3D. Los textos de la sala están a continuación.';
      return;
    }
    cargando = true;
    estado.textContent = 'Cargando la sala 3D…';
    try {
      await cargarAFrame();
      await Promise.race([
        Promise.allSettled([document.fonts.load(`400 76px ${SERIF}`), document.fonts.load(`italic 400 52px ${SERIF}`), document.fonts.load(`700 30px ${SANS}`)]),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
      if (!contenedor.hidden) construir();
    } catch {
      escena?.remove();
      escena = null;
      camara = null;
      obstaculos.length = 0;
      mostrar(false);
      voz?.pause();
      pausarMusica();
      estado.textContent = 'No se pudo iniciar la sala 3D. Puedes intentarlo de nuevo o consultar las fichas.';
    } finally {
      cargando = false;
    }
  }
  function salir() {
    if (document.fullscreenElement) document.exitFullscreen();
    teclas.clear();
    cancelAnimationFrame(animacion);
    escena?.pause();
    voz?.pause();
    pausarMusica();
    mostrar(false);
    estado.textContent = '';
    entrar.focus();
  }

  // Toda la imagen de entrada es clicable (indicación de J.L. Santos); el botón sigue siendo el
  // control accesible por teclado, y su clic llega aquí por burbujeo.
  poster.addEventListener('click', iniciar);
  controles.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    const accion = boton.dataset.mover;
    if (accion === 'cerrar') return salir();
    if (accion === 'musica') {
      if (musica.sonando) pausarMusica(); else sonarMusica();
      return;
    }
    if (accion === 'bienvenida') {
      if (voz.paused || voz.ended) voz.play().catch(() => { estado.textContent = 'El navegador no permitió reproducir la bienvenida.'; });
      else voz.pause();
      return;
    }
    if (accion === 'pantalla') {
      if (document.fullscreenElement) document.exitFullscreen();
      else marco.requestFullscreen?.().catch(() => { estado.textContent = 'La pantalla completa no está disponible en este navegador.'; });
      return;
    }
    mover(accion);
  });
  document.addEventListener('fullscreenchange', () => {
    const etiqueta = controles.querySelector('[data-mover="pantalla"] span');
    if (etiqueta) etiqueta.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
    setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
  });
  const pantallaCompleta = controles.querySelector('[data-mover="pantalla"]');
  if (!document.fullscreenEnabled && pantallaCompleta) pantallaCompleta.hidden = true;

  if (kiosco) {
    document.documentElement.classList.add('modo-kiosco');
    iniciar();
  } else if (location.hash === '#recorrido') {
    iniciar();
  }
})();
