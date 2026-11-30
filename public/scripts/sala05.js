/* Sala 05 · Colección destacada: una galería curatorial de tres espacios sobre un podio de piedra.
   Logia de columnas con la portada de la sala y la mirada curatorial (sur) → galería de los dos
   calendarios, dividida por un muro central (Calendario A al oeste, Calendario B al este) → terraza
   del atardecer con pedestales y vista a las montañas (norte). Mientras llegan las obras, los marcos
   y vitrinas son reservados. Medidas en metros; se entra por el sur (+z) mirando al norte (−z). */
(() => {
  const zonas = {
    logia: { x: [-4.55, 4.55], z: [5.45, 10.8] },
    galeria: { x: [-7.55, 7.55], z: [-7.55, 4.55] },
    terraza: { x: [-8.5, 8.5], z: [-16.5, -8.45] },
  };
  const puertas = [
    { entre: ['logia', 'galeria'], x: [-1.25, 1.25], z: [4.3, 5.7], a: { x: 0, z: 5.9 }, b: { x: 0, z: 4.1 } },
    { entre: ['galeria', 'terraza'], x: [-1.25, 1.25], z: [-8.7, -7.3], a: { x: 0, z: -7.1 }, b: { x: 0, z: -8.9 } },
  ];
  const destinos = {
    logia: { x: 0, z: 10.3, giro: 0 },
    galeria: { x: 0, z: 4.0, giro: 0 },
    terraza: { x: 0, z: -9.0, giro: 0 },
  };
  const INICIO = { x: 0, y: 1.6, z: 10.3 };
  // Árboles al pie del podio (el suelo está 3,4 m más abajo).
  const arboles = Array.from({ length: 18 }, (_, i) => {
    const a = i / 18 * Math.PI * 2 + 0.2;
    return [Math.sin(a) * (17 + (i * 7 % 4)), -3 + Math.cos(a) * (19 + (i * 5 % 3)), 1.3 + (i * 11 % 6) * 0.22];
  }).filter(([x, z]) => !(Math.abs(x) < 13 && z > -20 && z < 14));

  function construir(api) {
    const { el, sombra, COLOR, obstaculos, ambiente } = api;
    const { acabado, roble, piedra, muroDe, caja, piso, techo, muro, rotulo, placa, charco, panelEstacion, banca, planta, cita, totem, reservado } = window.TichMuseo.kit(api);
    const BLANCO = '#fbfaf7', CREMA = '#f7f1e4', ORO = '#b18c52', METAL = '#b8955a';
    const travertino = (w, h, color = '#f8f0e2') => acabado(piedra(), w, h, 2.2, { color });
    const brillo = (color) => ({ shader: 'flat', color });

    /* ——— Luz de atardecer ——— */
    el('a-entity', { light: 'type: hemisphere; color: #fff6ec; groundColor: #8a7a6c; intensity: 1.0' });
    el('a-entity', { light: 'type: ambient; color: #fff6ea; intensity: 0.42' });
    el('a-entity', { light: 'type: directional; color: #ffcf98; intensity: 1.0', position: '8 6 -20' });
    for (const x of [-4, 4]) el('a-entity', { light: 'type: point; color: #fff6e8; intensity: 1.0; distance: 9; decay: 1.5', position: `${x} 3.6 -1.5` });

    // Podio de piedra: el museo se levanta sobre la ladera.
    caja(0, -1.71, -3, 22, 3.4, 30, travertino(22, 3.4, '#d9ccb4'));

    /* ——— Logia de entrada (x −5…5, z 5…11) ——— */
    piso(-5, 5, 5, 11.4, travertino(10, 6.4));
    techo(-5, 5, 5, 11.4, 4.2, '#f4eee2', 0.3);
    for (let x = -3.75; x <= 3.75; x += 2.5) caja(x, 4.1, 8.2, 0.2, 0.2, 6.4, muroDe(CREMA, 0.2, 6.4));
    muro('z', -5, 5, 11.4, 4.2, CREMA);
    muro('z', 5, 5, 11.4, 4.2, CREMA);
    muro('x', 5, -8, 8, 4.4, BLANCO, [{ desde: -1.5, hasta: 1.5, alto: 3.2 }]);
    for (const x of [-3.6, -1.2, 1.2, 3.6]) {
      el('a-cylinder', { position: `${x} 2.0 11.15`, radius: 0.22, height: 4.0, 'segments-radial': 24, material: travertino(1.4, 4, '#efe4cf') });
      caja(x, 0.06, 11.15, 0.6, 0.12, 0.6, travertino(0.6, 0.6, '#e6d9c2'));
    }
    caja(0, 4.08, 11.15, 10.2, 0.26, 0.6, travertino(10, 0.3, '#e6d9c2'));
    totem(2.4, 6.7, -25, { color: '#1b2a4a', marco: '#d6b06a', reverso: '#f6efe2' });
    panelEstacion(ambiente.fichas[2], 2, 4.88, 1.95, 9.3, -90, METAL);
    placa(-4.89, 2.0, 8, 2.8, 1.64, 90, cita('Una selección por calidad, originalidad, comprensión del tema y cumplimiento de los objetivos de cada producción.', 'Colección destacada · Mirada curatorial', { fondo: '#f6efe2', barra: ORO }));
    planta(-4.4, 10.6); planta(4.4, 10.6, 1.7); planta(-4.3, 5.7, 1.8);
    placa(0, 3.8, 5.12, 4.2, 0.7, 0, rotulo('Colección destacada', 'Galería curatorial · Calendarios A y B'));
    for (const z of [6.6, 9.4]) charco(0, 0.01, z, 4, 3, '#ffe4be', 0.08);

    /* ——— Galería de los dos calendarios (x −8…8, z −8…5) ——— */
    piso(-8, 8, -8, 5, acabado(roble(), 16, 13, 2.2, { color: '#a07c5a' }));
    muro('z', -8, -8, 5, 4.4, BLANCO);
    muro('z', 8, -8, 5, 4.4, BLANCO);
    muro('x', -8, -8, 8, 4.4, BLANCO, [{ desde: -1.5, hasta: 1.5, alto: 3.2 }]);
    techo(-8, -6.2, -8, 5, 4.4, '#f6f3ec', 0.25); techo(-1.8, 1.8, -8, 5, 4.4, '#f6f3ec', 0.25); techo(6.2, 8, -8, 5, 4.4, '#f6f3ec', 0.25);
    // Lucernarios corridos sobre cada mitad.
    for (const s of [-1, 1]) {
      el('a-plane', { position: `${s * 4} 4.62 -1.5`, rotation: '90 0 0', width: 4.4, height: 13, material: brillo('#fffaf0') });
      for (const x of [s * 1.8, s * 6.2]) caja(x, 4.5, -1.5, 0.2, 0.3, 13, muroDe(BLANCO, 0.2, 13));
      for (let z = -7.5; z <= 4.5; z += 1.5) caja(s * 4, 4.55, z, 4.4, 0.12, 0.08, '#e9e2d4');
      for (const z of [-5.5, -1.5, 2.5]) charco(s * 4, 0.012, z, 3.6, 3.6, '#fff4e2', 0.1);
    }
    // Muro central: separa Calendario A (oeste) y Calendario B (este).
    caja(0, 1.8, -1.75, 0.3, 3.6, 7.5, muroDe(BLANCO, 7.5, 3.6));
    caja(0, 0.06, -1.75, 0.34, 0.12, 7.54, { color: '#3a2d22', roughness: 0.6 });
    obstaculos.push({ x: 0, z: -1.75, ancho: 0.55, fondo: 4.15 });
    el('a-plane', { position: '0 1.8 2.006', width: 0.1, height: 3.3, material: brillo(ORO) });
    placa(-4, 3.85, -7.88, 3.4, 0.62, 0, rotulo('Calendario A', 'Selección curatorial'));
    placa(4, 3.85, -7.88, 3.4, 0.62, 0, rotulo('Calendario B', 'Selección curatorial'));
    placa(0, 3.85, -7.88, 2.6, 0.5, 0, rotulo('Terraza del atardecer', '', { fondo: ORO, tinta: COLOR.tinta }));
    [[-1, 0, 'A'], [1, 1, 'B']].forEach(([s, indice, cal]) => {
      panelEstacion(ambiente.fichas[indice], indice, s * 7.88, 1.95, -1.5, s < 0 ? 90 : -90, METAL);
      [3.0, -5.6].forEach((z, k) => reservado(s * 7.89, 1.7, z, s < 0 ? 90 : -90, { indice, titulo: 'Obra destacada', detalle: `Calendario ${cal} · ${k + 1}`, color: ORO, escala: 1.25, luz: 0.4 }));
      [0.6, -1.75, -4.1].forEach((z, k) => reservado(s * 0.16, 1.7, z, s < 0 ? -90 : 90, { indice, titulo: 'Obra destacada', detalle: `Calendario ${cal} · ${k + 3}`, color: ORO, escala: 1.2, luz: 0.4 }));
      // Vitrinas reservadas.
      for (const z of [2.4, -5.2]) {
        const x = s * 4;
        sombra(x, 0, z, 0.9, 0.9, 0.45);
        caja(x, 0.5, z, 0.7, 1.0, 0.7, { color: '#f7f4ee', roughness: 0.5 });
        el('a-box', { position: `${x} 1.28 ${z}`, width: 0.6, height: 0.56, depth: 0.6, material: { shader: 'flat', color: '#e6f2f6', opacity: 0.16, transparent: true, depthWrite: false } });
        caja(x, 1.565, z, 0.62, 0.02, 0.62, { color: METAL, metalness: 0.5, roughness: 0.35 });
        reservado(x, 0.62, z + 0.36, 0, { indice, titulo: 'Vitrina', detalle: `Calendario ${cal}`, color: ORO, escala: 0.42, luz: 0 });
        charco(x, 0.013, z, 2, 2, '#fff1d8', 0.14);
        obstaculos.push({ x, z, ancho: 0.7, fondo: 0.7 });
      }
    });
    planta(-7.3, 4.3, 1.6); planta(7.3, 4.3);

    /* ——— Terraza del atardecer (x −9…9, z −17…−8) ——— */
    piso(-9, 9, -17, -8, travertino(18, 9, '#e9dcc4'));
    for (const [x, z, w, d, r] of [[0, -17, 18, 0, 0], [-9, -12.5, 0, 9, 90], [9, -12.5, 0, 9, 90]]) {
      const largo = w || d;
      el('a-plane', { position: `${x} 0.55 ${z}`, rotation: `0 ${r} 0`, width: largo, height: 1.1, material: { shader: 'flat', color: '#dcecf2', opacity: 0.18, transparent: true, depthWrite: false, side: 'double' } });
      caja(x, 1.12, z, w ? largo : 0.08, 0.06, d ? largo : 0.08, { color: METAL, metalness: 0.55, roughness: 0.3 });
      for (let k = 0; k <= largo; k += 2.25) caja(w ? x - largo / 2 + k : x, 0.56, d ? z - largo / 2 + k : z, 0.05, 1.12, 0.05, { color: METAL, metalness: 0.55, roughness: 0.3 });
    }
    // Pedestales reservados para el diálogo entre calendarios.
    [[-5, -12.6, 0, 'Calendario A'], [0, -13.6, 2, 'Diálogo'], [5, -12.6, 1, 'Calendario B']].forEach(([x, z, indice, detalle]) => {
      sombra(x, 0, z, 1.2, 1.2, 0.45);
      caja(x, 0.55, z, 0.9, 1.1, 0.9, travertino(0.9, 1.1, '#f4ecdc'));
      caja(x, 1.12, z, 1.0, 0.04, 1.0, { color: ORO, metalness: 0.5, roughness: 0.35 });
      el('a-box', { position: `${x} 1.5 ${z}`, width: 0.8, height: 0.72, depth: 0.8, material: { shader: 'flat', color: '#e6f2f6', opacity: 0.14, transparent: true, depthWrite: false } });
      reservado(x, 0.62, z + 0.46, 0, { indice, titulo: 'Pedestal', detalle, color: ORO, escala: 0.5, luz: 0 });
      obstaculos.push({ x, z, ancho: 0.85, fondo: 0.85 });
    });
    for (const x of [-3.2, 3.2]) banca(x, -15.6, 2.2, false, '#6d4c33');
    planta(-8.3, -8.8, 1.7); planta(8.3, -8.8); planta(-8.3, -16.3); planta(8.3, -16.3, 1.6);
    placa(0, 3.82, -8.12, 3.6, 0.6, 180, rotulo('Colección destacada', 'Aquí dialogarán obras de ambos calendarios', { fondo: '#f6efe2', tinta: COLOR.tinta, acento: COLOR.oroTinta }));
  }

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[5] = { INICIO, zonas, puertas, destinos, arboles, construir, cielo: ['#7d8fbd', '#f3c79c', '#ecd3ad', '#8a7464', '#4e4744'], reflejo: 0.6 };
})();
