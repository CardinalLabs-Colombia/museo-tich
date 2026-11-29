/* Saludos de los anfitriones: J.L. Santoz con su saludo generado con ElevenLabs y Sofía con la voz
   del navegador (como en el museo original, que priorizaba una voz femenina colombiana). */
(() => {
  const botones = [...document.querySelectorAll('.escuchar')];
  if (!botones.length) return;
  let activo = null;
  let reproductor = null;

  const estadoDe = (boton) => boton.parentElement.querySelector('.escuchar-estado');
  const etiqueta = (boton) => boton.querySelector('[data-etiqueta]');

  function marcar(boton, sonando) {
    boton.setAttribute('aria-pressed', String(sonando));
    const nombre = boton.dataset.nombre ?? (boton.dataset.nombre = etiqueta(boton).textContent);
    etiqueta(boton).textContent = sonando ? 'Detener' : nombre;
  }
  function detener() {
    if (reproductor) { reproductor.pause(); reproductor.currentTime = 0; }
    if (window.TichVoz?.disponible()) window.speechSynthesis.cancel();
    if (activo) marcar(activo, false);
    activo = null;
  }

  for (const boton of botones) {
    if (boton.dataset.voz && window.TichVoz?.disponible()) boton.hidden = false;
    boton.addEventListener('click', () => {
      const repetir = activo === boton;
      detener();
      if (repetir) return;
      activo = boton;
      marcar(boton, true);
      estadoDe(boton).textContent = '';
      if (boton.dataset.audio) {
        reproductor ??= new Audio();
        reproductor.src = boton.dataset.audio;
        reproductor.onended = () => { if (activo === boton) detener(); };
        reproductor.play().catch(() => {
          estadoDe(boton).textContent = 'No se pudo reproducir el saludo. Inténtalo de nuevo.';
          detener();
        });
      } else {
        const u = window.TichVoz.enunciado(boton.dataset.voz);
        u.onend = () => { if (activo === boton) detener(); };
        u.onerror = (e) => {
          if (e.error === 'interrupted' || e.error === 'canceled') return;
          estadoDe(boton).textContent = 'La voz en español no está disponible en este dispositivo.';
          detener();
        };
        window.speechSynthesis.speak(u);
      }
    });
  }
})();
