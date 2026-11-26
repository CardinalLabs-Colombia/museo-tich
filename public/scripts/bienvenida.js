/* Bienvenida audiovisual de la portada.
   Música original generada en el navegador (Web Audio) y narración con la voz del
   navegador, como en el museo original. No descarga audio ni usa servicios externos.
   Sin JavaScript, el botón es un enlace normal que entra al museo. */
(() => {
  const disparador = document.querySelector('[data-bienvenida]');
  const dialogo = document.querySelector('#bienvenida');
  if (!disparador || !dialogo || typeof dialogo.showModal !== 'function') return;

  const destino = disparador.getAttribute('href');
  const frase = dialogo.querySelector('.bienvenida-frase');
  const estado = dialogo.querySelector('.bienvenida-estado');
  const botonSonido = dialogo.querySelector('#bv-sonido');
  const botonEntrar = dialogo.querySelector('#bv-entrar');
  const FRASES = [
    'Bienvenidos a Tich School CREA, el Museo Digital de Voces, Lecturas y Experiencias.',
    'Este es un espacio donde las ideas se transforman en creaciones, donde las lecturas dialogan con la vida y donde cada estudiante tiene la oportunidad de compartir su mirada del mundo.',
    'Aquí encontrarán historias, reflexiones, podcasts, videos, noticias, revistas y producciones digitales que revelan el talento, la imaginación y la creatividad de nuestra comunidad educativa.',
    'En este museo no solo exhibimos trabajos. Conservamos experiencias, reconocemos aprendizajes y celebramos las voces que construyen nuestra historia.',
    'Los invitamos a descubrir, escuchar, leer y emocionarse.',
    'Porque cada historia merece ser escuchada y cada voz merece encontrar su lugar.',
    'Tich School CREA. De lectores a creadores. Una historia que merece ser contada.',
  ];
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duracion = (texto) => 1200 + texto.split(/\s+/).length * 420;

  /* ——— Música generativa original («Piano suave»): Cmaj7 – Am7 – Fmaj7 – G6 ——— */
  const ACORDES = [[130.81, 164.81, 196.0, 246.94], [110.0, 130.81, 164.81, 196.0], [87.31, 110.0, 130.81, 164.81], [98.0, 123.47, 146.83, 196.0]];
  const MELODIA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  let ctx = null, maestro = null, canal = null, reloj = null, proxAcorde = 0, proxNota = 0, paso = 0;
  let silencio = false, hablando = false;

  function audio() {
    if (ctx) return ctx;
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return null;
    ctx = new Contexto();
    maestro = ctx.createGain();
    maestro.gain.value = 0.9;
    maestro.connect(ctx.destination);
    canal = ctx.createGain();
    canal.gain.value = 0;
    canal.connect(maestro);
    return ctx;
  }
  function tono(f, inicio, dur, vol, tipo = 'sine', salida = maestro) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = tipo;
    osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, inicio);
    g.gain.exponentialRampToValueAtTime(vol, inicio + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    osc.connect(g).connect(salida);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.1);
  }
  function acorde(frecuencias, inicio, dur) {
    for (const f of frecuencias) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0, inicio);
      g.gain.linearRampToValueAtTime(0.05, inicio + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, inicio + dur);
      osc.connect(g).connect(canal);
      osc.start(inicio);
      osc.stop(inicio + dur + 0.1);
    }
  }
  function programar() {
    const horizonte = ctx.currentTime + 1.2;
    while (proxAcorde < horizonte) { acorde(ACORDES[paso % 4], proxAcorde, 5.2); proxAcorde += 5.2; paso++; }
    while (proxNota < horizonte) {
      tono(MELODIA[Math.floor(Math.random() * MELODIA.length)], proxNota, 2.4, 0.09, 'sine', canal);
      proxNota += 1.7 + Math.random() * 1.4;
    }
  }
  function nivel() { return hablando ? 0.12 : 0.4; }
  function iniciarMusica() {
    if (!audio()) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    tono(65.41, t, 2.2, 0.12, 'triangle');
    tono(98.0, t + 0.5, 2.0, 0.1, 'triangle');
    tono(130.81, t + 1.0, 2.2, 0.1);
    tono(659.25, t + 1.2, 1.6, 0.08);
    tono(987.77, t + 1.38, 1.8, 0.06);
    proxAcorde = t + 0.05;
    proxNota = t + 1.4;
    canal.gain.setTargetAtTime(nivel(), t, 0.8);
    reloj = setInterval(programar, 400);
  }
  function ajustarMusica() {
    if (!ctx) return;
    canal.gain.setTargetAtTime(nivel(), ctx.currentTime, 0.35);
    maestro.gain.setTargetAtTime(silencio ? 0 : 0.9, ctx.currentTime, 0.15);
  }
  function detenerMusica(rapido) {
    if (!ctx) return;
    clearInterval(reloj);
    reloj = null;
    maestro.gain.setTargetAtTime(0, ctx.currentTime, rapido ? 0.05 : 0.5);
    const c = ctx;
    setTimeout(() => c.close?.(), rapido ? 300 : 1800);
    ctx = null;
  }

  /* ——— Narración frase a frase: los subtítulos siguen a la voz ——— */
  let generacion = 0, actual = 0, temporizador = null, vigia = null, conVoz = true;

  function mostrar(i) {
    actual = i;
    if (reducido) { frase.textContent = FRASES[i]; return; }
    frase.classList.add('cambia');
    setTimeout(() => { frase.textContent = FRASES[i]; frase.classList.remove('cambia'); }, 220);
  }
  function avanzar(g, i, espera) {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { if (g === generacion) decir(i); }, espera);
  }
  function decir(i) {
    const g = generacion;
    clearTimeout(vigia);
    if (i >= FRASES.length) { terminar(); return; }
    mostrar(i);
    if (!conVoz || !window.TichVoz?.disponible()) { conVoz = false; avanzar(g, i + 1, duracion(FRASES[i])); return; }
    const u = window.TichVoz.enunciado(FRASES[i], silencio ? 0 : 1);
    u.onstart = () => { if (g === generacion) { hablando = true; ajustarMusica(); } };
    u.onend = () => { if (g !== generacion) return; hablando = false; ajustarMusica(); avanzar(g, i + 1, 450); };
    u.onerror = (e) => {
      if (g !== generacion || e.error === 'interrupted' || e.error === 'canceled') return;
      conVoz = false;
      hablando = false;
      ajustarMusica();
      estado.textContent = e.error === 'not-allowed'
        ? 'El navegador no permitió la voz. La bienvenida continúa con subtítulos y música.'
        : 'La voz en español no está disponible en este dispositivo. La bienvenida continúa con subtítulos y música.';
      avanzar(g, i + 1, duracion(FRASES[i]));
    };
    // Vigía: algunos motores no avisan al terminar; la bienvenida nunca se queda detenida.
    vigia = setTimeout(() => { if (g === generacion && actual === i) { window.speechSynthesis.cancel(); hablando = false; ajustarMusica(); decir(i + 1); } }, duracion(FRASES[i]) * 2 + 4000);
    window.speechSynthesis.resume?.();
    window.speechSynthesis.speak(u);
  }
  function callar() {
    generacion++;
    clearTimeout(temporizador);
    clearTimeout(vigia);
    if (window.TichVoz?.disponible()) window.speechSynthesis.cancel();
    hablando = false;
  }
  function terminar() {
    callar();
    detenerMusica(false);
    estado.textContent = 'Entrando al museo…';
    setTimeout(() => { window.location.href = destino; }, reducido ? 200 : 1400);
  }

  disparador.addEventListener('click', (evento) => {
    evento.preventDefault();
    generacion++;
    conVoz = true;
    silencio = false;
    botonSonido.setAttribute('aria-pressed', 'false');
    botonSonido.querySelector('[data-etiqueta]').textContent = 'Silenciar';
    estado.textContent = '';
    frase.textContent = '';
    dialogo.showModal();
    iniciarMusica();
    // La primera frase se pide dentro del clic: los navegadores móviles lo exigen.
    if (window.TichVoz?.disponible()) window.speechSynthesis.cancel();
    else conVoz = false;
    decir(0);
  });

  botonSonido.addEventListener('click', () => {
    silencio = !silencio;
    botonSonido.setAttribute('aria-pressed', String(silencio));
    botonSonido.querySelector('[data-etiqueta]').textContent = silencio ? 'Activar sonido' : 'Silenciar';
    botonSonido.querySelector('[data-icono="volumen"]').hidden = silencio;
    botonSonido.querySelector('[data-icono="silencio"]').hidden = !silencio;
    ajustarMusica();
    if (conVoz && window.TichVoz?.disponible()) { callar(); decir(actual); }
  });

  botonEntrar.addEventListener('click', () => { callar(); detenerMusica(true); window.location.href = destino; });
  dialogo.addEventListener('cancel', () => { callar(); detenerMusica(true); });
  dialogo.addEventListener('close', () => { callar(); detenerMusica(true); disparador.focus(); });
})();
