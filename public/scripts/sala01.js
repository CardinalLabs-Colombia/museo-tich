/* Sala 01 · De lectores a creadores: un museo pequeño de cinco espacios conectados.
   Vestíbulo (sur) → galería central con cuatro nichos → sala de creaciones visuales (oeste) y sala
   audiovisual (este) → patio de lectura (norte). Medidas en metros; se entra por el sur (+z) y se
   mira hacia el norte (−z). recorrido.js usa la planta para caminar y llama a construir().
   Las piezas comunes (texturas, muros, cuadros, fusión) están en museo-base.js. */
(() => {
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
  // Árboles del paisaje, fuera de la planta (x −16…16, z −18…13): anillo y grupos cercanos.
  const arboles = [
    ...Array.from({ length: 18 }, (_, i) => {
      const a = i / 18 * Math.PI * 2 + 0.2;
      return [Math.sin(a) * (22 + (i * 7 % 5)), -2.5 + Math.cos(a) * (21 + (i * 5 % 4)), 1.2 + (i * 11 % 6) * 0.2];
    }),
    [-11, -11, 1.5], [11, -12.5, 1.4], [-10.5, -16.5, 1.3], [10.8, -17, 1.6], [-9.4, 9, 1.2], [9.6, 11, 1.3], [-9.8, 12.6, 1.1], [9.2, 8, 1.1],
  ];

  function construir(api) {
    const { el, sombra, lienzo, SERIF, SANS, COLOR, texturaTitulo, obras, obstaculos } = api;
    const { G, acabado, roble, piedra, alfombra, muroDe, caja, piso, techo, muro, ventana, rotulo, placa, charco, colgar, panelPilar, banca, planta } = window.TichMuseo.kit(api);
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

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[1] = { INICIO, zonas, puertas, destinos, arboles, construir, tono: 'neutral' };
})();
