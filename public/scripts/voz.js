/* Voz del navegador para el museo (síntesis local, sin servicios externos).
   Reconstruida del museo original: prioriza voces femeninas en español de Colombia
   y de Latinoamérica; si no hay una con nombre conocido, usa cualquier voz en español. */
(() => {
  const FEMENINAS = /(Paulina|Monica|Mónica|Lucia|Lucía|Helena|Sabina|Dalia|Elvira|Laura|Maria|María|Catalina|Paloma|Salom[eé]|Ximena|Google.*(español|Spanish))/i;
  const MASCULINAS = /(Jorge|Diego|Pablo|Juan|Alvaro|Álvaro|Andres|Andrés|Enrique|Raul|Raúl|Antonio|Manuel)/i;
  const ORDEN = ['es-co', 'es-419', 'es-mx', 'es-us', 'es-ar', 'es-cl', 'es-pe', 'es-es'];
  const idioma = (v) => v.lang.toLowerCase().replaceAll('_', '-');

  function disponible() {
    return typeof window.speechSynthesis?.speak === 'function' && typeof window.SpeechSynthesisUtterance === 'function';
  }

  function elegir() {
    if (!disponible()) return null;
    const espanolas = window.speechSynthesis.getVoices().filter((v) => idioma(v).startsWith('es'));
    const candidatas = espanolas.filter((v) => FEMENINAS.test(v.name));
    for (const codigo of ORDEN) {
      const voz = candidatas.find((v) => idioma(v) === codigo);
      if (voz) return voz;
    }
    return candidatas[0] ?? espanolas.find((v) => !MASCULINAS.test(v.name)) ?? espanolas[0] ?? null;
  }

  /** Crea un enunciado en español con el ritmo del museo original. */
  function enunciado(texto, volumen = 1) {
    const u = new SpeechSynthesisUtterance(texto);
    const voz = elegir();
    if (voz) u.voice = voz;
    u.lang = voz?.lang ?? 'es-CO';
    u.rate = 0.95;
    u.pitch = 1;
    u.volume = volumen;
    return u;
  }

  // Algunas plataformas cargan las voces tarde; pedirlas temprano las prepara.
  if (disponible()) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  }

  window.TichVoz = { disponible, elegir, enunciado };
})();
