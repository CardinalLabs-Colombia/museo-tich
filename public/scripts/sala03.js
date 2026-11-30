/* Sala 03 · Voces y relatos: un estudio de escucha de tres espacios entre árboles.
   Claro con pérgola y la portada de la sala (sur) → estudio de escucha con tres cabinas curvas, una
   por estación: pódcasts, entrevistas y narraciones → círculo de relatos al aire libre (este), unas
   gradas de piedra para escuchar historias en voz alta. Medidas en metros; se entra por el sur (+z)
   mirando al norte (−z). Las piezas comunes están en museo-base.js. */
(() => {
  const CIRCULO = { cx: 13.5, cz: 0 };
  const zonas = {
    claro: { x: [-5.5, 5.5], z: [4.45, 11.5] },
    estudio: { x: [-6.55, 6.55], z: [-7.55, 3.55] },
    circulo: { cx: CIRCULO.cx, cz: CIRCULO.cz, r: 2.7 },
  };
  const puertas = [
    { entre: ['claro', 'estudio'], x: [-1.25, 1.25], z: [3.3, 4.7], a: { x: 0, z: 4.9 }, b: { x: 0, z: 3.1 } },
    { entre: ['estudio', 'circulo'], x: [6.3, 11.3], z: [-1.1, 1.1], a: { x: 6.2, z: 0 }, b: { x: 11.0, z: 0 } },
  ];
  const destinos = {
    claro: { x: 0, z: 11.0, giro: 0 },
    estudio: { x: 0, z: 3.0, giro: 0 },
    circulo: { x: 10.9, z: 0, giro: -90 },
  };
  const INICIO = { x: 0, y: 1.6, z: 11.0 };
  // Bosque alrededor: un anillo amplio y árboles que rodean el claro y el círculo de relatos.
  const arboles = Array.from({ length: 26 }, (_, i) => {
    const a = i / 26 * Math.PI * 2;
    return [3 + Math.sin(a) * (19 + (i * 7 % 5)), 1 + Math.cos(a) * (17 + (i * 5 % 4)), 1.2 + (i * 11 % 7) * 0.2];
  }).filter(([x, z]) => !(x > -9 && x < 20 && z > -10 && z < 14))
    .concat([[-8, 6, 1.5], [-8.4, 10.5, 1.3], [8, 7.5, 1.4], [8.5, 11.5, 1.6], [-9, -2, 1.7], [-9.2, -7, 1.4], [12, -7.8, 1.6], [16, -6.6, 1.4], [21.4, -4.6, 1.7], [20.2, 5.4, 1.5], [13, 7.6, 1.6], [6, -10.5, 1.3], [0, -11, 1.5], [-5, -10.6, 1.4]]);

  function construir(api) {
    const { el, sombra, COLOR, obstaculos, ambiente, reducido } = api;
    const { acabado, roble, piedra, cesped, caja, piso, techo, muro, ventana, rotulo, placa, charco, panelEstacion, banca, planta, arco, enCirculo, pisoCircular, cita, totem, seto } = window.TichMuseo.kit(api);
    const CREMA = '#ece6d6', VERDE = '#2f5d50', FIELTRO = '#3f6f5f', METAL = '#b0925e', LIMA = '#cfe3b0';
    const madera = (w, h, color = '#8a6243') => acabado(roble(), w, h, 1.6, { color });
    const brillo = (color) => ({ shader: 'flat', color });

    /* ——— Luz: tarde suave en el bosque; interior cálido ——— */
    el('a-entity', { light: 'type: hemisphere; color: #f6f8ee; groundColor: #6e7a55; intensity: 0.85' });
    el('a-entity', { light: 'type: ambient; color: #fff4e2; intensity: 0.3' });
    el('a-entity', { light: 'type: directional; color: #fff0d6; intensity: 1.05', position: '7 10 6' });
    for (const x of [-4.6, 0, 4.6]) el('a-entity', { light: 'type: point; color: #ffd8a6; intensity: 0.75; distance: 5.5; decay: 1.6', position: `${x} 2.5 -4.6` });

    /* ——— Claro de la pérgola (x −6…6, z 4…12) ——— */
    piso(-6, 6, 4.1, 12.3, acabado(cesped(), 12, 8.2, 2.0));
    {
      const p = el('a-plane', { class: 'interactivo piso', position: '0 0.006 8.2', rotation: '-90 0 0', width: 2.6, height: 8.2, material: acabado(piedra(), 2.6, 8.2, 2.0, { color: '#e8dcc8' }) });
      p.dataset.tipo = 'piso';
    }
    seto(-6.3, 8.2, 0.5, 8.2); seto(6.3, 8.2, 0.5, 8.2); seto(-3.9, 12.5, 4.8, 0.5); seto(3.9, 12.5, 4.8, 0.5);
    for (const x of [-1.8, 1.8]) for (const z of [5.2, 7.6, 10]) {
      caja(x, 1.4, z, 0.14, 2.8, 0.14, madera(0.14, 2.8, '#6e4a33'));
      obstaculos.push({ x, z, ancho: 0.3, fondo: 0.3 });
    }
    for (const x of [-1.8, 1.8]) caja(x, 2.86, 7.6, 0.16, 0.18, 5.8, madera(0.16, 5.8, '#6e4a33'));
    for (let z = 4.9; z <= 10.31; z += 0.45) caja(0, 3.0, z, 4.4, 0.07, 0.08, madera(4.4, 0.07));
    totem(-3.4, 7.8, 45, { color: '#2a3a33', marco: '#c9a96a', reverso: '#f1efe4' });
    banca(3.9, 8.6, 2.2, true, '#6d4c33');
    planta(4.4, 5.3, 1.7); planta(-4.6, 4.9); planta(4.6, 11.4);
    placa(0, 3.28, 4.12, 3.2, 0.5, 0, rotulo('Estudio de escucha', 'Voces y relatos', { fondo: VERDE }));

    /* ——— Estudio de escucha (x −7…7, z −8…4) ——— */
    piso(-7, 7, -8, 4, acabado(roble(), 14, 12, 2.2, { color: '#b58c66' }));
    el('a-circle', { position: '0 0.006 -0.8', rotation: '-90 0 0', radius: 2.6, segments: 64, material: { color: '#365e52', roughness: 1 } });
    el('a-circle', { position: '0 0.007 -0.8', rotation: '-90 0 0', radius: 2.35, segments: 64, material: { color: '#41705f', roughness: 1 } });
    muro('x', 4, -7, 7, 3.6, CREMA, [{ desde: -1.5, hasta: 1.5, alto: 3.0 }]);
    muro('x', -8, -7, 7, 3.6, CREMA);
    muro('z', -7, -8, 4, 3.6, CREMA);
    muro('z', 7, -8, 4, 3.6, CREMA, [{ desde: -7.5, hasta: -1.6, alto: 2.9, antepecho: 0.5 }, { desde: -1.4, hasta: 1.4, alto: 2.9 }, { desde: 1.6, hasta: 3.5, alto: 2.9, antepecho: 0.5 }]);
    ventana('z', 7, -7.5, -1.6, 0.5, 2.9, 5, '#3c3128');
    ventana('z', 7, 1.6, 3.5, 0.5, 2.9, 2, '#3c3128');
    techo(-7, 7, -8, 4, 3.6, '#efe9dc', 0.25);
    // Listones acústicos de madera en el muro oeste y en el tramo sur.
    for (let z = -7.7; z <= 3.7; z += 0.24) caja(-6.86, 1.75, z, 0.06, 3.1, 0.12, madera(0.06, 3.1, '#a77b55'));
    for (const [a, b] of [[-6.8, -1.7], [1.7, 6.8]]) for (let x = a; x <= b; x += 0.24) caja(x, 1.75, 3.86, 0.12, 3.1, 0.06, madera(0.12, 3.1, '#a77b55'));
    // Nubes acústicas de fieltro suspendidas.
    for (const [x, z, c] of [[-3.6, 1.6, FIELTRO], [0, 1.2, '#d8cfb8'], [3.6, 1.6, FIELTRO], [-2.2, -2.4, '#d8cfb8'], [2.2, -2.4, FIELTRO]]) {
      caja(x, 3.25, z, 2.0, 0.06, 1.3, { color: c, roughness: 1 });
      for (const dx of [-0.8, 0.8]) caja(x + dx, 3.43, z, 0.01, 0.3, 0.01, '#3a3530');
    }
    // Tres cabinas de escucha, curvas y abiertas hacia el sur, con su estación de consulta.
    [-4.6, 0, 4.6].forEach((cx, k) => {
      const c = { cx, cz: -5.7 };
      arco(c, 1.55, 100, 260, 0, 2.7, null, { color: FIELTRO, roughness: 1, side: 'double' });
      arco(c, 1.62, 100, 260, 0, 2.7, CREMA);
      el('a-circle', { position: `${cx} 2.7 ${c.cz}`, rotation: '90 0 0', radius: 1.62, segments: 48, material: { color: '#f4efe4', side: 'double', roughness: 1, emissive: '#f4efe4', emissiveIntensity: 0.2 } });
      el('a-torus', { position: `${cx} 2.66 ${c.cz}`, rotation: '90 0 0', radius: 1.5, 'radius-tubular': 0.025, arc: 160, 'segments-tubular': 40, material: brillo(LIMA) });
      panelEstacion(ambiente.fichas[k], k, cx, 1.5, c.cz - 1.27, 0, METAL, 0.62);
      // Auriculares colgados junto al panel.
      const aur = el('a-entity', { position: `${cx + 0.98} 1.25 ${c.cz - 1.02}`, rotation: '0 -40 0' });
      el('a-torus', { position: '0 0.12 0', radius: 0.11, 'radius-tubular': 0.014, arc: 180, 'segments-tubular': 16, material: { color: '#26302c', roughness: 0.5 } }, aur);
      for (const s of [-1, 1]) el('a-cylinder', { position: `${s * 0.11} 0.04 0`, rotation: '0 0 90', radius: 0.055, height: 0.05, material: { color: '#26302c', roughness: 0.5 } }, aur);
      el('a-cylinder', { position: `${cx} 0.22 ${c.cz - 0.35}`, radius: 0.32, height: 0.44, 'segments-radial': 24, material: { color: k === 1 ? '#c98f5e' : '#d9c7a0', roughness: 1 } });
      charco(cx, 0.012, c.cz - 0.5, 2.6, 2.6, '#ffe6bf', 0.13);
      obstaculos.push({ x: cx, z: c.cz - 1.05, ancho: 1.75, fondo: 0.6 }, { x: cx - 1.45, z: c.cz - 0.6, ancho: 0.32, fondo: 0.6 }, { x: cx + 1.45, z: c.cz - 0.6, ancho: 0.32, fondo: 0.6 }, { x: cx, z: c.cz - 0.35, ancho: 0.55, fondo: 0.55 });
    });
    placa(0, 3.3, -7.89, 4.0, 0.5, 0, rotulo('Pódcasts · Entrevistas · Narraciones', 'Tres cabinas de escucha', { fondo: VERDE }));
    // Escultura de ondas sonoras en el centro: barras de luz de distinta altura sobre un pedestal.
    {
      const [x0, z0] = [0, -0.8];
      sombra(x0, 0, z0, 2.4, 2.4, 0.4);
      el('a-cylinder', { position: `${x0} 0.2 ${z0}`, radius: 1.05, height: 0.4, 'segments-radial': 40, material: madera(3, 0.4, '#7a5238') });
      const ondas = el('a-entity', { position: `${x0} 0.4 ${z0}`, 'data-vivo': '' });
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2, alto = 0.2 + Math.pow(Math.sin(i * 0.9) * 0.5 + 0.5, 2) * 0.55;
        el('a-box', { position: `${Math.sin(a) * 0.8} ${alto / 2} ${Math.cos(a) * 0.8}`, rotation: `0 ${i * 15} 0`, width: 0.07, height: alto, depth: 0.07, material: brillo(i % 3 ? LIMA : '#ffe2a8') }, ondas);
      }
      if (!reducido) ondas.setAttribute('animation', 'property: rotation; to: 0 360 0; loop: true; dur: 60000; easing: linear');
      charco(x0, 0.42, z0, 2.4, 2.4, '#dff0c0', 0.12);
      obstaculos.push({ x: x0, z: z0, ancho: 1.4, fondo: 1.4 });
    }
    // Sofás de escucha junto a los muros laterales.
    for (const [x, giro] of [[-5.9, 90], [5.9, -90]]) {
      const g = el('a-entity', { position: `${x} 0 2.2`, rotation: `0 ${giro} 0` });
      el('a-box', { position: '0 0.22 0', width: 2.2, height: 0.44, depth: 0.85, material: { color: VERDE, roughness: 1 } }, g);
      el('a-box', { position: '0 0.62 -0.36', width: 2.2, height: 0.5, depth: 0.16, material: { color: VERDE, roughness: 1 } }, g);
      for (const s of [-1, 1]) el('a-box', { position: `${s * 1.04} 0.36 0`, width: 0.14, height: 0.5, depth: 0.85, material: { color: '#294f44', roughness: 1 } }, g);
      sombra(x, 0, 2.2, 1, 2.4, 0.45);
      obstaculos.push({ x, z: 2.2, ancho: 0.8, fondo: 1.45 });
    }
    planta(6.3, -7.3, 1.7); planta(-6.3, -7.3, 1.6);
    placa(6.88, 3.2, 0, 2.6, 0.5, -90, rotulo('Círculo de relatos', 'Al aire libre', { fondo: VERDE }));
    for (const z of [1.8, -3]) charco(0, 0.012, z, 4, 3, '#fff0d8', 0.07);

    /* ——— Círculo de relatos (centro 13,5, 0): gradas de piedra entre árboles ——— */
    el('a-circle', { position: `${CIRCULO.cx} 0.001 ${CIRCULO.cz}`, rotation: '-90 0 0', radius: 6.3, segments: 48, material: acabado(cesped(), 12.6, 12.6, 2.0) });
    pisoCircular({ ...CIRCULO, r: 3.0 }, acabado(piedra(), 6, 6, 2.0, { color: '#e3d6c2' }));
    {
      const p = el('a-plane', { class: 'interactivo piso', position: '9 0.004 0', rotation: '-90 0 0', width: 4, height: 2.4, material: acabado(piedra(), 4, 2.4, 2.0, { color: '#e3d6c2' }) });
      p.dataset.tipo = 'piso';
    }
    // Tres gradas: dejan libre el paso del oeste (θ 240…300), por donde se llega desde el estudio.
    const PIEDRA = (w, h) => acabado(piedra(), w, h, 1.6, { color: '#d8ccb8' });
    [[3.0, 3.8, 0.42], [3.8, 4.6, 0.84], [4.6, 5.4, 1.26]].forEach(([r0, r1, h]) => {
      arco(CIRCULO, r0, 300, 600, h - 0.42, h, null, { ...PIEDRA(2 * Math.PI * r0 * 0.83, 0.42), side: 'double' });
      el('a-ring', { position: `${CIRCULO.cx} ${h} ${CIRCULO.cz}`, rotation: '-90 0 0', 'radius-inner': r0, 'radius-outer': r1, 'theta-start': 210, 'theta-length': 300, 'segments-theta': 64, material: { ...PIEDRA(6, 2), side: 'double' } });
    });
    arco(CIRCULO, 5.4, 300, 600, 0, 1.26, null, { ...PIEDRA(28, 1.3), side: 'double' });
    // Tapas de las gradas a cada lado del paso.
    for (const teta of [300, 240]) {
      [[3.0, 0.42], [3.8, 0.84], [4.6, 1.26]].forEach(([r0, h]) => {
        const rm = (r0 + 5.4) / 2, a = teta * Math.PI / 180;
        caja(CIRCULO.cx + Math.sin(a) * rm, h / 2, CIRCULO.cz + Math.cos(a) * rm, 5.4 - r0, h, 0.06, PIEDRA(5.4 - r0, h), `0 ${teta - 90} 0`);
      });
    }
    // Tarima, taburete y micrófono del narrador.
    el('a-cylinder', { position: `${CIRCULO.cx + 0.9} 0.06 ${CIRCULO.cz}`, radius: 0.9, height: 0.12, 'segments-radial': 40, material: madera(2.2, 2.2, '#9a6a4c') });
    el('a-cylinder', { position: `${CIRCULO.cx + 0.9} 0.45 ${CIRCULO.cz + 0.35}`, radius: 0.22, height: 0.06, 'segments-radial': 20, material: madera(0.5, 0.5, '#6e4a33') });
    for (const a of [0, 120, 240]) el('a-cylinder', { position: `${CIRCULO.cx + 0.9 + Math.sin(a * Math.PI / 180) * 0.15} 0.24 ${CIRCULO.cz + 0.35 + Math.cos(a * Math.PI / 180) * 0.15}`, radius: 0.02, height: 0.42, material: { color: '#2b2420' } });
    caja(CIRCULO.cx + 0.7, 0.8, CIRCULO.cz - 0.5, 0.025, 1.4, 0.025, { color: '#2b2b2b', metalness: 0.6, roughness: 0.4 });
    el('a-sphere', { position: `${CIRCULO.cx + 0.7} 1.52 ${CIRCULO.cz - 0.5}`, radius: 0.05, material: { color: '#3a3a3a', metalness: 0.6, roughness: 0.4 } });
    obstaculos.push({ x: CIRCULO.cx + 0.8, z: CIRCULO.cz, ancho: 0.45, fondo: 0.75 });
    charco(CIRCULO.cx + 0.9, 0.13, CIRCULO.cz, 2.4, 2.4, '#ffe9c4', 0.12);
    {
      const p = enCirculo(CIRCULO, 5.62, 90);
      for (const dz of [-1.4, 1.4]) caja(p.x + 0.06, 1.3, p.z + dz, 0.1, 2.6, 0.1, madera(0.1, 2.6, '#6e4a33'));
      caja(p.x + 0.06, 2.2, p.z, 0.06, 1.86, 3.1, madera(0.06, 3.1, '#6e4a33'));
      placa(p.x - 0.01, 2.2, p.z, 3.0, 1.76, -90, cita('Cada historia merece ser escuchada y cada voz merece encontrar su lugar.', 'Voces y relatos · Tich School', { fondo: '#f1efe4', barra: VERDE }));
    }
  }

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[3] = { INICIO, zonas, puertas, destinos, arboles, construir, cielo: ['#b9d6c9', '#eef0e2', '#e2d9bf', '#8a8a62', '#55603f'], reflejo: 0.5 };
})();
