/* Sala 04 · Tich en noticias: una redacción escolar de tres espacios frente a una plaza.
   Vestíbulo con la portada de la sala y el periódico mural (sur) → sala de redacción con mesas de
   edición, tablero de titulares y un ventanal hacia la plaza (este) → estudio de transmisión con su
   set, cámaras y pantalla de contenidos digitales (oeste). Mientras llega el material, las noticias
   son marcos reservados. Medidas en metros; se entra por el sur (+z) mirando al norte (−z). */
(() => {
  const zonas = {
    vestibulo: { x: [-4.55, 4.55], z: [5.45, 10.55] },
    redaccion: { x: [-7.55, 7.55], z: [-6.55, 4.55] },
    estudio: { x: [-16.55, -8.45], z: [-5.55, 3.55] },
  };
  const puertas = [
    { entre: ['vestibulo', 'redaccion'], x: [-1.25, 1.25], z: [4.3, 5.7], a: { x: 0, z: 5.9 }, b: { x: 0, z: 4.1 } },
    { entre: ['redaccion', 'estudio'], x: [-8.7, -7.3], z: [-1.35, 0.35], a: { x: -7.1, z: -0.5 }, b: { x: -8.9, z: -0.5 } },
  ];
  const destinos = {
    vestibulo: { x: 0, z: 10.3, giro: 0 },
    redaccion: { x: 0, z: 4.0, giro: 0 },
    estudio: { x: -9.2, z: -0.5, giro: 90 },
  };
  const INICIO = { x: 0, y: 1.6, z: 10.3 };
  // Árboles de la plaza y alrededor de la planta (x −18…9, z −8…12).
  const arboles = Array.from({ length: 16 }, (_, i) => {
    const a = i / 16 * Math.PI * 2 + 0.3;
    return [-5 + Math.sin(a) * (17 + (i * 7 % 4)), 1 + Math.cos(a) * (15 + (i * 5 % 3)), 1.2 + (i * 11 % 6) * 0.2];
  }).filter(([x, z]) => x < 7 && !(x > -19 && z > -9.5 && z < 13))
    .concat([[12, -8.5, 1.3], [12, 6.5, 1.3], [17, -8.5, 1.4], [17, 6.5, 1.2], [-10, 8, 1.4], [-14, 7.5, 1.2], [-6.5, 13.5, 1.3], [6.5, 13.5, 1.3], [-19.5, -2, 1.6], [-12, -10, 1.5], [-3, -10.5, 1.4], [4, -10, 1.6]]);

  function construir(api) {
    const { el, sombra, lienzo, SERIF, SANS, COLOR, obstaculos, ambiente } = api;
    const { acabado, roble, piedra, terrazo, caja, piso, techo, muro, ventana, rotulo, placa, charco, panelEstacion, planta, totem, reservado } = window.TichMuseo.kit(api);
    const AZUL = '#244769', CLARO = '#e6ecee', OSCURO = '#30465f', ROJO = '#c8423b', METAL = '#7f97ad';
    const claro = () => terrazo('redaccion', [204, 210, 214], [[176, 190, 204], [120, 140, 162], [206, 196, 178], [246, 246, 244]]);
    const nocturno = () => terrazo('set', [38, 48, 64], [[98, 122, 150], [190, 196, 204], [60, 76, 98], [220, 190, 140]]);
    const brillo = (color) => ({ shader: 'flat', color });
    const pantalla = (() => {
      const [c, g] = lienzo(512, 320, '#ffffff');
      g.fillStyle = AZUL; g.fillRect(0, 0, 512, 64);
      g.fillStyle = '#ffffff'; g.font = `600 30px ${SERIF}`; g.fillText('Tich en noticias', 22, 43);
      g.fillStyle = ROJO; g.fillRect(400, 20, 92, 26);
      g.fillStyle = '#ffffff'; g.font = `700 15px ${SANS}`; g.fillText('2026', 428, 39);
      g.fillStyle = '#c9d6e2'; g.fillRect(22, 88, 200, 130);
      g.fillStyle = '#1b2b4b'; g.font = `700 22px ${SANS}`; g.fillText('Titular en preparación', 244, 108, 250);
      g.fillStyle = '#8a97a8';
      for (let k = 0; k < 7; k++) g.fillRect(244, 132 + k * 22, 240 - (k % 3) * 30, 6);
      for (let k = 0; k < 3; k++) g.fillRect(22, 246 + k * 22, 460 - (k % 2) * 80, 6);
      return c.toDataURL('image/jpeg', 0.9);
    })();

    /* ——— Luz: día nublado y claro; interiores frescos ——— */
    el('a-entity', { light: 'type: hemisphere; color: #f2f6fb; groundColor: #8b96a0; intensity: 0.85' });
    el('a-entity', { light: 'type: ambient; color: #eef3f8; intensity: 0.32' });
    el('a-entity', { light: 'type: directional; color: #fff6e8; intensity: 1.05', position: '10 10 4' });
    el('a-entity', { light: 'type: point; color: #ffe7c4; intensity: 1.5; distance: 9; decay: 1.5', position: '-13.5 3.2 -1' });
    el('a-entity', { light: 'type: point; color: #dfe9ff; intensity: 0.9; distance: 8; decay: 1.6', position: '-10.5 3 2.5' });

    /* ——— Vestíbulo (x −5…5, z 5…11) ——— */
    piso(-5, 5, 5, 11, acabado(claro(), 10, 6, 2.4, { roughness: 0.35 }));
    techo(-5, 5, 5, 11, 3.6, '#eef2f4');
    muro('x', 11, -5, 5, 3.6, CLARO, [{ desde: -1.3, hasta: 1.3, alto: 2.8 }]);
    el('a-plane', { position: '0 1.4 10.95', width: 2.6, height: 2.8, material: { shader: 'flat', color: '#cfe6ee', opacity: 0.15, transparent: true, depthWrite: false, side: 'double' } });
    for (const x of [-1.3, 0, 1.3]) caja(x, 1.4, 10.9, 0.06, 2.8, 0.06, '#2c3e50');
    muro('z', -5, 5, 11, 3.6, CLARO, [{ desde: 6, hasta: 10, alto: 2.9, antepecho: 0.5 }]);
    ventana('z', -5, 6, 10, 0.5, 2.9, 4, '#2c3e50');
    muro('z', 5, 5, 11, 3.6, CLARO);
    muro('x', 5, -8, 8, 3.8, CLARO, [{ desde: -1.5, hasta: 1.5, alto: 3.0 }]);
    // Franja de titulares sobre la entrada a la redacción.
    {
      const [c, g] = lienzo(2048, 128, '#10223d');
      g.fillStyle = ROJO; g.fillRect(0, 0, 250, 128);
      g.fillStyle = '#ffffff'; g.font = `800 52px ${SANS}`; g.fillText('NOTICIAS', 18, 84);
      g.font = `600 50px ${SANS}`; g.fillStyle = '#e8eef6';
      g.fillText('Tich en noticias  ·  Redacción escolar 2026  ·  Ambos calendarios  ·  Periodismo y contenidos digitales', 290, 84);
      const franja = c.toDataURL('image/png');
      placa(0, 3.32, 5.12, 9.2, 0.56, 0, franja);
      placa(0, 3.32, 4.88, 9.2, 0.56, 180, franja);
    }
    totem(-2.5, 7.5, 32, { color: '#1f3046', marco: '#9fb5c9', reverso: '#eef2f6' });
    // Periódico mural: corcho con notas reservadas para los titulares que lleguen.
    caja(4.86, 1.75, 8, 0.05, 1.7, 3.6, { color: '#c49a6c', roughness: 1 });
    caja(4.84, 1.75, 8, 0.06, 1.82, 3.72, '#6e4a33');
    [6.85, 7.95, 9.05].forEach((z, k) => reservado(4.8, 1.75, z, -90, { indice: 0, titulo: 'Noticia escolar', detalle: `Periódico mural · ${k + 1}`, color: AZUL, escala: 1.15, luz: 0 }));
    placa(4.86, 2.95, 8, 3.0, 0.45, -90, rotulo('Periódico mural', 'Noticias del año', { fondo: AZUL }));
    planta(-4.4, 10.4); planta(4.4, 10.4, 1.6); planta(-4.4, 5.6, 1.8);
    el('a-plane', { position: '0 0.006 10.2', rotation: '-90 0 0', width: 2.4, height: 1.4, material: { color: '#2b3e57', roughness: 1 } });
    for (const z of [6.4, 9.4]) charco(0, 0.01, z, 4, 3, '#e8f1ff', 0.08);

    /* ——— Sala de redacción (x −8…8, z −7…5) ——— */
    piso(-8, 8, -7, 5, acabado(claro(), 16, 12, 2.4, { roughness: 0.35 }));
    muro('z', -8, -7, 5, 3.8, CLARO, [{ desde: -1.7, hasta: 0.7, alto: 3.0 }]);
    muro('z', 8, -7, 5, 3.8, CLARO, [{ desde: -6.6, hasta: 4.6, alto: 3.4, antepecho: 0.35 }]);
    ventana('z', 8, -6.6, 4.6, 0.35, 3.4, 8, '#2c3e50');
    muro('x', -7, -8, 8, 3.8, CLARO);
    techo(-8, 8, -7, 5, 3.8, '#eef2f4', 0.25);
    for (const x of [-4.6, 0, 4.6]) el('a-plane', { position: `${x} 3.79 -1`, rotation: '90 0 0', width: 0.22, height: 10, material: brillo('#f6fbff') });
    // Tablero de titulares en el muro norte.
    caja(0, 1.95, -6.86, 11, 2.5, 0.06, { color: AZUL, roughness: 0.6 });
    placa(0, 3.42, -6.82, 6.4, 0.5, 0, rotulo('Tablero de titulares', 'Tich en noticias · 2026', { fondo: '#10223d' }));
    panelEstacion(ambiente.fichas[0], 0, 0, 1.92, -6.82, 0, METAL);
    for (const [x, k] of [[-3.3, 1], [-4.6, 2], [3.3, 3], [4.6, 4]]) reservado(x, 1.92, -6.82, 0, { indice: 0, titulo: 'Titular', detalle: `Noticia ${k}`, color: AZUL, escala: 1.0, luz: 0 });
    // Reloj de la redacción.
    {
      const g = el('a-entity', { position: '6.6 2.1 -6.8' });
      el('a-circle', { radius: 0.42, segments: 48, material: brillo('#ffffff') }, g);
      el('a-ring', { 'radius-inner': 0.42, 'radius-outer': 0.47, segments: 48, material: brillo('#1f3046') }, g);
      for (let h = 0; h < 12; h++) el('a-plane', { position: `${Math.sin(h * Math.PI / 6) * 0.35} ${Math.cos(h * Math.PI / 6) * 0.35} 0.002`, rotation: `0 0 ${-h * 30}`, width: 0.025, height: 0.08, material: brillo('#1f3046') }, g);
      el('a-plane', { position: '0.07 0.06 0.004', rotation: '0 0 -60', width: 0.03, height: 0.22, material: brillo('#1f3046') }, g);
      el('a-plane', { position: '-0.1 0.08 0.005', rotation: '0 0 50', width: 0.02, height: 0.3, material: brillo(ROJO) }, g);
    }
    // Mesas de edición en cuatro islas, con pantallas espalda con espalda.
    for (const x of [-3.6, 3.6]) for (const z of [2.0, -3.0]) {
      sombra(x, 0, z, 2.6, 1.6, 0.45);
      caja(x, 0.74, z, 2.4, 0.06, 1.4, acabado(roble(), 2.4, 1.4, 1.6, { color: '#d7c3a5' }));
      for (const dx of [-1.1, 1.1]) caja(x + dx, 0.36, z, 0.06, 0.72, 1.3, '#2c3e50');
      for (const s of [-1, 1]) {
        const g = el('a-entity', { position: `${x} 0.77 ${z + s * 0.18}`, rotation: `0 ${s > 0 ? 0 : 180} 0` });
        el('a-box', { position: '0 0.08 0', width: 0.06, height: 0.16, depth: 0.06, material: { color: '#2b2b2b' } }, g);
        el('a-box', { position: '0 0.36 0', width: 0.72, height: 0.44, depth: 0.04, material: { color: '#1c1f24', roughness: 0.4 } }, g);
        el('a-plane', { position: '0 0.36 0.021', width: 0.66, height: 0.4, material: { shader: 'flat', src: pantalla } }, g);
        el('a-box', { position: '0 0.01 0.32', width: 0.5, height: 0.02, depth: 0.16, material: { color: '#d9dde2' } }, g);
        // Silla.
        const silla = el('a-entity', { position: `${x} 0 ${z + s * 1.05}`, rotation: `0 ${s > 0 ? 0 : 180} 0` });
        el('a-box', { position: '0 0.47 0', width: 0.5, height: 0.07, depth: 0.48, material: { color: '#2f4a66', roughness: 0.9 } }, silla);
        el('a-box', { position: '0 0.8 0.22', width: 0.48, height: 0.55, depth: 0.06, material: { color: '#2f4a66', roughness: 0.9 } }, silla);
        el('a-cylinder', { position: '0 0.23 0', radius: 0.03, height: 0.46, material: { color: '#3a3a3a' } }, silla);
      }
      obstaculos.push({ x, z, ancho: 1.55, fondo: 1.3 });
    }
    panelEstacion(ambiente.fichas[1], 1, -7.88, 1.85, -4.3, 90, METAL);
    placa(-7.89, 3.25, -4.3, 2.6, 0.45, 90, rotulo('Reportajes', 'Crónicas del año', { fondo: AZUL }));
    [1.9, 3.5].forEach((z, k) => reservado(-7.89, 1.75, z, 90, { indice: 1, titulo: 'Reportaje', detalle: `Crónica ${k + 1}`, color: AZUL, escala: 1.15, luz: 0.3 }));
    placa(-7.89, 3.25, -0.5, 2.4, 0.45, 90, rotulo('Estudio', 'Contenidos digitales', { fondo: ROJO }));
    planta(7.3, -6.3, 1.7); planta(-7.3, -6.3); planta(7.3, 4.3, 1.6);
    for (const z of [-4.5, -0.5, 3.2]) charco(0, 0.012, z, 3.2, 3.2, '#eef6ff', 0.07);

    /* ——— Estudio de transmisión (x −17…−8, z −6…4) ——— */
    piso(-17, -8, -6, 4, acabado(nocturno(), 9, 10, 2.4, { roughness: 0.25 }));
    muro('x', -6, -17, -8, 3.8, OSCURO);
    muro('x', 4, -17, -8, 3.8, OSCURO);
    muro('z', -17, -6, 4, 3.8, OSCURO);
    techo(-17, -8, -6, 4, 3.8, '#24344a', 0.2);
    // Pantalla de contenidos digitales en el muro oeste, con la estación de consulta.
    caja(-16.86, 1.95, -1, 0.06, 2.6, 6.2, { color: '#0e1a2b', roughness: 0.3 });
    el('a-plane', { position: '-16.82 1.95 -1', rotation: '0 90 0', width: 6.0, height: 2.4, material: brillo('#16305a') });
    panelEstacion(ambiente.fichas[2], 2, -16.78, 1.95, -1, 90, '#9fb5c9', 1.05);
    for (const [z, k] of [[-3.3, 1], [1.3, 2]]) reservado(-16.79, 1.95, z, 90, { indice: 2, titulo: 'Contenido digital', detalle: `Video ${k}`, color: ROJO, escala: 1.25, luz: 0 });
    // Set: mesa del presentador y dos taburetes.
    sombra(-14.2, 0, -1, 1.2, 3.4, 0.5);
    caja(-14.2, 0.5, -1, 0.9, 1.0, 3.0, { color: '#1f3046', roughness: 0.4 });
    caja(-14.2, 1.02, -1, 1.1, 0.05, 3.2, { color: '#e6ecee', roughness: 0.3 });
    el('a-plane', { position: '-13.74 0.55 -1', rotation: '0 90 0', width: 2.8, height: 0.5, material: { shader: 'flat', src: rotulo('Tich en noticias', 'Estudio escolar', { fondo: AZUL }) } });
    for (const z of [-1.8, -0.2]) {
      el('a-cylinder', { position: `-14.95 0.7 ${z}`, radius: 0.2, height: 0.06, 'segments-radial': 20, material: { color: ROJO } });
      el('a-cylinder', { position: `-14.95 0.35 ${z}`, radius: 0.025, height: 0.7, material: { color: '#9aa4ae', metalness: 0.6 } });
    }
    obstaculos.push({ x: -14.4, z: -1, ancho: 0.95, fondo: 1.95 });
    // Cámaras sobre trípode, mirando al set.
    for (const z of [-4.6, 2.8]) {
      const g = el('a-entity', { position: `-11.4 0 ${z}`, rotation: `0 ${z < 0 ? 142 : 36} 0` });
      for (const a of [0, 120, 240]) el('a-cylinder', { position: `${Math.sin(a * Math.PI / 180) * 0.22} 0.62 ${Math.cos(a * Math.PI / 180) * 0.22}`, rotation: `${Math.cos(a * Math.PI / 180) * 18} 0 ${-Math.sin(a * Math.PI / 180) * 18}`, radius: 0.018, height: 1.28, material: { color: '#2b2b2b' } }, g);
      el('a-box', { position: '0 1.42 0', width: 0.28, height: 0.26, depth: 0.5, material: { color: '#1c1f24', roughness: 0.5 } }, g);
      el('a-cylinder', { position: '0 1.42 -0.32', rotation: '90 0 0', radius: 0.09, height: 0.18, material: { color: '#2b2b2b', metalness: 0.5, roughness: 0.3 } }, g);
      el('a-sphere', { position: '0.1 1.58 0.2', radius: 0.025, material: brillo('#ff4a3d') }, g);
      obstaculos.push({ x: -11.4, z, ancho: 0.45, fondo: 0.45 });
    }
    // Barra de luces y aviso «Al aire».
    caja(-12.5, 3.5, -1, 0.08, 0.08, 8, { color: '#3a3a3a', metalness: 0.6 });
    for (const z of [-4, -2, 0, 2]) {
      el('a-cylinder', { position: `-12.5 3.3 ${z}`, rotation: '-60 90 0', radius: 0.12, height: 0.3, 'open-ended': true, material: { color: '#2b2b2b', side: 'double' } });
      charco(-14.2, 0.012, z * 0.6 - 0.4, 2.4, 2.4, '#ffe9c8', 0.12);
    }
    {
      const [c, g] = lienzo(512, 160, '#5c1512');
      g.fillStyle = '#ff5a48'; g.font = `800 92px ${SANS}`; g.textAlign = 'center'; g.fillText('AL AIRE', 256, 114);
      caja(-8.15, 3.3, -0.5, 0.08, 0.36, 1.1, '#1c1f24');
      placa(-8.2, 3.3, -0.5, 1.0, 0.31, -90, c.toDataURL('image/png'));
    }
    placa(-12.5, 3.2, 3.88, 3.2, 0.5, 180, rotulo('Estudio de transmisión', 'Contenidos digitales', { fondo: ROJO }));

    /* ——— Plaza (afuera, al este): se ve desde el ventanal de la redacción ——— */
    el('a-plane', { position: '19 0.001 -1', rotation: '-90 0 0', width: 21.6, height: 26, material: acabado(piedra(), 21.6, 26, 2.4, { color: '#e7e1d6' }) });
    for (const [x, z, w, d, h, c] of [[27, -9, 4, 6, 8, '#c9cfd3'], [27.5, -1, 3.6, 6, 11, '#d8c7ad'], [27, 7, 4, 6, 7, '#b9c4c9'], [20, -13.5, 6, 3, 6, '#d6cfbf'], [20, 11.5, 6, 3, 5.5, '#c3cbcf']]) {
      caja(x, h / 2, z, w, h, d, { color: c, roughness: 0.9 });
      const frente = x > 24 ? x - w / 2 - 0.01 : null;
      for (let y = 1.6; y < h - 0.6; y += 1.5) {
        if (frente) el('a-plane', { position: `${frente} ${y} ${z}`, rotation: '0 -90 0', width: d - 1.2, height: 0.55, material: brillo('#7d93a6') });
        else el('a-plane', { position: `${x} ${y} ${z + (z < 0 ? d / 2 + 0.01 : -d / 2 - 0.01)}`, rotation: `0 ${z < 0 ? 0 : 180} 0`, width: w - 1.2, height: 0.55, material: brillo('#7d93a6') });
      }
    }
    for (const [x, z] of [[13, -3], [13, 1.5], [18, -3], [18, 1.5]]) {
      caja(x, 0.42, z, 1.8, 0.07, 0.45, acabado(roble(), 1.8, 0.45, 1.6, { color: '#8a6243' }));
      for (const dx of [-0.75, 0.75]) caja(x + dx, 0.2, z, 0.06, 0.4, 0.4, '#3a3a3a');
    }
    for (const [x, z] of [[10.5, -6], [10.5, 4], [15.5, -6], [15.5, 4], [20.5, -6], [20.5, 4]]) {
      el('a-cylinder', { position: `${x} 1.6 ${z}`, radius: 0.05, height: 3.2, material: { color: '#2c3e50' } });
      el('a-sphere', { position: `${x} 3.25 ${z}`, radius: 0.16, material: brillo('#fff3d6') });
    }
  }

  window.TichPlantas = window.TichPlantas || {};
  window.TichPlantas[4] = { INICIO, zonas, puertas, destinos, arboles, construir, cielo: ['#c9d9e8', '#f1f3f2', '#e4e3dc', '#9aa2a6', '#6d7479'], reflejo: 0.6 };
})();
