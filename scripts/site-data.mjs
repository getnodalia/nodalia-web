// The editorial layer of the site: the eight families, what people search for, and honest status words.
// Apps themselves live in data/apps.json; nothing here invents a product, a metric or a capability.

// `hue` is the colour of the family's page and of its chapter on the home page (scripts/palette.mjs).
export const families = [
  { id: 'oficina', label: 'Oficina', title: 'Documentos que se abren donde quieras.', blurb: 'Escribe, calcula, presenta y firma tus documentos.', trait: 'Mismo inicio, mismas preferencias y mismos atajos en las cuatro, y abren los formatos de siempre.', ids: ['letra', 'celdas', 'lamina', 'papel'], hue: 'azure' },
  { id: 'creatividad', label: 'Creatividad', title: 'Imagen, vector, vídeo y movimiento.', blurb: 'Imagen, vector, fotografía, vídeo, animación, interfaces, maquetación, movimiento, 3D, juegos y audio.', trait: 'Una barra superior con selector de espacio de trabajo, el mismo inicio y los mismos diálogos: aprender una es aprender todas.', ids: ['lienzo', 'pluma', 'luz', 'toma', 'anima', 'trama', 'pliego', 'pulso', 'orbe', 'relieve', 'onda'], hue: 'rose' },
  { id: 'ingenieria', label: 'Ingeniería', title: 'Piezas, planos, fluidos, circuitos y cálculo.', blurb: 'Modela piezas, dibuja planos, simula fluidos, diseña circuitos y calcula.', trait: 'Lienzo de trabajo a pantalla completa, menús y paneles compartidos, y motores propios escritos en Rust.', ids: ['torno', 'vortia', 'forja', 'circuito', 'abaco'], hue: 'orange' },
  { id: 'empresa', label: 'Empresa', title: 'Tu equipo, en tu propio servidor.', blurb: 'Habla con tu equipo y lleva el trabajo hasta el final, en tu propio servidor.', trait: 'Se instalan en tu servidor, cifran los mensajes de extremo a extremo y se conectan entre sí.', ids: ['agora', 'hito'], hue: 'leaf' },
  { id: 'desarrollo', label: 'Desarrollo e inteligencia', title: 'Programar con ayuda, sin entregar tu código.', blurb: 'Un editor de código nativo y herramientas para trabajar con modelos de IA.', trait: 'Herramientas para quien programa: un IDE propio y piezas de IA que puedes ejecutar en tu equipo.', ids: ['codigo', 'lumbre'], hue: 'jade' },
  { id: 'sistema', label: 'Sistema y vida digital', title: 'El sistema, la web, la música y el correo.', blurb: 'Un sistema operativo, un navegador, un reproductor de música y un cliente de correo, pensados juntos.', trait: 'Nacen del mismo diseño: se actualizan, se ven y se manejan igual. Nodalia Launcher instala y actualiza todo lo demás.', ids: ['nodalix', 'brujula', 'vinilo', 'buzon', 'launcher'], hue: 'violet' },
  { id: 'domotica', label: 'Domótica', title: 'Paneles para Home Assistant.', blurb: 'Componentes para construir paneles de Home Assistant, el proyecto de Nodalia con más recorrido en la comunidad.', trait: 'Se instalan desde HACS y se editan sin escribir código.', ids: [], hue: 'blue' },
  { id: 'aprender', label: 'Aprendizaje', title: 'Aprender con las aplicaciones reales.', blurb: 'Vídeos cortos con las aplicaciones reales y una herramienta para estudiar con tu propia IA.', trait: 'Cada vídeo recorre la aplicación real en alrededor de un minuto. Pulsa un paso para ir a ese momento.', ids: [], hue: 'saffron' },
];
export const familyById = Object.fromEntries(families.map((family) => [family.id, family]));

// Words people type when they know what they need but not our names. Competitor product names appear
// only as search terms, so someone looking for "photoshop" finds Lienzo; no page ever says Nodalia matches them.
export const intents = [
  { app: 'lienzo', words: 'editar fotos retoque imagen photoshop gimp pintar capas' },
  { app: 'pluma', words: 'ilustración vectorial logotipo illustrator inkscape' },
  { app: 'luz', words: 'fotografía revelado raw lightroom catálogo fotos' },
  { app: 'toma', words: 'editar vídeo montaje premiere davinci timeline' },
  { app: 'anima', words: 'animación dibujo fotograma a fotograma' },
  { app: 'trama', words: 'diseño de interfaces prototipo figma maquetas' },
  { app: 'pliego', words: 'maquetación revista libro indesign publicación' },
  { app: 'pulso', words: 'motion graphics efectos after effects composición' },
  { app: 'orbe', words: 'videojuegos motor de juegos godot unity 2d 3d' },
  { app: 'relieve', words: 'modelado 3d escultura render materiales texturas blender' },
  { app: 'onda', words: 'audio música daw grabar mezclar midi producción ableton logic pro tools fl studio reaper' },
  { app: 'letra', words: 'procesador de textos documentos word docx escribir cartas' },
  { app: 'celdas', words: 'hoja de cálculo excel xlsx tablas fórmulas' },
  { app: 'lamina', words: 'presentaciones diapositivas powerpoint pptx' },
  { app: 'papel', words: 'pdf firmar documentos acrobat formularios' },
  { app: 'torno', words: 'modelado 3d cad piezas mecánicas fusion inventor' },
  { app: 'forja', words: 'planos 2d dibujo técnico autocad dwg dxf' },
  { app: 'vortia', words: 'simulación fluidos cfd aerodinámica' },
  { app: 'circuito', words: 'electrónica esquemas pcb spice simulación circuitos' },
  { app: 'abaco', words: 'cálculo matemáticas matlab simulink scripts' },
  { app: 'agora', words: 'chat equipo mensajería cifrada slack teams' },
  { app: 'hito', words: 'proyectos tareas planificación jira asana' },
  { app: 'codigo', words: 'editor de código ide programar vscode' },
  { app: 'lumbre', words: 'inteligencia artificial modelos locales chat ia' },
  { app: 'nodalix', words: 'sistema operativo linux arch gnome instalar' },
  { app: 'brujula', words: 'navegador web internet' },
  { app: 'vinilo', words: 'música apple music reproductor' },
  { app: 'buzon', words: 'correo email gmail outlook' },
  { app: 'launcher', words: 'instalar actualizar descargar todas las aplicaciones' },
];

// "I want to…" for the picker on the home page: each need points at the app that does it today.
export const needs = [
  { id: 'escribir', label: 'Escribir un documento', app: 'letra' },
  { id: 'calcular', label: 'Hacer cuentas', app: 'celdas' },
  { id: 'foto', label: 'Retocar una foto', app: 'lienzo' },
  { id: 'revelar', label: 'Revelar fotos RAW', app: 'luz' },
  { id: 'video', label: 'Montar un vídeo', app: 'toma' },
  { id: 'pieza', label: 'Diseñar una pieza', app: 'torno' },
  { id: 'plano', label: 'Dibujar un plano', app: 'forja' },
  { id: 'fluido', label: 'Simular un fluido', app: 'vortia' },
  { id: 'chat', label: 'Hablar con mi equipo', app: 'agora' },
  { id: 'musica', label: 'Escuchar música', app: 'vinilo' },
  { id: 'codigo', label: 'Programar', app: 'codigo' },
  { id: 'sistema', label: 'Cambiar de sistema', app: 'nodalix' },
];

// Status words. Only three kinds exist in the data, and the words say what each means.
export const statusWords = {
  early: ['Primeras versiones', 'Se puede descargar y probar. Faltan funciones y puede haber errores.'],
  active: ['Desarrollo activo', 'Se publica con frecuencia y se usa a diario.'],
  soon: ['En desarrollo', 'Todavía no hay versión publicada.'],
};

// Systems an app runs on: the ones with a download pattern, or else the ones its platforms line names.
export const platformsOf = (app) => {
  const known = ['linux', 'mac', 'windows'].filter((os) => app.downloads?.[os] || app.downloads?.[`${os}Alt`]);
  if (known.length) return known;
  const text = String(app.platforms || '').toLowerCase();
  return [['linux', 'linux'], ['mac', 'macos'], ['windows', 'windows']].filter(([, word]) => text.includes(word)).map(([os]) => os);
};
