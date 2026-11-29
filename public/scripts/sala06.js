/* Cápsula del Tiempo 2026: un recorrido de cuatro espacios bajo el cielo nocturno.
   Antecámara circular con la cápsula (sur) → galería abovedada con nichos curvos para los retratos →
   archivo de memoria con las tarjetas (este) → observatorio de Calendario A bajo una cúpula de vidrio
   (norte). Sigue la guía de J.L. Santos: paredes claras, luz suave, módulos redondeados y obras
   agrupadas en nichos. Medidas en metros; se entra por el sur (+z) mirando al norte (−z).
   Las piezas comunes (texturas, muros, cuadros, fusión) están en museo-base.js. */
(() => {
  const ANTE = { cx: 0, cz: 7.5, r: 6 };
  const OBS = { cx: 0, cz: -20, r: 6 };
  const zonas = {
    antecamara: { cx: ANTE.cx, cz: ANTE.cz, r: 5.4 },
    galeria: { x: [-3.05, 3.05], z: [-13.55, 1.05] },
    archivo: { x: [3.95, 11.05], z: [-13.55, -7.05] },
    observatorio: { cx: OBS.cx, cz: OBS.cz, r: 5.35 },
  };
  const puertas = [
    { entre: ['antecamara', 'galeria'], x: [-1.15, 1.15], z: [0.8, 2.6], a: { x: 0, z: 2.7 }, b: { x: 0, z: 0.7 } },
    { entre: ['galeria', 'archivo'], x: [2.8, 4.2], z: [-10.85, -8.75], a: { x: 2.9, z: -9.8 }, b: { x: 4.3, z: -9.8 } },
    { entre: ['galeria', 'observatorio'], x: [-1.35, 1.35], z: [-14.8, -13.3], a: { x: 0, z: -13.2 }, b: { x: 0, z: -14.9 } },
  ];
  const destinos = {
    antecamara: { x: 0, z: 12.2, giro: 0 },
    galeria: { x: 0, z: 0.4, giro: 0 },
    archivo: { x: 5.2, z: -9.8, giro: -90 },
    observatorio: { x: 0, z: -15.2, giro: 0 },
  };
  const INICIO = { x: 0, y: 1.6, z: 12.3 };

  // Árboles en un anillo alrededor del edificio, sin tocar el lago del norte.
  const arboles = Array.from({ length: 22 }, (_, i) => {
    const a = i / 22 * Math.PI * 2 + 0.15;
    return [2 + Math.sin(a) * (25 + (i * 7 % 4)), -6 + Math.cos(a) * (26 + (i * 5 % 3)), 1.2 + (i * 11 % 6) * 0.2];
  }).filter(([x, z]) => !(z < -22 && Math.abs(x) < 25)).concat([[-26, -30, 1.6], [26, -31, 1.5], [-24, -40, 1.8], [25, -42, 1.7], [-9, 15, 1.2], [9, 16, 1.3]]);

  function construir(api) {
    const { el, sombra, lienzo, SERIF, SANS, COLOR, obras, obstaculos, ambiente, reducido } = api;
    const { G, acabado, roble, terrazo, muroDe, caja, piso, techo, muro, rotulo, placa, charco, cuadro, colgar, panelEstacion } = window.TichMuseo.kit(api);
    const BLANCO = '#f4f5f8', CIAN = '#a8dcff', ORO = '#e7c27d';
    const claro = () => terrazo('claro', [236, 236, 232], [[188, 195, 206], [214, 205, 188], [160, 170, 184], [248, 248, 246]]);
    const oscuro = () => terrazo('oscuro', [26, 36, 62], [[222, 200, 150], [176, 190, 214], [86, 108, 150], [240, 232, 206]]);
    const brillo = (color, intensidad = 1) => ({ shader: 'flat', color, ...(intensidad < 1 ? { opacity: intensidad, transparent: true } : {}) });

    // Muro curvo: tramo de cilindro abierto entre dos ángulos (0° = sur, 90° = este, 180° = norte).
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
    const pisoCircular = (c, material) => {
      const p = el('a-circle', { class: 'interactivo piso', position: `${c.cx} 0.002 ${c.cz}`, rotation: '-90 0 0', radius: c.r, 'segments': 64, material });
      p.dataset.tipo = 'piso';
    };
    function cita(texto, firma) {
      const [cv, g] = lienzo(1024, 600, '#f4f5f8');
      g.fillStyle = '#7a8aa6'; g.fillRect(70, 86, 6, 380);
      g.fillStyle = COLOR.tinta; g.font = `italic 400 52px ${SERIF}`;
      let linea = '', y = 150;
      for (const p of texto.split(' ')) {
        const prueba = linea ? linea + ' ' + p : p;
        if (g.measureText(prueba).width > 820 && linea) { g.fillText(linea, 110, y); linea = p; y += 70; } else linea = prueba;
      }
      g.fillText(linea, 110, y);
      g.fillStyle = COLOR.oroTinta; g.font = `700 26px ${SANS}`; g.fillText(firma.toUpperCase(), 110, y + 80);
      return cv.toDataURL('image/png');
    }
    const lista = obras.map((o, i) => [o, i]);
    const retratos = lista.filter(([o]) => o.calendario !== 'A' && o.tipoImagen !== 'tarjeta');
    const tarjetas = lista.filter(([o]) => o.tipoImagen === 'tarjeta');
    const calendarioA = lista.filter(([o]) => o.calendario === 'A');

    /* ——— Luz: noche afuera, interiores claros y frescos ——— */
    el('a-entity', { light: 'type: hemisphere; color: #f4f7ff; groundColor: #8a93a8; intensity: 1.15' });
    el('a-entity', { light: 'type: ambient; color: #eef2ff; intensity: 0.55' });
    el('a-entity', { light: 'type: directional; color: #dfe8ff; intensity: 0.55', position: '8 10 -10' });
    el('a-entity', { light: 'type: point; color: #cfe6ff; intensity: 0.9; distance: 9; decay: 1.6', position: '0 3.6 7.5' });
    el('a-entity', { light: 'type: point; color: #ffd9a8; intensity: 1.2; distance: 9; decay: 1.6', position: '7.5 3 -10.3' });

    /* ——— Antecámara circular (centro 0, 7,5; radio 6) con la cápsula ——— */
    pisoCircular(ANTE, acabado(claro(), 12, 12, 2.4, { roughness: 0.3 }));
    arco(ANTE, ANTE.r, 12.5, 164.5, 0, 4.2, BLANCO);
    arco(ANTE, ANTE.r, 195.5, 347.5, 0, 4.2, BLANCO);
    arco(ANTE, ANTE.r, 164.5, 195.5, 3.2, 4.2, BLANCO);
    arco(ANTE, ANTE.r, 347.5, 372.5, 3.0, 4.2, BLANCO);
    for (const [a, b] of [[12.5, 164.5], [195.5, 347.5]]) arco(ANTE, ANTE.r - 0.02, a, b, 0, 0.12, null, { color: '#3c465c', roughness: 0.6, side: 'double' });
    el('a-ring', { position: `${ANTE.cx} 4.2 ${ANTE.cz}`, rotation: '90 0 0', 'radius-inner': 1.7, 'radius-outer': ANTE.r, 'segments-theta': 64, material: { color: '#f3f5f8', roughness: 1, emissive: '#f3f5f8', emissiveIntensity: 0.32, side: 'double' } });
    el('a-torus', { position: `${ANTE.cx} 4.18 ${ANTE.cz}`, rotation: '90 0 0', radius: 1.7, 'radius-tubular': 0.05, 'segments-tubular': 64, material: brillo(CIAN) });
    el('a-torus', { position: `${ANTE.cx} 3.98 ${ANTE.cz}`, rotation: '90 0 0', radius: ANTE.r - 0.12, 'radius-tubular': 0.03, 'segments-tubular': 96, material: brillo('#dff1ff') });
    // Puerta de vidrio de la entrada (detrás del visitante al llegar).
    el('a-plane', { position: `0 1.5 ${ANTE.cz + ANTE.r - 0.05}`, width: 2.6, height: 3.0, material: { shader: 'flat', color: '#cfe6ee', opacity: 0.15, transparent: true, depthWrite: false, side: 'double' } });
    for (const x of [-1.32, 0, 1.32]) caja(x, 1.5, ANTE.cz + ANTE.r - 0.08, 0.07, 3.0, 0.08, '#9aa4b5');
    // La cápsula sobre su pedestal, con anillo de luz.
    sombra(ANTE.cx, 0, ANTE.cz, 2.4, 2.4, 0.4);
    el('a-cylinder', { position: `${ANTE.cx} 0.24 ${ANTE.cz}`, radius: 1.1, height: 0.48, 'segments-radial': 48, material: { color: '#f5f6f8', roughness: 0.25, metalness: 0.1 } });
    el('a-ring', { position: `${ANTE.cx} 0.01 ${ANTE.cz}`, rotation: '-90 0 0', 'radius-inner': 1.32, 'radius-outer': 1.4, 'segments-theta': 64, material: brillo(CIAN) });
    el('a-torus', { position: `${ANTE.cx} 0.5 ${ANTE.cz}`, rotation: '90 0 0', radius: 1.0, 'radius-tubular': 0.025, 'segments-tubular': 64, material: brillo(ORO) });
    {
      const metal = { color: '#e3e7ee', metalness: 0.55, roughness: 0.28 };
      const capsula = el('a-entity', { position: `${ANTE.cx} 1.12 ${ANTE.cz}`, rotation: '0 0 90' });
      el('a-cylinder', { radius: 0.55, height: 2.0, 'segments-radial': 40, material: metal }, capsula);
      for (const y of [-1, 1]) el('a-sphere', { position: `0 ${y} 0`, radius: 0.55, 'segments-width': 32, 'segments-height': 16, material: metal }, capsula);
      for (const y of [-0.62, 0.62]) el('a-torus', { position: `0 ${y} 0`, rotation: '90 0 0', radius: 0.56, 'radius-tubular': 0.035, 'segments-tubular': 48, material: { color: ORO, metalness: 0.8, roughness: 0.3 } }, capsula);
      el('a-plane', { position: `${ANTE.cx} 0.26 ${ANTE.cz + 1.105}`, width: 1.3, height: 0.3, material: { shader: 'flat', src: rotulo('Cápsula del tiempo · 2026', '', { fondo: '#f5f6f8', tinta: COLOR.tinta, alto: 240 }) } });
      obstaculos.push({ x: ANTE.cx, z: ANTE.cz, ancho: 1.45, fondo: 1.45 });
    }
    // Rótulo sobre la galería, cita de J.L. Santos y las tres estaciones de consulta.
    {
      const n = enCirculo(ANTE, ANTE.r - 0.25, 180);
      placa(n.x, 3.62, n.z, 3.6, 0.8, n.giro, rotulo('Cápsula del tiempo 2026', 'Esto somos hoy'));
      const c = enCirculo(ANTE, ANTE.r - 0.16, 120);
      placa(c.x, 1.95, c.z, 2.5, 1.46, c.giro, cita('Esto somos hoy. En esta cápsula guardamos nuestras creaciones para que, con el tiempo, podamos volver a mirarlas.', 'J.L. Santos · Lenguaje y Oratoria'));
      ambiente.fichas.forEach((ficha, i) => {
        const p = enCirculo(ANTE, ANTE.r - 0.14, [240, 270, 300][i]);
        panelEstacion(ficha, i, p.x, 1.85, p.z, p.giro, '#8fa3c4');
      });
      const e = enCirculo(ANTE, ANTE.r - 0.16, 60);
      placa(e.x, 1.95, e.z, 2.4, 1.0, e.giro, rotulo('Galería · Archivo · Observatorio', `${obras.length} obras de 2026 · Calendarios A y B`, { fondo: '#e3e9f3', tinta: COLOR.tinta, acento: COLOR.oroTinta, alto: 300 }));
    }

    /* ——— Galería abovedada (x −3,5…3,5; z −14…1,5) con nichos curvos ——— */
    piso(-3.5, 3.5, -14, 1.5, acabado(claro(), 7, 15.5, 2.4, { roughness: 0.3 }));
    el('a-plane', { position: '0 0.001 1.75', rotation: '-90 0 0', width: 3.6, height: 0.7, material: acabado(claro(), 3.6, 0.7, 2.4, { roughness: 0.3 }) });
    for (const x of [-3.36, 3.36]) caja(x, 0.006, -6.4, 0.05, 0.012, 15.6, brillo(CIAN));
    const NICHOS = [
      { lado: -1, cz: -0.8, color: '#e2e9f5' }, { lado: 1, cz: -0.8, color: '#ece4f4' },
      { lado: -1, cz: -4.8, color: '#e0f0ec' }, { lado: 1, cz: -4.8, color: '#f4e9de' },
      { lado: -1, cz: -8.8, color: '#e6edf7' },
    ];
    for (const s of [-1, 1]) {
      const vanos = NICHOS.filter((n) => n.lado === s).map((n) => ({ desde: n.cz - 1.3, hasta: n.cz + 1.3, alto: 3.0 }));
      if (s > 0) vanos.push({ desde: -11.3, hasta: -8.3, alto: 3.0 });
      muro('z', s * 3.5, -14, 1.5, 3.4, BLANCO, vanos);
    }
    muro('x', 1.5, -3.5, 3.5, 3.4, BLANCO, [{ desde: -1.6, hasta: 1.6, alto: 3.2 }]);
    muro('x', -14, -3.5, 3.5, 3.4, BLANCO, [{ desde: -1.8, hasta: 1.8, alto: 3.2 }]);
    for (const x of [-1.7, 1.7]) caja(x, 1.6, 1.68, 0.2, 3.2, 0.36, muroDe(BLANCO, 0.4, 3.2));
    for (const x of [-1.9, 1.9]) caja(x, 1.6, -14.18, 0.2, 3.2, 0.36, muroDe(BLANCO, 0.4, 3.2));
    {
      // Bóveda rebajada: medio cilindro achatado, con nervios de luz y una línea en la clave.
      const boveda = el('a-entity', { position: '0 3.4 -6.25', scale: '1 0.4 1' });
      el('a-cylinder', { rotation: '90 0 0', radius: 3.5, height: 15.5, 'open-ended': true, 'theta-start': 90, 'theta-length': 180, 'segments-radial': 32, material: { ...muroDe('#f4f6f9', 11, 15.5), side: 'double', emissive: '#f4f6f9', emissiveIntensity: 0.18 } }, boveda);
      for (let z = -7.25; z <= 7.25; z += 2.42) el('a-torus', { position: `0 0 ${z}`, radius: 3.47, 'radius-tubular': 0.035, arc: 180, 'segments-tubular': 40, material: brillo('#d6ecff') }, boveda);
      for (const z of [1.5, -14]) el('a-circle', { position: `0 3.4 ${z}`, radius: 3.5, 'theta-start': 0, 'theta-length': 180, scale: '1 0.4 1', material: { color: '#f4f6f9', side: 'double', roughness: 1, emissive: '#f4f6f9', emissiveIntensity: 0.18 } });
      caja(0, 4.79, -6.25, 0.14, 0.02, 15.4, brillo('#f4fbff'));
    }
    NICHOS.forEach((n, k) => {
      const c = { cx: n.lado * 3.5, cz: n.cz, r: 1.3 };
      const [ini, piso0] = n.lado < 0 ? [180, 90] : [0, 270];
      arco(c, 1.3, ini, ini + 180, 0, 3.0, n.color);
      const disco = (y, rot, material) => el('a-circle', { position: `${c.cx} ${y} ${c.cz}`, rotation: rot, radius: 1.3, 'theta-start': piso0, 'theta-length': 180, material });
      disco(0.002, '-90 0 0', acabado(claro(), 2.6, 1.3, 2.4, { roughness: 0.3 }));
      disco(3.0, '90 0 0', { color: '#f6f7fa', emissive: '#f6f7fa', emissiveIntensity: 0.3, side: 'double' });
      caja(c.cx - n.lado * 0.02, 2.93, c.cz, 0.04, 0.03, 2.5, brillo(CIAN));
      const grupo = retratos.slice(k * 3, k * 3 + 3);
      const angulos = n.lado < 0 ? [225, 270, 315] : [45, 90, 135];
      grupo.forEach(([o, i], j) => {
        const p = enCirculo(c, 1.21, angulos[j]);
        cuadro(o, i, { x: p.x, z: p.z, giro: p.giro, escala: 0.9, luz: 0.3, y: 1.6 });
      });
      charco(c.cx - n.lado * 0.2, 0.012, c.cz, 2.2, 2.6, '#dfeeff', 0.1);
    });
    placa(3.39, 3.2, -9.8, 2.6, 0.36, -90, rotulo('Archivo de memoria', `Tarjetas · ${tarjetas.length} obras`));
    placa(0, 3.3, -13.88, 3.4, 0.6, 0, rotulo('Observatorio', `Calendario A · ${calendarioA.length} obras`));

    /* ——— Archivo de memoria (x 3,5…11,5; z −14…−6,6) ——— */
    piso(3.5, 11.5, -14, -6.6, acabado(roble(), 8, 7.4, 2.2, { color: '#cdb391' }));
    muro('x', -14, 3.5, 11.5, 3.4, '#efe8dc');
    muro('x', -6.6, 3.5, 11.5, 3.4, '#efe8dc');
    muro('z', 11.5, -14, -6.6, 3.4, '#efe8dc');
    techo(3.5, 11.5, -14, -6.6, 3.4, '#f5f1ea', 0.3);
    for (const x of [5.5, 9.5]) el('a-plane', { position: `${x} 3.39 -10.3`, rotation: '90 0 0', width: 2.6, height: 4.4, material: brillo('#fff6e8') });
    for (const [z, giro] of [[-13.62, 0], [-6.98, 180]]) {
      for (const x of [5.3, 7.5, 9.7]) {
        const g = el('a-entity', { position: `${x} 0 ${z}`, rotation: `0 ${giro} 0` });
        el('a-box', { position: '0 1.3 0', width: 2.05, height: 2.6, depth: 0.5, material: acabado(roble(), 2.05, 2.6, 1.6, { color: '#8a6748' }) }, g);
        for (const y of [0.35, 0.95, 1.55, 2.15]) {
          el('a-box', { position: `0 ${y} 0.05`, width: 1.95, height: 0.04, depth: 0.48, material: { color: '#d9c9ae', roughness: 0.7 } }, g);
          for (const dx of [-0.66, -0.22, 0.22, 0.66]) el('a-box', { position: `${dx} ${y + 0.17} 0.08`, width: 0.38, height: 0.28, depth: 0.36, material: { color: dx < 0 ? '#e8dcc4' : '#d6bf94', roughness: 0.8 } }, g);
        }
      }
    }
    obstaculos.push({ x: 7.5, z: -13.6, ancho: 3.6, fondo: 0.6 }, { x: 7.5, z: -7.0, ancho: 3.6, fondo: 0.6 });
    {
      const [mx, mz] = [7.5, -10.3];
      sombra(mx, 0, mz, 3.0, 1.1, 0.5);
      caja(mx, 0.76, mz, 3.0, 0.07, 1.1, acabado(roble(), 3, 1.1, 1.6, { color: '#9c7552' }));
      for (const dx of [-1.3, 1.3]) caja(mx + dx, 0.37, mz, 0.08, 0.74, 0.95, '#3a3530');
      for (const dx of [-0.8, 0.8]) {
        caja(mx + dx, 1.0, mz - 0.3, 0.03, 0.45, 0.03, '#2b2b2b');
        el('a-sphere', { position: `${mx + dx} 1.24 ${mz - 0.22}`, radius: 0.08, material: brillo('#fff1d4') });
        charco(mx + dx, 0.8, mz, 1.2, 1.0, '#ffe2b0', 0.18);
      }
      obstaculos.push({ x: mx, z: mz, ancho: 1.85, fondo: 0.9 });
    }
    colgar(tarjetas, { eje: 'z', fijo: 11.395, desde: -12.9, hasta: -7.7, giro: -90, luz: 0.35 });
    placa(11.39, 2.85, -10.3, 3.2, 0.55, -90, rotulo('Archivo de memoria', 'Tarjetas de la cápsula', { fondo: '#efe8dc', tinta: COLOR.tinta, acento: COLOR.oroTinta }));

    /* ——— Observatorio de Calendario A (centro 0, −20; radio 6) bajo una cúpula ——— */
    pisoCircular(OBS, acabado(oscuro(), 12, 12, 2.4, { roughness: 0.25 }));
    el('a-plane', { position: '0 0.001 -14.2', rotation: '-90 0 0', width: 3.8, height: 0.6, material: acabado(claro(), 3.8, 0.5, 2.4, { roughness: 0.3 }) });
    arco(OBS, OBS.r, 17.46, 160, 0, 3.4, BLANCO);
    arco(OBS, OBS.r, 200, 342.54, 0, 3.4, BLANCO);
    arco(OBS, OBS.r, 342.54, 377.46, 3.2, 3.4, BLANCO);
    arco(OBS, OBS.r, 160, 200, 0, 0.35, BLANCO);
    arco(OBS, OBS.r, 160, 200, 0.35, 3.4, null, { shader: 'flat', color: '#cfe6ee', opacity: 0.12, transparent: true, depthWrite: false, side: 'double' });
    for (let a = 160; a <= 200; a += 10) { const p = enCirculo(OBS, OBS.r, a); caja(p.x, 1.7, p.z, 0.08, 3.4, 0.08, '#8f9ab0'); }
    for (const [a, b] of [[17.46, 160], [200, 342.54]]) arco(OBS, OBS.r - 0.02, a, b, 0, 0.12, null, { color: '#3c465c', roughness: 0.6, side: 'double' });
    // Cúpula de vidrio con meridianos de luz: deja ver el cielo estrellado.
    el('a-sphere', { position: `${OBS.cx} 3.4 ${OBS.cz}`, radius: OBS.r, 'theta-start': 0, 'theta-length': 90, 'segments-width': 48, 'segments-height': 16, material: { shader: 'flat', color: '#bcd6ee', opacity: 0.07, transparent: true, depthWrite: false, side: 'double' } });
    for (let k = 0; k < 6; k++) el('a-torus', { position: `${OBS.cx} 3.4 ${OBS.cz}`, rotation: `0 ${k * 30} 0`, radius: OBS.r - 0.02, 'radius-tubular': 0.03, arc: 180, 'segments-tubular': 48, material: brillo('#cfe6ff') });
    el('a-torus', { position: `${OBS.cx} 3.4 ${OBS.cz}`, rotation: '90 0 0', radius: OBS.r - 0.03, 'radius-tubular': 0.05, 'segments-tubular': 96, material: brillo(CIAN) });
    // Mesa de consulta con un globo de luz que gira despacio.
    sombra(OBS.cx, 0, OBS.cz, 2, 2, 0.45);
    el('a-cylinder', { position: `${OBS.cx} 0.45 ${OBS.cz}`, radius: 0.9, height: 0.9, 'segments-radial': 48, material: { color: '#1d2740', roughness: 0.35, metalness: 0.4 } });
    el('a-torus', { position: `${OBS.cx} 0.9 ${OBS.cz}`, rotation: '90 0 0', radius: 0.86, 'radius-tubular': 0.03, 'segments-tubular': 64, material: brillo(CIAN) });
    const globo = el('a-entity', { position: `${OBS.cx} 1.55 ${OBS.cz}`, 'data-vivo': '' });
    el('a-sphere', { radius: 0.55, 'segments-width': 24, 'segments-height': 16, material: { shader: 'flat', color: CIAN, wireframe: true } }, globo);
    el('a-sphere', { radius: 0.5, 'segments-width': 24, 'segments-height': 16, material: { shader: 'flat', color: '#20406e', opacity: 0.5, transparent: true } }, globo);
    if (!reducido) globo.setAttribute('animation', 'property: rotation; to: 0 360 0; loop: true; dur: 40000; easing: linear');
    charco(OBS.cx, 0.012, OBS.cz, 3.6, 3.6, '#7fb8ff', 0.16);
    obstaculos.push({ x: OBS.cx, z: OBS.cz, ancho: 1.25, fondo: 1.25 });
    placa(OBS.cx, 2.75, OBS.cz + 0.95, 2.6, 0.62, 0, rotulo('Calendario A', `${calendarioA.length} obras · Observatorio`, { fondo: '#14223f' }));
    const oeste = calendarioA.slice(0, 5), este = calendarioA.slice(5);
    oeste.forEach(([o, i], k) => { const p = enCirculo(OBS, OBS.r - 0.1, 235 + k * 20); cuadro(o, i, { x: p.x, z: p.z, giro: p.giro, luz: 0.32 }); });
    este.forEach(([o, i], k) => { const p = enCirculo(OBS, OBS.r - 0.1, 125 - k * 20); cuadro(o, i, { x: p.x, z: p.z, giro: p.giro, luz: 0.32 }); });
  }

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[6] = {
    INICIO, zonas, puertas, destinos, arboles, construir,
    lago: { x: 0, z: -36, ancho: 46, fondo: 22 },
    cielo: ['#9fb0d0', '#dfe6f3', '#f4f6fa', '#b9bfcc', '#8a909e'], reflejo: 0.75,
  };
})();
