/* Sala 02 · Revista escolar Letras en Movimiento: una hemeroteca de cuatro espacios.
   Vestíbulo con la portada destacada de la revista (sur) → pabellón de vidrio con mesas de consulta
   → galería de páginas destacadas (norte) y jardín de lectura (oeste). Sigue la guía de J.L. Santos:
   «una portada destacada en la entrada puede conducir a una mesa de consulta y a las páginas
   seleccionadas de la revista». Mientras la profesora Sofía entrega la edición, las páginas son
   marcos reservados. Medidas en metros; se entra por el sur (+z) mirando al norte (−z). */
(() => {
  const zonas = {
    vestibulo: { x: [-4.55, 4.55], z: [5.45, 10.55] },
    pabellon: { x: [-5.55, 5.55], z: [-5.55, 4.55] },
    galeria: { x: [-3.55, 3.55], z: [-13.55, -6.45] },
    jardin: { x: [-14.8, -6.45], z: [-4.8, 3.8] },
  };
  const puertas = [
    { entre: ['vestibulo', 'pabellon'], x: [-1.25, 1.25], z: [4.3, 5.7], a: { x: 0, z: 5.9 }, b: { x: 0, z: 4.1 } },
    { entre: ['pabellon', 'galeria'], x: [-1.25, 1.25], z: [-6.7, -5.3], a: { x: 0, z: -5.1 }, b: { x: 0, z: -6.9 } },
    { entre: ['pabellon', 'jardin'], x: [-6.7, -5.3], z: [-1.25, 1.25], a: { x: -5.1, z: 0 }, b: { x: -6.9, z: 0 } },
  ];
  const destinos = {
    vestibulo: { x: 0, z: 10.3, giro: 0 },
    pabellon: { x: 0, z: 4.0, giro: 0 },
    galeria: { x: 0, z: -6.9, giro: 0 },
    jardin: { x: -7.0, z: 0, giro: 90 },
  };
  const INICIO = { x: 0, y: 1.6, z: 10.3 };
  // Árboles alrededor de la planta (x −16…7, z −15…12) y un grupo tras el ventanal de la galería.
  const arboles = Array.from({ length: 20 }, (_, i) => {
    const a = i / 20 * Math.PI * 2 + 0.1;
    return [-4 + Math.sin(a) * (17 + (i * 7 % 4)), -1 + Math.cos(a) * (17 + (i * 5 % 3)), 1.2 + (i * 11 % 6) * 0.2];
  }).filter(([x, z]) => !(x > -17.5 && x < 8 && z > -16.5 && z < 13))
    .concat([[-2, -17.6, 1.5], [2.6, -18.2, 1.4], [-6.2, -18.6, 1.6], [6.4, -16.8, 1.3], [-17.6, -3, 1.5], [-18, 3.5, 1.3], [-17.4, 8, 1.4], [8.6, 2, 1.2]]);

  function construir(api) {
    const { el, sombra, lienzo, SERIF, SANS, COLOR, obstaculos, ambiente } = api;
    const { acabado, roble, piedra, cesped, caja, piso, techo, muro, ventana, rotulo, placa, charco, panelEstacion, banca, planta, totem, reservado, seto } = window.TichMuseo.kit(api);
    const CREMA = '#f3e8da', BEIGE = '#efe3d1', CAFE = '#754b36', TERRACOTA = '#b0624a', METAL = '#a8835a';
    const madera = (w, h, color = '#8a6243') => acabado(roble(), w, h, 1.6, { color });
    const portadaChica = ambiente.portada + '-400.webp';

    /* ——— Luz: mañana clara entre jardines ——— */
    el('a-entity', { light: 'type: hemisphere; color: #fff6ea; groundColor: #9a6a4c; intensity: 0.8' });
    el('a-entity', { light: 'type: ambient; color: #fff3e2; intensity: 0.3' });
    el('a-entity', { light: 'type: directional; color: #fff0d4; intensity: 1.1', position: '-6 10 6' });
    for (const x of [-2.6, 2.6]) el('a-entity', { light: 'type: point; color: #ffd6a0; intensity: 0.8; distance: 6; decay: 1.6', position: `${x} 2.3 -0.5` });

    /* ——— Vestíbulo (x −5…5, z 5…11) con la portada destacada ——— */
    piso(-5, 5, 5, 11, acabado(roble(), 10, 6, 2.2, { color: '#d6b897' }));
    techo(-5, 5, 5, 11, 3.6, '#f1e6d8');
    for (let x = -4.5; x <= 4.5; x += 0.75) caja(x, 3.53, 8, 0.08, 0.1, 6, madera(0.08, 6, '#c9a27c'));
    muro('x', 11, -5, 5, 3.6, CREMA, [{ desde: -1.3, hasta: 1.3, alto: 2.8 }]);
    el('a-plane', { position: '0 1.4 10.95', width: 2.6, height: 2.8, material: { shader: 'flat', color: '#cfe6ee', opacity: 0.15, transparent: true, depthWrite: false, side: 'double' } });
    for (const x of [-1.3, 0, 1.3]) caja(x, 1.4, 10.9, 0.06, 2.8, 0.06, '#5a4232');
    muro('z', -5, 5, 11, 3.6, CREMA, [{ desde: 6, hasta: 10, alto: 2.9, antepecho: 0.5 }]);
    ventana('z', -5, 6, 10, 0.5, 2.9, 4, '#5a4232');
    muro('z', 5, 5, 11, 3.6, CREMA);
    muro('x', 5, -5, 5, 3.6, CREMA, [{ desde: -1.5, hasta: 1.5, alto: 3.0 }]);
    for (const s of [-1, 1]) muro('x', 5, s < 0 ? -6 : 5, s < 0 ? -5 : 6, 3.2, CREMA);
    totem(-2.1, 7.3, 30, { color: '#3b2a20', marco: '#c99a5b', reverso: '#f6eee3' });
    panelEstacion(ambiente.fichas[0], 0, 4.88, 1.85, 8, -90, METAL);
    placa(0, 3.3, 5.12, 3.4, 0.5, 0, rotulo('Pabellón de lectura', 'Mesas de consulta', { fondo: CAFE }));
    placa(4.89, 3.08, 8, 2.4, 0.5, -90, rotulo('Portadas', 'Letras en Movimiento', { fondo: CAFE }));
    planta(-4.4, 10.4); planta(4.4, 10.4, 1.7); planta(-4.4, 5.6, 1.8); planta(4.4, 5.6);
    el('a-plane', { position: '0 0.006 10.2', rotation: '-90 0 0', width: 2.4, height: 1.4, material: { color: '#6e3f2e', roughness: 1 } });
    for (const z of [6.4, 9.4]) charco(0, 0.01, z, 4, 3, '#ffe2b8', 0.08);

    /* ——— Pabellón de vidrio (x −6…6, z −6…5) con techo a dos aguas ——— */
    piso(-6, 6, -6, 5, acabado(piedra(), 12, 11, 2.0, { color: '#e1a183' }));
    muro('z', -6, -6, 5, 3.2, CREMA, [
      { desde: -5.6, hasta: -1.5, alto: 2.95, antepecho: 0.45 }, { desde: -1.5, hasta: 1.5, alto: 2.85 }, { desde: 1.5, hasta: 4.6, alto: 2.95, antepecho: 0.45 },
    ]);
    ventana('z', -6, -5.6, -1.5, 0.45, 2.95, 4, '#5a4232');
    ventana('z', -6, 1.5, 4.6, 0.45, 2.95, 3, '#5a4232');
    muro('z', 6, -6, 5, 3.2, CREMA, [{ desde: -5.6, hasta: 4.6, alto: 2.95, antepecho: 0.45 }]);
    ventana('z', 6, -5.6, 4.6, 0.45, 2.95, 8, '#5a4232');
    muro('x', -6, -6, 6, 3.2, CREMA, [{ desde: -1.5, hasta: 1.5, alto: 2.85 }]);
    {
      // Techo a dos aguas: cumbrera a 4,6 m, aleros a 3,2 m; cabios de madera y paños de vidrio.
      const inclinacion = Math.atan2(1.4, 6) * 180 / Math.PI, largo = Math.hypot(6, 1.4);
      for (const s of [-1, 1]) {
        el('a-box', { position: `${s * 3} 3.92 -0.5`, rotation: `0 0 ${-s * inclinacion}`, width: largo, height: 0.02, depth: 11.2, material: { shader: 'flat', color: '#d6ecf2', opacity: 0.16, transparent: true, depthWrite: false } });
        for (let z = -5.9; z <= 4.9; z += 1.08) caja(s * 3, 3.86, z, largo, 0.13, 0.09, madera(largo, 0.13), `0 0 ${-s * inclinacion}`);
        caja(s * 6, 3.25, -0.5, 0.24, 0.12, 11.2, madera(0.24, 11.2, '#6e4a33'));
      }
      caja(0, 4.6, -0.5, 0.16, 0.2, 11.2, madera(0.16, 11.2, '#6e4a33'));
      for (const z of [-5.88, 4.88]) el('a-triangle', { position: `0 0 ${z}`, 'vertex-a': '0 4.6 0', 'vertex-b': '-6 3.2 0', 'vertex-c': '6 3.2 0', material: { color: CREMA, roughness: 1, side: 'double' } });
    }
    // Mesas de consulta con ejemplares, lámparas colgantes y bancas.
    const texturaAbierta = (() => {
      const [c, g] = lienzo(512, 320, '#fbf7ef');
      g.fillStyle = 'rgba(80, 60, 40, 0.18)'; g.fillRect(250, 0, 12, 320);
      g.fillStyle = CAFE; g.fillRect(34, 36, 190, 110);
      g.fillStyle = '#c9a27c'; g.beginPath(); g.arc(386, 92, 52, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#7d6a58';
      for (let k = 0; k < 6; k++) { g.fillRect(34, 172 + k * 22, 190 - (k % 3) * 18, 5); g.fillRect(290, 172 + k * 22, 190 - (k % 2) * 30, 5); }
      g.fillStyle = COLOR.tinta; g.font = `400 26px ${SERIF}`; g.fillText('Letras en', 290, 50); g.fillText('Movimiento', 290, 80);
      return c.toDataURL('image/jpeg', 0.9);
    })();
    function ejemplar(x, z, giro, abierta = false) {
      const g = el('a-entity', { position: `${x} 0.802 ${z}`, rotation: `0 ${giro} 0` });
      el('a-plane', { rotation: '-90 0 0', width: abierta ? 0.56 : 0.3, height: abierta ? 0.35 : 0.3, material: { shader: 'flat', src: abierta ? texturaAbierta : portadaChica } }, g);
    }
    for (const x of [-2.6, 2.6]) {
      const z = -0.5;
      sombra(x, 0, z, 1.3, 3.5, 0.5);
      caja(x, 0.76, z, 1.2, 0.07, 3.4, madera(1.2, 3.4, '#9a6a4c'));
      for (const dx of [-0.5, 0.5]) for (const dz of [-1.55, 1.55]) caja(x + dx, 0.37, z + dz, 0.07, 0.74, 0.07, '#3a3128');
      obstaculos.push({ x, z, ancho: 0.95, fondo: 2.05 });
      for (const s of [-1, 1]) banca(x + s * 1.0, z, 3.0, true, '#7a5238');
      ejemplar(x - 0.28, z - 1.15, 12); ejemplar(x + 0.22, z - 0.35, -8); ejemplar(x - 0.1, z + 1.2, 25); ejemplar(x + 0.1, z + 0.45, x < 0 ? 90 : -90, true);
      for (const dz of [-0.9, 0.9]) {
        caja(x, 3.17, z + dz, 0.015, 1.6, 0.015, '#2b2420');
        el('a-cone', { position: `${x} 2.36 ${z + dz}`, 'radius-bottom': 0.27, 'radius-top': 0.07, height: 0.26, 'open-ended': true, 'segments-radial': 24, material: { color: TERRACOTA, roughness: 0.5, side: 'double' } });
        el('a-sphere', { position: `${x} 2.27 ${z + dz}`, radius: 0.06, material: { shader: 'flat', color: '#fff3d6' } });
        charco(x, 0.81, z + dz, 1.2, 1.2, '#ffe1b0', 0.16);
      }
    }
    // Revisteros junto al muro sur, con la portada de la revista.
    for (const x of [-3.7, 3.7]) {
      const g = el('a-entity', { position: `${x} 0 4.76`, rotation: '0 180 0' });
      el('a-box', { position: '0 0.85 0.06', width: 2.1, height: 1.7, depth: 0.06, material: madera(2.1, 1.7, '#7a5238') }, g);
      for (const y of [0.55, 1.2]) {
        el('a-box', { position: `0 ${y - 0.17} -0.04`, width: 2.0, height: 0.04, depth: 0.16, material: { color: METAL, roughness: 0.4, metalness: 0.4 } }, g);
        for (let k = 0; k < 5; k++) el('a-plane', { position: `${-0.8 + k * 0.4} ${y} 0.02`, width: 0.32, height: 0.32, material: { shader: 'flat', src: portadaChica } }, g);
      }
      obstaculos.push({ x, z: 4.7, ancho: 1.4, fondo: 0.5 });
    }
    panelEstacion(ambiente.fichas[1], 1, -3.8, 1.85, -5.88, 0, METAL);
    panelEstacion(ambiente.fichas[2], 2, 3.8, 1.85, -5.88, 0, METAL);
    placa(0, 3.72, -5.86, 3.0, 0.6, 0, rotulo('Páginas destacadas', 'Galería de la revista', { fondo: CAFE }));
    planta(-5.3, -5.3, 1.7); planta(5.3, -5.3); planta(5.3, 3.9, 1.6);
    for (const z of [-4, 0.5, 3.6]) charco(0, 0.012, z, 3.2, 3.2, '#fff1dc', 0.07);

    /* ——— Galería de páginas destacadas (x −4…4, z −14…−6) ——— */
    piso(-4, 4, -14, -6, acabado(roble(), 8, 8, 2.2, { color: '#cfae8a' }));
    muro('z', -4, -14, -6, 3.2, BEIGE);
    muro('z', 4, -14, -6, 3.2, BEIGE);
    muro('x', -14, -4, 4, 3.2, BEIGE, [{ desde: -3, hasta: 3, alto: 3.0, antepecho: 0.5 }]);
    ventana('x', -14, -3, 3, 0.5, 3.0, 4, '#5a4232');
    techo(-4, 4, -14, -6, 3.2, '#f4ece0', 0.25);
    el('a-plane', { position: '0 3.19 -10', rotation: '90 0 0', width: 1.6, height: 7.4, material: { shader: 'flat', color: '#fffaf0' } });
    for (let z = -13.2; z <= -6.8; z += 1.6) caja(0, 3.08, z, 8, 0.16, 0.12, madera(8, 0.16, '#9b7552'));
    [[-3.895, 90], [3.895, -90]].forEach(([x, giro], lado) => {
      [-7.7, -10, -12.3].forEach((z, k) => reservado(x, 1.62, z, giro, { indice: 2, titulo: 'Página destacada', detalle: `Letras en Movimiento · ${lado * 3 + k + 1}`, color: CAFE, escala: 1.25, luz: 0.36 }));
    });
    placa(-3.89, 2.82, -10, 3.2, 0.42, 90, rotulo('Páginas destacadas', 'Selección de la revista', { fondo: BEIGE, tinta: COLOR.tinta, acento: COLOR.oroTinta, alto: 220 }));
    placa(3.89, 2.82, -10, 3.2, 0.42, -90, rotulo('Calendario A', 'Edición en preparación', { fondo: BEIGE, tinta: COLOR.tinta, acento: COLOR.oroTinta, alto: 220 }));
    banca(0, -12.7, 2.4, false, '#7a5238');
    for (const z of [-7.6, -10, -12.4]) charco(0, 0.012, z, 3.6, 2.4, '#fff3dc', 0.08);

    /* ——— Jardín de lectura (x −15,5…−6, z −5,5…4,5) con pérgola ——— */
    piso(-15.5, -6.1, -5.5, 4.5, acabado(cesped(), 9.4, 10, 2.0));
    for (const [x1, x2, z1, z2] of [[-10.2, -6.1, -0.8, 0.8], [-13.4, -9.6, -2.4, 2.4]]) {
      const p = el('a-plane', { class: 'interactivo piso', position: `${(x1 + x2) / 2} 0.006 ${(z1 + z2) / 2}`, rotation: '-90 0 0', width: x2 - x1, height: z2 - z1, material: acabado(piedra(), x2 - x1, z2 - z1, 2.0, { color: '#efe2cf' }) });
      p.dataset.tipo = 'piso';
    }
    seto(-10.8, -5.35, 9.4, 0.5); seto(-10.8, 4.35, 9.4, 0.5); seto(-15.35, -0.5, 0.5, 10.2);
    for (const [px, pz] of [[-13, -2.2], [-13, 2.2], [-10, -2.2], [-10, 2.2]]) {
      caja(px, 1.35, pz, 0.14, 2.7, 0.14, madera(0.14, 2.7, '#6e4a33'));
      obstaculos.push({ x: px, z: pz, ancho: 0.32, fondo: 0.32 });
    }
    for (const x of [-13, -10]) caja(x, 2.76, 0, 0.16, 0.18, 5.0, madera(0.16, 5, '#6e4a33'));
    for (let z = -2.4; z <= 2.41; z += 0.4) caja(-11.5, 2.9, z, 3.6, 0.08, 0.08, madera(3.6, 0.08, '#8a6243'));
    for (const z of [-1.5, 1.5]) banca(-11.5, z, 2.0, false, '#7a5238');
    placa(-9.91, 2.42, 0, 2.2, 0.5, 90, rotulo('Jardín de lectura', 'Letras en Movimiento', { fondo: CAFE }));
    {
      // Estanque con borde de piedra.
      const [ex, ez] = [-8.4, -3.4];
      caja(ex, 0.12, ez, 2.4, 0.24, 1.6, acabado(piedra(), 2.4, 1.6, 1.6, { color: '#d9cdb9' }));
      el('a-plane', { position: `${ex} 0.25 ${ez}`, rotation: '-90 0 0', width: 2.1, height: 1.3, material: { color: '#5d8ea3', roughness: 0.15, metalness: 0.3 } });
      obstaculos.push({ x: ex, z: ez, ancho: 1.55, fondo: 1.15 });
    }
    planta(-7, 3.5, 1.6); planta(-14.4, 3.5); planta(-14.4, -4.4, 1.8); planta(-11.5, -4.5);
  }

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[2] = { INICIO, zonas, puertas, destinos, arboles, construir, reflejo: 0.55 };
})();
