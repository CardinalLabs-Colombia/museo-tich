/* Salas del museo en 3D con A-Frame 1.8.0 (MIT), cargado solo cuando el visitante entra.
   Cada sala combina estaciones de consulta con un paisaje y una estructura propios.
   Moverse: tocar el piso, botones, o teclado (flechas / WASD). Tocar una pieza abre su ficha.
   ?kiosco muestra solo la sala a pantalla completa (pantallas del colegio y capturas). */
(() => {
  const entrar = document.querySelector('#entrar-3d');
  if (!entrar) return;
  const ambiente = JSON.parse(entrar.closest('[data-ambiente]').dataset.ambiente);
  const planLector = ambiente.numero === 1;
  // La Sala 01 y la Cápsula tienen planta de varios espacios (scripts/sala01.js y sala06.js, sobre
  // museo-base.js); las demás salas son un solo ambiente rectangular.
  const planta = window.TichPlantas?.[ambiente.numero] ?? null;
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
  const kiosco = new URLSearchParams(location.search).has('kiosco');
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = window.matchMedia('(max-width: 720px)').matches;

  const COLOR = { tinta: '#0a1f4d', tintaProfunda: '#061636', papel: '#f7f3ea', oro: '#dcb468', oroTinta: '#7a561d', texto: '#1b2b4b', texto2: '#475266' };
  const PILARES = [
    { titulo: 'Leer para comprender', corto: 'La lectura abre un diálogo entre las historias y la vida.', texto: 'La lectura abre un diálogo entre las historias y la vida. Comprender, preguntar e interpretar permite que cada estudiante construya una mirada propia sobre lo que lee.', color: '#e9bb40' },
    { titulo: 'Crear para expresar', corto: 'La creación da lugar a la voz y a la imaginación.', texto: 'De lectores a creadores propone transformar la experiencia de lectura en relatos, reflexiones y producciones sonoras, audiovisuales o digitales. La creación da lugar a la voz y a la imaginación de cada estudiante.', color: '#c84045' },
    { titulo: 'Compartir para construir memoria', corto: 'Cada historia merece ser escuchada.', texto: 'Compartir las producciones autorizadas reconoce los aprendizajes y fortalece la memoria de la comunidad educativa. Cada historia merece ser escuchada y cada voz merece encontrar su lugar.', color: '#54a9d0' },
  ];
  const LIMITE = planta ? null : { x: ambiente.ancho / 2 - 0.55, zMin: -ambiente.fondo / 2 + 0.62, zMax: ambiente.fondo / 2 - 0.55 };
  const INICIO = planta ? planta.INICIO : { x: 0, y: 1.6, z: ambiente.inicio };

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
  function texturaReservado(n) {
    const [c, g] = lienzo(640, 800, '#efe8da');
    g.strokeStyle = '#cbbd9f'; g.lineWidth = 3; g.setLineDash([14, 12]); g.strokeRect(46, 46, 548, 708);
    g.setLineDash([]);
    g.textAlign = 'center';
    g.fillStyle = COLOR.oroTinta; g.font = `700 30px ${SANS}`; g.fillText(`ESPACIO ${String(n).padStart(2, '0')}`, 320, 330);
    g.fillStyle = COLOR.tinta; g.font = `italic 400 52px ${SERIF}`; g.fillText('Producción', 320, 410); g.fillText('por incorporar', 320, 470);
    g.fillStyle = COLOR.texto2; g.font = `400 26px ${SANS}`; g.fillText('tras la autorización institucional', 320, 540);
    return c.toDataURL('image/png');
  }
  function texturaCartela(n) {
    const [c, g] = lienzo(512, 320, '#fbf9f4');
    g.fillStyle = COLOR.tinta; g.font = `400 46px ${SERIF}`; g.fillText(`Espacio ${String(n).padStart(2, '0')}`, 40, 92);
    g.fillStyle = COLOR.texto2; g.font = `400 28px ${SANS}`;
    g.fillText(ambiente.marcos[n - 1], 40, 156, 432);
    g.fillText('Calendario B', 40, 198);
    g.fillStyle = COLOR.oroTinta; g.font = `700 26px ${SANS}`; g.fillText('POR INCORPORAR', 40, 268);
    return c.toDataURL('image/png');
  }

  /* ——— Materiales procedurales (madera, baldosa, terrazo, pasto, yeso y sombras) ———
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
  function vetas(g, r, x0, y0, ancho, alto, color, cantidad) {
    g.strokeStyle = color;
    g.lineWidth = 1;
    for (let l = 0; l < cantidad; l++) {
      const y = y0 + 3 + r() * (alto - 6);
      const onda = 14 + r() * 18;
      g.beginPath();
      g.moveTo(x0, y);
      for (let x = 0; x <= ancho; x += 12) g.lineTo(x0 + x, y + Math.sin((x + l * 41) / onda) * 1.4);
      g.stroke();
    }
  }
  // Tablas de madera: filas desplazadas, veta y juntas. Sirve para pisos y para el deck.
  function texturaTablas(base, filas = 8, semilla = 11) {
    return textura(`tablas${base}${filas}`, () => {
      const S = 512, [c, g] = lienzo(S, S, base), r = azar(semilla), col = rgb(base), alto = S / filas;
      for (let f = 0; f < filas; f++) {
        const desfase = (f % 2) * 128 + Math.floor(r() * 64);
        for (let k = -1; k < 2; k++) {
          const x0 = k * 256 + desfase;
          g.fillStyle = tono(col, (r() - 0.5) * 22);
          g.fillRect(x0, f * alto, 256, alto);
          vetas(g, r, x0, f * alto, 256, alto, 'rgba(60, 36, 18, 0.16)', 6);
          g.fillStyle = 'rgba(40, 24, 12, 0.5)';
          g.fillRect(x0, f * alto, 2, alto);
        }
        g.fillStyle = 'rgba(40, 24, 12, 0.45)';
        g.fillRect(0, f * alto, S, 2);
        g.fillRect(0, f * alto, 2, alto);
      }
      grano(g, S, 12, semilla);
      return c.toDataURL('image/jpeg', 0.86);
    });
  }
  // Veta neutra y clara: se multiplica por el color de cada mueble.
  function texturaVeta() {
    return textura('veta', () => {
      const S = 256, [c, g] = lienzo(S, S, '#ece6dd'), r = azar(5);
      vetas(g, r, 0, 0, S, S, 'rgba(90, 66, 44, 0.22)', 34);
      grano(g, S, 10, 5);
      return c.toDataURL('image/jpeg', 0.86);
    });
  }
  const madera = (color, repeat = '1 1') => ({ src: texturaVeta(), color, repeat, roughness: 0.8, metalness: 0 });
  // Baldosas o losas de piedra con junta y variación por pieza.
  function texturaBaldosa(base, piezas = 4, junta = 'rgba(70, 58, 44, 0.35)', semilla = 23) {
    return textura(`baldosa${base}${piezas}`, () => {
      const S = 512, [c, g] = lienzo(S, S, base), r = azar(semilla), col = rgb(base), l = S / piezas;
      for (let i = 0; i < piezas; i++) {
        for (let j = 0; j < piezas; j++) {
          g.fillStyle = tono(col, (r() - 0.5) * 16, 1.05);
          g.fillRect(i * l, j * l, l, l);
          for (let m = 0; m < 6; m++) {
            g.fillStyle = `rgba(255, 255, 255, ${0.03 + r() * 0.04})`;
            g.beginPath();
            g.arc(i * l + r() * l, j * l + r() * l, 8 + r() * 30, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      g.fillStyle = junta;
      for (let i = 0; i < piezas; i++) { g.fillRect(i * l, 0, 3, S); g.fillRect(0, i * l, S, 3); }
      grano(g, S, 10, semilla);
      return c.toDataURL('image/jpeg', 0.86);
    });
  }
  // Terrazo: base clara con lascas de piedra.
  function texturaTerrazo(base) {
    return textura(`terrazo${base}`, () => {
      const S = 512, [c, g] = lienzo(S, S, base), r = azar(31);
      const lascas = ['#d9dcdb', '#8e979b', '#c4b59a', '#76838a', '#eceae4'];
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = lascas[i % lascas.length];
        g.globalAlpha = 0.3 + r() * 0.35;
        const x = r() * S, y = r() * S, t = 1 + r() * 2.6;
        g.beginPath();
        g.moveTo(x, y - t); g.lineTo(x + t, y); g.lineTo(x + t * 0.3, y + t); g.lineTo(x - t, y + t * 0.2);
        g.fill();
      }
      g.globalAlpha = 1;
      grano(g, S, 8, 31);
      return c.toDataURL('image/jpeg', 0.86);
    });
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
  // Yeso: manchas muy suaves para que los muros no se vean de plástico.
  function texturaYeso() {
    return textura('yeso', () => {
      const S = 256, [c, g] = lienzo(S, S, '#f4f1ec'), r = azar(53);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255, 255, 255' : '120, 104, 84'}, 0.035)`;
        g.beginPath();
        g.arc(r() * S, r() * S, 12 + r() * 50, 0, Math.PI * 2);
        g.fill();
      }
      grano(g, S, 7, 53);
      return c.toDataURL('image/jpeg', 0.88);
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
  // Material de piso por sala: madera, baldosa de consulta, deck, terrazo, piedra o parquet.
  function materialPiso(numero, color, ancho, fondo) {
    const rep = (m) => `${Math.max(1, Math.round(ancho / m))} ${Math.max(1, Math.round(fondo / m))}`;
    const comun = { roughness: 0.82, metalness: 0, anisotropy: 8 };
    if (numero === 2) return { ...comun, src: texturaBaldosa(color, 4), repeat: rep(2.4) };
    if (numero === 3) return { ...comun, src: texturaTablas(color, 14, 17), repeat: rep(3.2) };
    if (numero === 4) return { ...comun, src: texturaTerrazo(color), repeat: rep(1.6), roughness: 0.6 };
    if (numero === 5) return { ...comun, src: texturaBaldosa(color, 2, 'rgba(90, 76, 58, 0.3)', 29), repeat: rep(3) };
    if (numero === 6) return { ...comun, src: texturaTablas(color, 10, 19), repeat: rep(2) };
    return { ...comun, src: texturaTablas(color, 8), repeat: rep(2) };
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
    contenedor.innerHTML = `<a-scene embedded vr-mode-ui="enabled: false" device-orientation-permission-ui="enabled: false" loading-screen="enabled: false" keyboard-shortcuts="enterVR: false" inspector="url: about:blank" light="defaultLightsEnabled: false" fog="type: linear; color: ${NEBLINA[ambiente.numero]}; near: ${planta ? 40 : 22}; far: ${planta ? 170 : 150}" renderer="antialias: true; anisotropy: 8;${planta ? ' toneMapping: neutral; exposure: 1.05;' : ''} maxCanvasWidth: ${movil ? 1100 : 1920}; maxCanvasHeight: ${movil ? 1100 : 1920}" cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .interactivo"><a-entity id="visitante" camera="fov: 72" look-controls="touchEnabled: true; pointerLockEnabled: false; magicWindowTrackingEnabled: false; reverseMouseDrag: false" position="${INICIO.x} ${INICIO.y} ${INICIO.z}"></a-entity></a-scene>`;
    // La cámara va en el marcado inicial: si se agrega después, A-Frame activa una cámara propia.
    escena = contenedor.querySelector('a-scene');
    camara = escena.querySelector('#visitante');
    levantarPaisaje(ambiente.numero);
    if (planta) planta.construir({ el, sombra, lienzo, azar, SERIF, SANS, COLOR, PILARES, texturaPanel, texturaTitulo, texturaCartelaObra, obras: obrasSala, base, movil, reducido, obstaculos, ambiente });
    else construirAmbiente();
    activarInteraccion();
  }

  // Un cuadro por obra en dos muros corridos, a dos alturas. El muro llega a 3 m y deja ver el
  // cielo por la parte alta de los ventanales. Tocar la imagen o su cartela abre la ficha.
  // muro: distancia del centro de la sala al eje del muro; centro y largo: tramo en z.
  function construirMurosRetratos({ muro, centro, largo }) {
    for (const lado of [-1, 1]) {
      el('a-box', { position: `${lado * muro} 1.5 ${centro}`, width: 0.12, height: 3.0, depth: largo, material: { src: texturaYeso(), color: '#f1e9d8', repeat: '4 1' } });
      el('a-box', { position: `${lado * (muro - 0.065)} 0.06 ${centro}`, width: 0.02, height: 0.12, depth: largo, color: '#3d3026' });
    }
    const porMuro = Math.ceil(obrasSala.length / 2);
    const columnas = Math.max(1, Math.ceil(porMuro / 2));
    const paso = Math.min(1.0, (largo - 1) / columnas);
    const escala = Math.min(1, (paso - 0.12) / 0.7);
    const mitad = (columnas - 1) * paso / 2;
    const tamano = movil ? '320' : '480';
    obrasSala.forEach((o, i) => {
      const lado = i < porMuro ? -1 : 1;
      const k = lado === -1 ? i : i - porMuro;
      const columna = Math.floor(k / 2);
      // Muro izquierdo: desde la entrada hacia el muro azul; derecho: de vuelta hacia la entrada.
      const z = centro + (lado === -1 ? mitad - columna * paso : -mitad + columna * paso);
      const y = k % 2 === 0 ? 2.33 : 1.15;
      const g = el('a-entity', { position: `${lado * (muro - 0.07)} ${y} ${z}`, rotation: `0 ${lado === -1 ? 90 : -90} 0`, scale: `${escala} ${escala} 1` });
      el('a-box', { position: '0 0 0.025', width: 0.7, height: 1.06, depth: 0.05, material: madera('#4a3526', '1 1') }, g);
      el('a-plane', { position: '0 0 0.052', width: 0.62, height: 0.98, material: { shader: 'flat', color: '#fbf9f4' } }, g);
      const foto = el('a-plane', { class: 'interactivo', position: '0 0.09 0.056', width: 0.54, height: 0.72,
        material: o.retrato ? { shader: 'flat', src: base + o.retrato + '-' + tamano + '.webp' } : { shader: 'flat', color: '#eee7d8' } }, g);
      if (!o.retrato) el('a-plane', { position: '0 0.09 0.058', width: 0.26, height: 0.26, material: { shader: 'flat', src: base + 'recursos/emblema.png', transparent: true, opacity: 0.55 } }, g);
      const cartela = el('a-plane', { class: 'interactivo', position: '0 -0.38 0.056', width: 0.54, height: 0.18, material: { shader: 'flat', src: texturaCartelaObra(o) } }, g);
      for (const parte of [foto, cartela]) { parte.dataset.tipo = 'obra'; parte.dataset.indice = i; }
    });
  }

  function activarInteraccion() {
    escena.addEventListener('click', alTocar);
    escena.addEventListener('loaded', () => {
      estado.textContent = 'Sala lista. Arrastra para mirar y toca el piso para caminar.'
        + (voz && !voz.paused ? ' Suena la bienvenida: puedes pausarla en los controles.' : '')
        + (musica?.sonando ? ' Suena la música de la cápsula: puedes pausarla en los controles.' : '');
      if (planta) { window.TichMuseo.entorno(escena, lienzo, planta.cielo, planta.reflejo); window.TichMuseo.fusionar(escena); }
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

  function prisma(x, y, z, width, height, depth, color, rotation = '0 0 0') {
    return el('a-box', { position: `${x} ${y} ${z}`, width, height, depth, color, rotation });
  }

  function vidrio(x, y, z, ancho, alto, rotation, opacidad = 0.16, padre = escena) {
    el('a-plane', {
      position: `${x} ${y} ${z}`, rotation, width: ancho, height: alto,
      material: { shader: 'flat', color: '#bbd9e4', opacity: opacidad, transparent: true, depthWrite: false, side: 'double' },
    }, padre);
  }

  function ventanal(lado, x, fondo, alto, color, columnas = 5) {
    vidrio(lado * x, alto / 2, 0, fondo, alto, `0 ${lado * -90} 0`);
    for (let i = 0; i <= columnas; i++) {
      const z = -fondo / 2 + i * fondo / columnas;
      prisma(lado * x, alto / 2, z, 0.12, alto, 0.12, color);
    }
    for (const y of [0.1, alto - 0.08]) prisma(lado * x, y, 0, 0.14, 0.15, fondo, color);
  }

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

    if (numero === 4) {
      prisma(0, -0.13, -11, 26, 0.08, 15, '#d4cec0');
      for (const z of [-8, -11, -14, -17]) prisma(0, -0.081, z, 26, 0.01, 0.04, '#969b99');
      for (const x of [-11, -6, 8, 13]) {
        const alto = 4.2 + Math.abs(x % 3) * 1.4;
        const z = -20 + (x % 3) * 1.3;
        prisma(x, alto / 2, z, 3.6, alto, 2.4, x % 2 ? '#b4bebc' : '#d6c7ae');
        for (let y = 1.5; y < alto - 0.5; y += 1.1) prisma(x, y, z + 1.23, 2.7, 0.48, 0.03, '#697f8a');
      }
    }

    if (nocturno) {
      const lago = planta?.lago ?? { x: 0, z: -16, ancho: 26, fondo: 17 };
      el('a-plane', {
        position: `${lago.x} -0.15 ${lago.z}`, rotation: '-90 0 0', width: lago.ancho, height: lago.fondo,
        material: { color: '#4a6c86', roughness: 0.27, metalness: 0.21 },
      });
      el('a-sphere', { position: '15 12 -45', radius: 2, material: { shader: 'flat', color: '#f6e2ac' } });
    } else if (terraza) {
      el('a-sphere', { position: '8 4.2 -54', radius: 2.5, material: { shader: 'flat', color: '#ffe1a3' } });
    }

    if (planta?.arboles) {
      // Árboles alrededor del edificio, fuera de su planta.
      for (const [x, z, e] of planta.arboles) arbol(x, z, e, paleta.arbol, alturaSuelo);
    } else if (!terraza) {
      for (let i = 0; i < 16; i++) {
        const lado = i % 2 ? 1 : -1;
        const x = lado * (8 + (i * 3 % 7));
        const z = -14 + i * 1.9;
        arbol(x, z, 1.05 + (i * 11 % 6) * 0.18, paleta.arbol, alturaSuelo);
      }
      if (!nocturno && numero !== 4) {
        for (const x of [-6, -2.5, 2.5, 6]) arbol(x, -12 - Math.abs(x), 1.4, paleta.arbol, alturaSuelo);
      }
    }
  }

  function estructuraAmbiente({ numero, ancho, fondo, alto, fondoMuro, muro, mueble, luz }) {
    const lateral = ancho / 2;
    const frente = -fondo / 2;
    const marco = numero === 2 ? '#754735' : '#2c414f';

    if (numero === 3 || numero === 5) {
      // La tarima y sus bordes indican dónde se puede caminar en el exterior.
      prisma(0, -0.15, 0, ancho + 0.42, 0.3, fondo + 0.42, muro);
      for (const lado of [-1, 1]) prisma(lado * lateral, 0.19, 0, 0.18, 0.38, fondo, mueble);
      prisma(0, 0.19, frente, ancho, 0.38, 0.18, mueble);
      prisma(0, 0.19, -frente, ancho, 0.38, 0.18, mueble);
      if (numero === 3) {
        for (const x of [-lateral + 0.18, lateral - 0.18]) {
          for (const z of [-4.9, 0, 4.9]) prisma(x, alto / 2, z, 0.19, alto, 0.19, '#78593e');
          prisma(x, alto, 0, 0.26, 0.24, fondo, '#866549');
        }
        for (let z = -5.3; z < 5.9; z += 0.64) prisma(0, alto + 0.15, z, ancho + 0.4, 0.13, 0.14, '#a47c56');
      }
      // El rótulo ocupa solo la parte central y deja el horizonte a la vista.
      prisma(0, alto - 0.48, frente + 0.04, 6.04, 0.96, 0.04, fondoMuro);
      if (numero === 5) {
        for (const x of [-2.96, 2.96]) prisma(x, (alto - 0.65) / 2, frente + 0.03, 0.1, alto - 0.65, 0.1, mueble);
      }
      return;
    }

    for (const lado of [-1, 1]) ventanal(lado, lateral, fondo, alto, marco);
    for (const lado of [-1, 1]) {
      const z = lado * fondo / 2;
      vidrio(0, alto / 2, z, ancho, alto, '0 0 0', 0.12);
      for (const x of [-lateral, -lateral / 2, 0, lateral / 2, lateral]) prisma(x, alto / 2, z, 0.13, alto, 0.13, marco);
      for (const y of [0.09, alto - 0.06]) prisma(0, y, z, ancho, 0.14, 0.14, marco);
    }
    prisma(0, alto - 0.48, frente + 0.04, 6.04, 0.96, 0.04, fondoMuro);

    if (numero === 2) {
      const inclinacion = 13;
      const ala = lateral / Math.cos(inclinacion * Math.PI / 180);
      const centroY = alto + lateral * Math.tan(inclinacion * Math.PI / 180) / 2;
      for (const lado of [-1, 1]) {
        const estructura = el('a-entity', { position: `${lado * lateral / 2} ${centroY} 0`, rotation: `0 0 ${lado * -inclinacion}` });
        vidrio(0, 0, 0, ala, fondo, '90 0 0', 0.12, estructura);
        for (const z of [frente, -2.7, 0, 2.7, -frente]) prisma(lado * lateral / 2, centroY, z, ala, 0.14, 0.13, marco, `0 0 ${lado * -inclinacion}`);
      }
    } else if (numero === 6) {
      vidrio(0, alto, 0, ancho, fondo, '90 0 0', 0.09);
      for (const x of [-lateral, -2.8, 0, 2.8, lateral]) prisma(x, alto, 0, 0.14, 0.14, fondo, marco);
    } else {
      el('a-box', { position: `0 ${alto + 0.06} 0`, width: ancho + 0.5, height: 0.18, depth: fondo + 0.4, material: { shader: 'flat', color: '#e4e1d8' } });
    }
    for (const z of [frente + 1.5, 0, -frente - 1.5]) {
      el('a-plane', { rotation: '90 0 0', position: `0 ${alto - 0.045} ${z}`, width: ancho * 0.55, height: 0.09, material: { shader: 'flat', color: luz } });
    }
  }

  function construirAmbiente() {
    const { numero, ancho, fondo, alto, muro, fondoMuro, piso, mueble, luz, fichas } = ambiente;
    const frente = -fondo / 2;
    const lateral = ancho / 2;
    const metal = '#b89457';
    const papel = '#f7f3ea';

    function caja(x, y, z, width, height, depth, color, padre = escena, rotation = '0 0 0') {
      const acabado = typeof color === 'string' ? { color } : { material: color };
      return el('a-box', { position: `${x} ${y} ${z}`, width, height, depth, rotation, ...acabado }, padre);
    }
    function plano(x, y, z, width, height, material) {
      return el('a-plane', { position: `${x} ${y} ${z}`, width, height, material });
    }
    function cilindro(x, y, z, radius, height, color) {
      return el('a-cylinder', { position: `${x} ${y} ${z}`, radius, height, color, 'segments-radial': 24 });
    }
    function muebleSolido(x, z, ancho, fondo) {
      obstaculos.push({ x, z, ancho: ancho / 2 + 0.35, fondo: fondo / 2 + 0.35 });
      sombra(x, 0, z, ancho, fondo);
    }

    const suelo = el('a-plane', { class: 'interactivo piso', position: '0 0.002 0', rotation: '-90 0 0', width: ancho, height: fondo, material: materialPiso(numero, piso, ancho, fondo) });
    suelo.dataset.tipo = 'piso';
    estructuraAmbiente(ambiente);
    // Luz de cielo (hemisférica) + sol bajo: volúmenes legibles sin perder la claridad.
    el('a-entity', { light: `type: ambient; color: ${luz}; intensity: 0.6` });
    el('a-entity', { light: `type: hemisphere; color: #f4f8ff; groundColor: ${piso}; intensity: 0.8` });
    el('a-entity', { light: 'type: directional; color: #fff6e8; intensity: 1.05', position: '3 6 4' });

    const nombre = lienzo(1536, 256, fondoMuro);
    nombre[1].textAlign = 'center';
    nombre[1].fillStyle = '#f3d592';
    nombre[1].font = `600 92px ${SERIF}`;
    nombre[1].fillText(ambiente.nombre, 768, 160, 1420);
    plano(0, alto - 0.47, frente + 0.07, 6, 1, { shader: 'flat', src: nombre[0].toDataURL('image/png') });

    const centros = [-ancho * 0.28, 0, ancho * 0.28];
    function mural(lado, z, ancho, alto, dibujar) {
      const [canvas, ctx] = lienzo(640, 400, fondoMuro);
      ctx.strokeStyle = '#e7c78c';
      ctx.fillStyle = '#e7c78c';
      dibujar(ctx);
      el('a-plane', {
        position: `${lado * (lateral - 0.075)} 1.92 ${z}`,
        rotation: `0 ${lado * -90} 0`,
        width: ancho, height: alto,
        material: { shader: 'flat', src: canvas.toDataURL('image/png') },
      });
    }

    // Cada ambiente organiza su mobiliario alrededor de los tres temas de consulta.
    if (numero === 2) {
      for (const x of centros) {
        caja(x, 1.45, frente + 0.26, 2.65, 2.45, 0.37, madera(mueble));
        for (const y of [0.35, 1.05, 2.55]) caja(x, y, frente + 0.5, 2.75, 0.1, 0.46, metal);
        for (let i = 0; i < 5; i++) caja(x - 0.88 + i * 0.39, 0.68, frente + 0.46, 0.27, 0.52 + (i % 2) * 0.12, 0.16, i % 2 ? '#caad80' : '#e7d8bd');
      }
      for (const lado of [-1, 1]) mural(lado, -1.5, 3.2, 2, (g) => {
        for (let i = 0; i < 3; i++) {
          const x = 48 + i * 197;
          g.strokeRect(x, 55, 154, 290);
          g.fillRect(x + 18, 85, 118, 36);
          for (let fila = 0; fila < 5; fila++) g.fillRect(x + 18, 160 + fila * 30, 118 - (fila % 3) * 14, 4);
        }
      });
      for (const x of [-2.4, 2.4]) {
        caja(x, 0.48, -0.7, 1.7, 0.96, 0.54, madera(mueble));
        caja(x, 1.0, -0.7, 2, 0.12, 0.93, '#d2bb97', escena, '12 0 0');
        caja(x, 1.09, -0.7, 1.16, 0.035, 0.62, papel, escena, '12 0 0');
        muebleSolido(x, -0.7, 2, 1);
      }
    } else if (numero === 3) {
      for (const x of centros) {
        caja(x, 0.5, frente + 0.8, 2, 0.95, 0.92, mueble);
        caja(x, 1.01, frente + 0.8, 2.1, 0.1, 1.0, madera('#bd966b', '2 1'));
        muebleSolido(x, frente + 0.8, 2.1, 1);
      }
      caja(0, 2.65, frente + 0.18, 4.3, 0.21, 0.18, mueble);
      for (let i = 0; i < 21; i++) {
        const alturaBarra = 0.03 + Math.pow(Math.sin(i * 0.68), 2) * 0.12;
        caja((i - 10) * 0.16, 2.65, frente + 0.29, 0.05, alturaBarra, 0.04, '#dbc194');
      }
      cilindro(0, 0.36, -0.4, 0.62, 0.72, mueble);
      el('a-cylinder', { position: '0 0.76 -0.4', radius: 0.86, height: 0.11, 'segments-radial': 24, material: madera('#bd966b') });
      muebleSolido(0, -0.4, 1.72, 1.72);
    } else if (numero === 4) {
      caja(0, 1.83, frente + 0.21, ancho - 2.4, 1.66, 0.25, '#6985a2');
      caja(0, 1.06, frente + 0.4, ancho - 2.2, 0.1, 0.34, '#e0c383');
      mural(-1, -1.6, 3.8, 2.35, (g) => {
        g.font = `700 48px ${SERIF}`;
        g.fillText('Mesa de edición', 52, 100);
        g.fillRect(52, 132, 536, 5);
        g.strokeRect(52, 173, 225, 174);
        for (let fila = 0; fila < 6; fila++) g.fillRect(311, 173 + 33 * fila, 265 - (fila % 3) * 20, 5);
      });
      for (const x of [-3.8, 3.8]) {
        caja(x, 0.48, -1.05, 2.65, 0.92, 0.67, mueble);
        caja(x, 1.0, -1.05, 2.95, 0.11, 1.08, '#eee4cd');
        caja(x - 0.36, 1.33, -1.23, 0.82, 0.46, 0.07, fondoMuro);
        muebleSolido(x, -1.05, 2.95, 1.08);
      }
    } else if (numero === 5) {
      for (const x of centros) {
        for (const pie of [-1.18, 1.18]) caja(x + pie, 0.75, frente + 0.34, 0.09, 1.5, 0.1, metal);
        caja(x, 0.43, frente + 1.4, 1.2, 0.86, 1.14, '#e9dac1');
        caja(x, 0.88, frente + 1.4, 1.26, 0.06, 1.2, metal);
        muebleSolido(x, frente + 1.4, 1.26, 1.2);
      }
      caja(0, 0.24, 0.85, 2.3, 0.48, 0.7, madera('#8a6744', '2 1'));
      muebleSolido(0, 0.85, 2.3, 0.7);
    } else if (numero === 6) {
      for (const lado of [-1, 1]) {
        const x = lado * (lateral - 0.46);
        for (const z of obrasSala.length ? [-4.5, -2.45] : [-4.5, -2.45, -0.4]) {
          caja(x, 1.63, z, 0.66, 2.95, 1.75, madera(mueble, '1 2'));
          for (const y of [0.55, 1.15, 1.75, 2.35]) {
            caja(x - lado * 0.15, y, z, 0.81, 0.06, 1.77, metal);
            for (const offset of [-0.47, 0, 0.47]) caja(x - lado * 0.29, y + 0.18, z + offset, 0.45, 0.3, 0.39, offset ? '#d4b687' : '#eadcc2');
          }
          muebleSolido(x, z, 0.81, 1.77);
        }
      }
      caja(0, 0.42, -0.3, 2.3, 0.84, 1.03, madera(mueble, '2 1'));
      caja(0, 0.88, -0.3, 2.48, 0.11, 1.17, metal);
      caja(0, 1.06, -0.3, 1.45, 0.26, 0.66, '#344956');
      muebleSolido(0, -0.3, 2.48, 1.17);
      if (obrasSala.length) construirMurosRetratos({ muro: lateral - 0.06, centro: 2.5, largo: 7.4 });
    }

    fichas.forEach((ficha, indice) => {
      const x = centros[indice];
      const z = frente + (numero === 2 ? 0.54 : 0.44);
      if (numero === 3) caja(x, 1.3, z - 0.1, 0.15, 2.55, 0.14, mueble);
      const panelAncho = numero === 3 ? 2.18 : 2.6;
      caja(x, 1.84, z - 0.04, panelAncho + 0.13, 1.53, 0.07, metal);
      const corto = obrasSala.length ? ficha.texto.split(': ')[0].split('. ')[0].replace(/\.$/, '') + '.' : 'Espacio reservado para contenidos autorizados.';
      const textura = texturaPanel({ ...ficha, corto, color: metal }, indice);
      const panel = plano(x, 1.84, z, panelAncho, 1.43, { shader: 'flat', src: textura });
      panel.classList.add('interactivo');
      panel.dataset.tipo = 'estacion';
      panel.dataset.indice = indice;
    });
  }

  /* ——— Movimiento ——— */
  let arrastre = null;
  // Zonas rectangulares ({ x, z }) o circulares ({ cx, cz, r }).
  const dentro = (r, p) => (r.r ? Math.hypot(p.x - r.cx, p.z - r.cz) <= r.r : p.x >= r.x[0] && p.x <= r.x[1] && p.z >= r.z[0] && p.z <= r.z[1]);
  const libre = (p) => !obstaculos.some((o) => Math.abs(o.x - p.x) < o.ancho && Math.abs(o.z - p.z) < o.fondo);
  const distancia = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  function transitable(p) {
    if (!planta) return p.x >= -LIMITE.x && p.x <= LIMITE.x && p.z >= LIMITE.zMin && p.z <= LIMITE.zMax;
    return Object.values(planta.zonas).some((r) => dentro(r, p)) || planta.puertas.some((r) => dentro(r, p));
  }
  // El punto transitable más cercano: un toque fuera del área de paso camina hasta su borde.
  function cercano(p) {
    if (!planta) return { x: Math.max(-LIMITE.x, Math.min(LIMITE.x, p.x)), z: Math.max(LIMITE.zMin, Math.min(LIMITE.zMax, p.z)) };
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
  // Rodea un mueble por una o dos de sus esquinas (la ruta más corta que quede libre).
  function rodeo(origen, destino) {
    const o = obstaculoEn(origen, destino);
    if (!o) return null;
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
    if (!planta) return [destino];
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
    const d = planta?.destinos[irA.value];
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
    if (objetivo.dataset.tipo === 'estacion') {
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
    } else {
      const n = Number(objetivo.dataset.indice);
      titulo.textContent = ambiente.marcos[n - 1];
      datos.replaceChildren(span('Plan Lector 2026'), span('Calendario B'));
      texto.textContent = 'Este marco está reservado para una producción de los estudiantes. Se exhibirá cuando cuente con la autorización institucional y la revisión de derechos y datos personales.';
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

  /* ——— Música de fondo (Cápsula del Tiempo) ———
     Composición original en bucle (herramientas/musica_capsula.py). Se reproduce con Web Audio para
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
