/* Sala 01 en 3D con A-Frame 1.8.0 (MIT), cargado solo cuando el visitante entra.
   La sala: piso de madera, muro azul con los tres paneles del Plan Lector, seis marcos
   reservados con su cartela para las producciones autorizadas, una banca y luz de galería.
   Moverse: tocar el piso, botones, o teclado (flechas / WASD). Tocar una pieza abre su ficha.
   ?kiosco muestra solo la sala a pantalla completa (pantallas del colegio y capturas). */
(() => {
  const entrar = document.querySelector('#entrar-3d');
  if (!entrar) return;
  const marco = document.querySelector('#recorrido-marco');
  const poster = document.querySelector('#recorrido-poster');
  const contenedor = document.querySelector('#escena');
  const controles = document.querySelector('#controles');
  const estado = document.querySelector('#recorrido-estado');
  const ficha = document.querySelector('#ficha');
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
  // Sala de 12 × 14 m; el visitante entra por el fondo y mira hacia el muro de los paneles.
  const LIMITE = { x: 5.2, zMin: -6.0, zMax: 6.2 };
  const INICIO = { x: 0, y: 1.6, z: 5.4 };

  let escena = null, camara = null, cargando = false, animacion = null, ultimoTiempo = 0;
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
    g.fillStyle = COLOR.oroTinta; g.font = `700 30px ${SANS}`; g.fillText(`PASO ${i + 1} DE 3 · PLAN LECTOR`, 72, 112);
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
    g.fillText('Producción del Plan Lector 2026', 40, 156);
    g.fillText('Calendario B', 40, 198);
    g.fillStyle = COLOR.oroTinta; g.font = `700 26px ${SANS}`; g.fillText('POR INCORPORAR', 40, 268);
    return c.toDataURL('image/png');
  }
  function texturaPiso() {
    const [c, g] = lienzo(512, 512, '#8a6544');
    for (let fila = 0; fila < 8; fila++) {
      const desfase = (fila % 2) * 128;
      for (let col = -1; col < 3; col++) {
        const tono = 140 + Math.round(Math.sin(fila * 7 + col * 3) * 5);
        g.fillStyle = `rgb(${tono + 22}, ${tono - 8}, ${tono - 50})`;
        g.fillRect(col * 256 + desfase + 2, fila * 64 + 2, 252, 60);
      }
    }
    return c.toDataURL('image/jpeg', 0.85);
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
    contenedor.innerHTML = `<a-scene embedded vr-mode-ui="enabled: false" device-orientation-permission-ui="enabled: false" loading-screen="enabled: false" keyboard-shortcuts="enterVR: false" inspector="url: about:blank" light="defaultLightsEnabled: false" renderer="antialias: true; maxCanvasWidth: ${movil ? 1100 : 1920}; maxCanvasHeight: ${movil ? 1100 : 1920}" cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .interactivo"><a-entity id="visitante" camera="fov: 72" look-controls="touchEnabled: true; pointerLockEnabled: false; magicWindowTrackingEnabled: false; reverseMouseDrag: false" position="${INICIO.x} ${INICIO.y} ${INICIO.z}"></a-entity></a-scene>`;
    // La cámara va en el marcado inicial: si se agrega después, A-Frame activa una cámara propia.
    escena = contenedor.querySelector('a-scene');
    camara = escena.querySelector('#visitante');
    el('a-sky', { color: '#efe7d6' });
    el('a-entity', { light: 'type: ambient; color: #fff6e6; intensity: 0.95' });
    el('a-entity', { light: 'type: hemisphere; color: #fffaf0; groundColor: #b08a60; intensity: 0.75' });
    el('a-entity', { light: 'type: directional; color: #fff3df; intensity: 0.7', position: '1 6 4' });
    el('a-entity', { light: 'type: point; color: #ffe9c4; intensity: 0.8; distance: 9; decay: 1.4', position: '0 3.2 -4' });

    // Piso, techo y muros
    const piso = el('a-plane', { class: 'interactivo piso', rotation: '-90 0 0', width: 12, height: 14, material: { src: texturaPiso(), repeat: '7 9', roughness: 0.85, metalness: 0 } });
    piso.dataset.tipo = 'piso';
    el('a-plane', { rotation: '90 0 0', position: '0 3.8 0', width: 12, height: 14, color: '#f6f1e6' });
    for (const z of [-4.2, 0, 4.2]) el('a-plane', { rotation: '90 0 0', position: `0 3.79 ${z}`, width: 7, height: 0.22, material: 'shader: flat; color: #fffdf6' });
    el('a-box', { position: '0 1.9 -7', width: 12, height: 3.8, depth: 0.1, color: '#efe6d3' });
    el('a-box', { position: '0 1.9 7', width: 12, height: 3.8, depth: 0.1, color: '#efe6d3' });
    el('a-box', { position: '-6 1.9 0', width: 0.1, height: 3.8, depth: 14, color: '#f3ecdd' });
    el('a-box', { position: '6 1.9 0', width: 0.1, height: 3.8, depth: 14, color: '#f3ecdd' });
    for (const [x, z, w, d] of [[0, -6.93, 12, 0.04], [0, 6.93, 12, 0.04], [-5.93, 0, 0.04, 14], [5.93, 0, 0.04, 14]]) {
      el('a-box', { position: `${x} 0.07 ${z}`, width: w, height: 0.14, depth: d, color: '#3d3026' });
    }

    // Muro de acento con el título y los tres paneles
    el('a-box', { position: '0 1.85 -6.92', width: 10.4, height: 3.3, depth: 0.04, color: COLOR.tinta });
    el('a-plane', { position: '0 3.0 -6.89', width: 6.4, height: 1.125, material: { shader: 'flat', src: texturaTitulo(), transparent: true } });
    PILARES.forEach((p, i) => {
      const x = (i - 1) * 3.3;
      el('a-box', { position: `${x} 1.55 -6.9`, width: 2.92, height: 2.0, depth: 0.04, color: COLOR.oro });
      const panel = el('a-plane', { class: 'interactivo', position: `${x} 1.55 -6.87`, width: 2.8, height: 1.9, material: { shader: 'flat', src: texturaPanel(p, i) } });
      panel.dataset.tipo = 'pilar';
      panel.dataset.indice = i;
    });

    // Seis marcos reservados con su cartela, tres por muro lateral
    let n = 0;
    for (const lado of [-1, 1]) {
      for (const z of [-3.9, -0.5, 2.9]) {
        n++;
        const x = lado * 5.93;
        const giro = lado === -1 ? 90 : -90;
        const g = el('a-entity', { position: `${x} 0 ${z}`, rotation: `0 ${giro} 0` });
        el('a-box', { position: '0 1.75 0.04', width: 1.56, height: 1.96, depth: 0.08, color: '#b8914d' }, g);
        const obra = el('a-plane', { class: 'interactivo', position: '0 1.75 0.085', width: 1.4, height: 1.75, material: { shader: 'flat', src: texturaReservado(n) } }, g);
        obra.dataset.tipo = 'marco';
        obra.dataset.indice = n;
        el('a-plane', { position: '1.12 1.32 0.03', width: 0.48, height: 0.3, material: { shader: 'flat', src: texturaCartela(n) } }, g);
      }
    }

    // Banca central
    el('a-box', { position: '0 0.44 0.6', width: 2.4, height: 0.08, depth: 0.55, color: '#6b4c33' });
    for (const x of [-1.05, 1.05]) el('a-box', { position: `${x} 0.2 0.6`, width: 0.08, height: 0.4, depth: 0.5, color: '#2f241c' });

    // Entrada (muro trasero)
    el('a-box', { position: '0 1.3 6.92', width: 2.2, height: 2.6, depth: 0.06, color: '#d8ccb3' });

    escena.addEventListener('click', alTocar);
    escena.addEventListener('loaded', () => {
      estado.textContent = 'Sala lista. Arrastra para mirar y toca el piso para caminar.';
      document.documentElement.dataset.recorrido = 'listo';
      const lienzo3d = escena.canvas;
      lienzo3d?.setAttribute('aria-hidden', 'true');
      lienzo3d?.addEventListener('pointerdown', (e) => { arrastre = { x: e.clientX, y: e.clientY }; });
    }, { once: true });
    escena.addEventListener('mouseenter', (e) => { if (e.target.classList?.contains('interactivo')) escena.canvas.style.cursor = e.target.dataset.tipo === 'piso' ? 'crosshair' : 'pointer'; });
    escena.addEventListener('mouseleave', () => { if (escena.canvas) escena.canvas.style.cursor = ''; });
  }

  /* ——— Movimiento ——— */
  let arrastre = null;
  const limitar = (p) => ({ x: Math.max(-LIMITE.x, Math.min(LIMITE.x, p.x)), z: Math.max(LIMITE.zMin, Math.min(LIMITE.zMax, p.z)) });
  const curva = (t) => 1 - Math.pow(1 - t, 3);
  function deslizar(destino) {
    const pos = camara.object3D.position;
    const fin = limitar(destino);
    cancelAnimationFrame(animacion);
    if (reducido) { pos.x = fin.x; pos.z = fin.z; return; }
    const ini = { x: pos.x, z: pos.z };
    const distancia = Math.hypot(fin.x - ini.x, fin.z - ini.z);
    const duracion = Math.min(1600, 260 + distancia * 260);
    const t0 = performance.now();
    const paso = (ahora) => {
      const t = Math.min(1, (ahora - t0) / duracion);
      const k = curva(t);
      pos.x = ini.x + (fin.x - ini.x) * k;
      pos.z = ini.z + (fin.z - ini.z) * k;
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
      deslizar({ x: pos.x + d.x, z: pos.z + d.z });
    }
    if (accion === 'reiniciar') {
      const mirada = camara.components['look-controls'];
      if (mirada) { mirada.pitchObject.rotation.x = 0; mirada.yawObject.rotation.y = 0; }
      deslizar({ x: INICIO.x, z: INICIO.z });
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
      const fin = limitar({ x: pos.x + d.x, z: pos.z + d.z });
      pos.x = fin.x; pos.z = fin.z;
    }
    if (teclas.size) requestAnimationFrame(bucle);
  }
  const TECLAS = { ArrowUp: 'adelante', w: 'adelante', W: 'adelante', ArrowDown: 'atras', s: 'atras', S: 'atras', ArrowLeft: 'izquierda', a: 'izquierda', A: 'izquierda', ArrowRight: 'derecha', d: 'derecha', D: 'derecha' };
  document.addEventListener('keydown', (e) => {
    if (contenedor.hidden || !escena || ficha?.open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.target.tagName === 'BUTTON' && !e.key.startsWith('Arrow')) return;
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
    const titulo = ficha.querySelector('#ficha-titulo');
    const datos = ficha.querySelector('#ficha-datos');
    const texto = ficha.querySelector('#ficha-texto');
    if (objetivo.dataset.tipo === 'pilar') {
      const i = Number(objetivo.dataset.indice);
      titulo.textContent = PILARES[i].titulo;
      datos.innerHTML = `<span>Paso ${i + 1} de 3</span><span>Plan Lector 2026</span>`;
      texto.textContent = PILARES[i].texto;
    } else {
      const n = String(objetivo.dataset.indice).padStart(2, '0');
      titulo.textContent = `Espacio ${n} · Producción por incorporar`;
      datos.innerHTML = '<span>Plan Lector 2026</span><span>Calendario B</span>';
      texto.textContent = 'Este marco está reservado para una producción de los estudiantes. Se exhibirá cuando cuente con la autorización institucional y la revisión de derechos y datos personales.';
    }
    ficha.showModal();
  }

  /* ——— Entrar, salir y pantalla completa ——— */
  function mostrar(visible) {
    poster.hidden = visible;
    contenedor.hidden = !visible;
    controles.hidden = !visible;
  }
  async function iniciar() {
    mostrar(true);
    if (escena) { escena.play(); return; }
    if (cargando) return;
    try {
      const prueba = document.createElement('canvas');
      if (!window.WebGLRenderingContext || !(prueba.getContext('webgl2') || prueba.getContext('webgl'))) throw new Error('sin webgl');
    } catch {
      mostrar(false);
      estado.textContent = 'Este dispositivo no puede mostrar la sala 3D. Los textos de la sala están a continuación.';
      return;
    }
    cargando = true;
    estado.textContent = 'Cargando la sala 3D…';
    const script = document.createElement('script');
    script.src = base + 'vendor/aframe.min.js';
    script.onload = async () => {
      try {
        await Promise.race([
          Promise.all([document.fonts.load(`400 76px ${SERIF}`), document.fonts.load(`italic 400 52px ${SERIF}`), document.fonts.load(`700 30px ${SANS}`)]),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
        construir();
      } catch {
        mostrar(false);
        estado.textContent = 'No se pudo iniciar la sala 3D. Puedes leer los textos de la sala a continuación.';
      }
    };
    script.onerror = () => {
      cargando = false;
      mostrar(false);
      estado.textContent = 'No se pudo cargar la sala 3D. Revisa la conexión e inténtalo de nuevo.';
    };
    document.head.appendChild(script);
  }
  function salir() {
    if (document.fullscreenElement) document.exitFullscreen();
    teclas.clear();
    escena?.pause();
    mostrar(false);
    estado.textContent = '';
    entrar.focus();
  }

  entrar.addEventListener('click', iniciar);
  controles.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    const accion = boton.dataset.mover;
    if (accion === 'cerrar') return salir();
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
