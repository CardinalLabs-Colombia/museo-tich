const ficha = (titulo, texto) => ({ titulo, texto });

export const ambientes = {
  1: {
    nombre: 'Galería del Plan Lector',
    resumen: 'Un museo de madera y papel en cinco espacios: vestíbulo, galería con nichos, sala de creaciones visuales, sala audiovisual y patio de lectura. Cada retrato lleva a la obra de un estudiante.',
    alt: 'Vestíbulo de la Sala 01: el título De lectores a creadores sobre la entrada a la galería central, los paneles Leer para comprender y Crear para expresar a cada lado y el patio de lectura al fondo.',
    espacios: [
      { id: 'vestibulo', nombre: 'Vestíbulo' },
      { id: 'galeria', nombre: 'Galería central y nichos' },
      { id: 'visual', nombre: 'Sala de creaciones visuales' },
      { id: 'audiovisual', nombre: 'Sala audiovisual' },
      { id: 'patio', nombre: 'Patio de lectura' },
    ],
  },
  2: {
    nombre: 'Hemeroteca escolar',
    resumen: 'Un vestíbulo con la portada de la revista, un pabellón de vidrio con mesas de consulta, la galería de páginas destacadas y un jardín de lectura con pérgola.',
    alt: 'Vestíbulo de la Sala 02: el logotipo de la revista Letras en Movimiento en un tótem de madera y, detrás, el pabellón de vidrio con sus mesas de consulta.',
    espacios: [
      { id: 'vestibulo', nombre: 'Vestíbulo de la revista' },
      { id: 'pabellon', nombre: 'Pabellón de lectura' },
      { id: 'galeria', nombre: 'Galería de páginas destacadas' },
      { id: 'jardin', nombre: 'Jardín de lectura' },
    ],
    fichas: [
      ficha('Portadas', 'Aquí se presentarán las portadas de Letras en Movimiento, la revista escolar del Calendario A. La primera que llegó es su logotipo.'),
      ficha('Ediciones', 'Las mesas de consulta reunirán las ediciones autorizadas de la revista para leerlas como un conjunto.'),
      ficha('Páginas destacadas', 'La galería mostrará páginas y secciones destacadas de cada edición cuando la profesora Sofía entregue el material.'),
    ],
  },
  3: {
    nombre: 'Estudio de escucha',
    resumen: 'Un claro con pérgola, un estudio de madera con tres cabinas de escucha para pódcasts, entrevistas y narraciones, y un círculo de relatos al aire libre.',
    alt: 'Claro de la Sala 03: una pérgola de madera sobre un camino de piedra lleva al estudio de escucha, con la portada de la sala en un tótem a la izquierda.',
    espacios: [
      { id: 'claro', nombre: 'Claro de la pérgola' },
      { id: 'estudio', nombre: 'Estudio y cabinas de escucha' },
      { id: 'circulo', nombre: 'Círculo de relatos' },
    ],
    fichas: [
      ficha('Pódcasts', 'Cabina reservada para episodios autorizados y sus transcripciones.'),
      ficha('Entrevistas', 'Esta cabina reunirá conversaciones y entrevistas de la comunidad educativa, con su contexto.'),
      ficha('Narraciones', 'Aquí se podrán escuchar relatos autorizados y consultar su versión en texto.'),
    ],
  },
  4: {
    nombre: 'Redacción escolar',
    resumen: 'Un vestíbulo con el periódico mural, una redacción acristalada con mesas de edición y tablero de titulares frente a una plaza, y un estudio de transmisión.',
    alt: 'Vestíbulo de la Sala 04: la portada de Tich en noticias en un tótem, una franja de titulares sobre la puerta y la redacción al fondo.',
    espacios: [
      { id: 'vestibulo', nombre: 'Vestíbulo y periódico mural' },
      { id: 'redaccion', nombre: 'Sala de redacción' },
      { id: 'estudio', nombre: 'Estudio de transmisión' },
    ],
    fichas: [
      ficha('Titulares', 'El tablero mostrará noticias escolares autorizadas y la fecha de cada publicación.'),
      ficha('Reportajes', 'Espacio para crónicas y reportajes que expliquen qué pasó, cuándo y en qué contexto.'),
      ficha('Contenidos digitales', 'La pantalla del estudio dará acceso a los formatos digitales autorizados de la redacción escolar.'),
    ],
  },
  5: {
    nombre: 'Galería curatorial',
    resumen: 'Una logia de columnas, una galería dividida entre Calendario A y Calendario B y una terraza al atardecer con pedestales y vista a las montañas.',
    alt: 'Logia de la Sala 05: columnas de piedra clara, la portada de Colección destacada en un tótem y la galería de los dos calendarios al fondo.',
    espacios: [
      { id: 'logia', nombre: 'Logia de entrada' },
      { id: 'galeria', nombre: 'Galería de los dos calendarios' },
      { id: 'terraza', nombre: 'Terraza del atardecer' },
    ],
    fichas: [
      ficha('Calendario A', 'Muro y vitrinas reservados para una selección de producciones autorizadas del Calendario A.'),
      ficha('Calendario B', 'Muro y vitrinas reservados para una selección de producciones autorizadas del Calendario B.'),
      ficha('Mirada curatorial', 'La cartela explicará cómo se eligieron las piezas y qué diálogo se propone entre ellas.'),
    ],
  },
  6: {
    nombre: 'Cápsula de la memoria',
    resumen: 'Una antecámara circular con la cápsula, una galería abovedada con nichos, el archivo de memoria y un observatorio bajo una cúpula de vidrio, con las obras de 2026.',
    alt: 'Antecámara circular de la Cápsula del Tiempo: la cápsula metálica sobre su pedestal con anillos de luz, bajo un óculo abierto al cielo nocturno, y al fondo la galería abovedada.',
    espacios: [
      { id: 'antecamara', nombre: 'Antecámara de la cápsula' },
      { id: 'galeria', nombre: 'Galería de los retratos' },
      { id: 'archivo', nombre: 'Archivo de memoria' },
      { id: 'observatorio', nombre: 'Observatorio de Calendario A' },
    ],
    fichas: [
      ficha('La cápsula', 'Esto somos hoy. La cápsula guarda las creaciones de 2026 para que, con el tiempo, podamos volver a mirarlas y reconocer cuánto hemos cambiado.'),
      ficha('Galería y archivo', 'En los nichos de la galería están los retratos de la cápsula, y en el archivo de memoria, sus tarjetas. Toca una obra para abrir su ficha.'),
      ficha('Observatorio', 'Al fondo, bajo la cúpula, están las obras de Calendario A con sus portadas. Cada ficha conserva su título, su autor, su curso y el enlace a la obra original.'),
    ],
  },

};

