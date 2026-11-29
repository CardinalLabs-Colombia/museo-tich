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
    marcos: ['Relatos y testimonios', 'Reflexiones de lectura', 'Creaciones audiovisuales', 'Narraciones sonoras', 'Experiencias interactivas', 'Creaciones visuales'],
  },
  2: {
    nombre: 'Hemeroteca escolar',
    resumen: 'Un pabellón de vidrio entre jardines, con portadas y mesas de consulta para la revista del Calendario A.',
    alt: 'Hemeroteca en un pabellón de vidrio con techo inclinado y mesas color terracota.',
    ancho: 13, fondo: 11, alto: 3.6, inicio: 4.25,
    muro: '#f3e6d6', fondoMuro: '#753e38', piso: '#bca487', mueble: '#895244', luz: '#ffedd3',
    fichas: [
      ficha('Portadas', 'Este espacio está previsto para presentar las portadas de la revista escolar del Calendario A.'),
      ficha('Ediciones', 'La mesa de consulta reunirá las ediciones autorizadas de la revista para leerlas como un conjunto.'),
      ficha('Páginas destacadas', 'Las páginas destacadas permitirán recorrer secciones y producciones asociadas a cada edición.'),
    ],
  },
  3: {
    nombre: 'Estudio de escucha',
    resumen: 'Un claro entre árboles con una pérgola de madera y estaciones de escucha para pódcasts, entrevistas y narraciones.',
    alt: 'Estaciones de escucha bajo una pérgola abierta, rodeada de árboles.',
    ancho: 10, fondo: 12, alto: 3.45, inicio: 4.7,
    muro: '#c9c9b6', fondoMuro: '#244d45', piso: '#a3947a', mueble: '#305e51', luz: '#fff1dd',
    fichas: [
      ficha('Pódcasts', 'Estación reservada para episodios autorizados y sus transcripciones.'),
      ficha('Entrevistas', 'Este espacio reunirá conversaciones y entrevistas de la comunidad educativa, con su contexto.'),
      ficha('Narraciones', 'Aquí se podrán escuchar relatos autorizados y consultar su versión en texto.'),
    ],
  },
  4: {
    nombre: 'Redacción escolar',
    resumen: 'Una redacción acristalada que mira hacia una plaza, con tablero de titulares y mesas de edición.',
    alt: 'Redacción azul con mesas de edición, ventanales y una plaza entre edificios al fondo.',
    ancho: 14, fondo: 12, alto: 3.8, inicio: 4.55,
    muro: '#dee5e5', fondoMuro: '#244769', piso: '#a7b0b1', mueble: '#45708d', luz: '#f0f7ff',
    fichas: [
      ficha('Titulares', 'El tablero mostrará noticias escolares autorizadas y la fecha de cada publicación.'),
      ficha('Reportajes', 'Espacio para crónicas y reportajes que expliquen qué pasó, cuándo y en qué contexto.'),
      ficha('Contenidos digitales', 'Esta estación dará acceso a los formatos digitales autorizados de la redacción escolar.'),
    ],
  },
  5: {
    nombre: 'Galería curatorial',
    resumen: 'Una terraza al atardecer con pedestales y vistas a las montañas. Aquí dialogarán obras de ambos calendarios.',
    alt: 'Terraza abierta de piedra clara, con pedestales y un paisaje de montañas al atardecer.',
    ancho: 12, fondo: 11, alto: 4.3, inicio: 4.25,
    muro: '#f3ecdc', fondoMuro: '#0a1f4d', piso: '#c9bba4', mueble: '#b18c52', luz: '#fff0d6',
    fichas: [
      ficha('Calendario A', 'Pedestal reservado para una selección de producciones autorizadas del Calendario A.'),
      ficha('Calendario B', 'Pedestal reservado para una selección de producciones autorizadas del Calendario B.'),
      ficha('Mirada curatorial', 'La cartela explicará cómo se eligieron las piezas y qué diálogo se propone entre ellas.'),
    ],
  },
  6: {
    nombre: 'Cápsula de la memoria',
    resumen: 'Una antecámara circular con la cápsula, una galería abovedada con nichos, el archivo de memoria y un observatorio bajo una cúpula de vidrio, con las obras de 2026.',
    alt: 'Antecámara circular de la Cápsula del Tiempo: la cápsula metálica sobre su pedestal con anillos de luz, bajo un óculo abierto al cielo nocturno, y al fondo la galería abovedada.',
    ancho: 11, fondo: 13, alto: 3.8, inicio: 5.15,
    muro: '#d9cdb8', fondoMuro: '#19334d', piso: '#9e8469', mueble: '#67503d', luz: '#ffe8bf',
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

