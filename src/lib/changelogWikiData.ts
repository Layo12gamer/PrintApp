export type WikiChangeCategory = 'added' | 'improved' | 'fixed';

export type WikiDemoId = 'cv-gender' | 'print-paper' | 'buttons' | 'pricing';

export interface WikiChangeItem {
  category: WikiChangeCategory;
  module: string;
  title: string;
  mechanism: string;
  impact: string;
  whyForYou?: string;
  demoId?: WikiDemoId;
}

export interface WikiReleaseEntry {
  version: string;
  codename: string;
  date: string;
  status: 'Actual' | 'Estable' | 'Histórica';
  creatorNote?: string;
  summary: string;
  highlights: string[];
  changes: WikiChangeItem[];
  architectureNotes: string[];
}

export type WikiMajorEraId = '7-8' | '6-7' | '5-6' | '4-5' | '3-4';

export interface WikiMajorEraMeta {
  id: WikiMajorEraId;
  rangeLabel: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  demoId?: WikiDemoId;
}

export const WIKI_MAJOR_ERAS: WikiMajorEraMeta[] = [
  {
    id: '7-8',
    rangeLabel: '7.0.0 → 9.0.0',
    shortLabel: '7.0 → 9.0',
    title: 'Presentaciones 16:9, Motion Studio, Helper y temas completos',
    subtitle: 'Etapa actual',
    summary:
      'Reúne todas las publicaciones desde la 7.0.0 hasta la 9.0.0: estudio completo de presentaciones y Motion Graphics, línea de tiempo animada, plantillas vectoriales rediseñadas, identidad frente/reverso lado a lado, CVs en Carta, Helper IA y temas completos.',
    demoId: 'cv-gender',
  },
  {
    id: '6-7',
    rangeLabel: '6.0.0 → 7.0.0',
    shortLabel: '6.0 → 7.0',
    title: 'Impresión 1:1 y asistentes guiados',
    subtitle: 'Precisión física',
    summary:
      'Todo lo que llegó entre la 6.0.0 y la 7.0.0: impresión fiel 1:1 sin rotaciones raras, etiquetas y cuadrículas sincronizadas, credenciales CR80 y selector de color en vivo.',
    demoId: 'print-paper',
  },
  {
    id: '5-6',
    rangeLabel: '5.0.0 → 6.0.0',
    shortLabel: '5.0 → 6.0',
    title: 'Helper IA, pluma Bézier y visión por capas',
    subtitle: 'Automatización creativa',
    summary:
      'Agrupa la llegada de Helper integrado en el estudio, transcripción de audio, imagen a capas editables, pluma vectorial con manejadores Bézier y la primera versión de esta Wiki.',
  },
  {
    id: '4-5',
    rangeLabel: '4.0.0 → 5.0.0',
    shortLabel: '4.0 → 5.0',
    title: 'Escritura directa en hoja, encabezados y escritorio',
    subtitle: 'Salto de motor',
    summary:
      'Concentra en un solo lugar las versiones 4.0.0, 4.5.0, 4.5.1 y 4.5.2: texto directo en página, importación DOCX/PDF, encabezados únicos, suavizado de nodos y base de Windows.',
  },
  {
    id: '3-4',
    rangeLabel: '3.0.0 → 4.0.0',
    shortLabel: '3.0 → 4.0',
    title: 'La base de Print App y la cola local',
    subtitle: 'Origen',
    summary:
      'El punto de partida: Centro de Impresión local, confirmación página por página, cuadrículas automáticas y guardado privado en tu equipo.',
  },
];

export function getReleaseMajorEra(version: string): WikiMajorEraId {
  const match = version.match(/(\d+)/);
  const major = match ? Number(match[1]) : 7;
  if (major >= 7) return '7-8';
  if (major === 6) return '6-7';
  if (major === 5) return '5-6';
  if (major === 4) return '4-5';
  return '3-4';
}

export interface WikiModuleMatrixRow {
  module: string;
  v34: string;
  v45: string;
  v56: string;
  v67: string;
  v78: string;
}

export const WIKI_RELEASES: WikiReleaseEntry[] = [
  {
    version: '9.0.0',
    codename: 'Estudio de Presentaciones 16:9, Motion Timeline, Plantillas Vectoriales e Identidad Lado a Lado',
    date: '26 dic 2026',
    status: 'Actual',
    creatorNote:
      'La 9.0.0 transforma Print App en un estudio completo de presentaciones y Motion Graphics sin perder nada de tu editor de documentos. Añadí selector inicial Presentación vs Documento, 13 plantillas de diapositivas editables, transiciones con Morph real, línea de tiempo con keyframes y curvas Bézier, modo presentador, gráficos e infografías vectoriales, exportación real a PPTX/ODP/Beamer/PNG/WebM y generación de presentaciones con Helper IA. También rehice por completo las plantillas editoriales de Pack 85 a nivel profesional y dejé el documento de identidad con frente arriba a la izquierda y reverso arriba a la derecha.',
    summary:
      'Actualización mayor 9.0.0: Nuevo selector de proyecto (Presentación 16:9 o Documento), estudio de presentaciones con cinta contextual, panel de diapositivas con secciones y clasificador en cuadrícula, biblioteca de 23 transiciones y Morph real por motionKey, línea de tiempo Motion con keyframes y editor de curvas Bézier, gráficos e infografías vectoriales, modo presentador y pantalla completa sincronizados, exportación a PPTX/ODP/Beamer/PNG/WebM, generación con IA (/api/helper/presentation-generate), 20 plantillas editoriales vectoriales rediseñadas y layout de identidad frente/reverso lado a lado en la parte superior.',
    highlights: [
      'Selector moderno al crear proyecto: Presentación 16:9 (con 13 categorías editables) o Documento tradicional.',
      'Estudio completo de presentaciones: cinta contextual (Inicio, Insertar, Diseño, Transiciones, Animaciones y Motion, Presentación), notas del orador e inspector lateral.',
      'Panel de diapositivas con arrastrar/soltar, secciones colapsables, ocultamiento, duplicado preservando motionKey y clasificador en cuadrícula.',
      'Motor determinístico de animación (motionEngine.ts) con 23 transiciones en 6 categorías, 21 presets de motion, 15 curvas easing + Bézier personalizada y Morph real.',
      'Línea de tiempo Motion expandible con regla de tiempo, cabezal reproducible, FPS (24/30/60), barras arrastrables/redimensionables, keyframes y trayectoria.',
      'Gráficos vectoriales (columnas, barras, línea, área, pastel, dona, dispersión, radar), infografías (proceso, línea de tiempo, pirámide, embudo, comparativa, organigrama, KPIs, ciclo) y soporte de video/audio.',
      'Modo Presentador y reproducción a pantalla completa con temporizador, pantalla negra/blanca (B/W), vista de siguiente diapositiva y sincronización BroadcastChannel.',
      'Exportación real a PowerPoint (.pptx editable), OpenDocument (.odp), LaTeX Beamer (.tex ZIP), secuencia PNG ZIP y video WebM.',
      'Generación de presentaciones editables completas con Helper IA (/api/helper/presentation-generate).',
      'Rediseño integral de 20 plantillas vectoriales en templatesPack85.ts y ajuste de identidad CR80/Foto de identidad: lado frontal arriba a la izquierda y reverso arriba a la derecha.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Selector y Plantillas',
        title: 'Selector Presentación vs Documento y 13 plantillas de diapositivas',
        mechanism:
          'ProjectTypeChooser.tsx y src/lib/presentationTemplates.ts (13 categorías × 5 diapositivas editables con motionKey, gráficos, transiciones y notas).',
        impact:
          'Inicia proyectos de diapositivas o documentos desde un flujo limpio y profesional sin mezclar herramientas.',
      },
      {
        category: 'added',
        module: 'Estudio de Presentaciones',
        title: 'Cinta contextual, Filmstrip, Lienzo 16:9 e Inspector',
        mechanism:
          'PresentationRibbon.tsx, SlidePanel.tsx y PresentationCanvasStage.tsx integrados en App.tsx para projectType === "presentation".',
        impact:
          'Experiencia completa de edición directa, secciones, notas del orador y propiedades contextuales manteniendo intacto el editor de Documentos.',
      },
      {
        category: 'added',
        module: 'Motion Graphics',
        title: 'Motor determinístico, 23 transiciones, Morph y Timeline',
        mechanism:
          'src/lib/motionEngine.ts, MotionTimelineDock.tsx y TransitionLibraryPanel.tsx (con CurveEditor cúbico Bézier).',
        impact:
          'Anima elementos con keyframes, trayectorias, curvas de aceleración e interpolación Morph real entre diapositivas.',
      },
      {
        category: 'added',
        module: 'Datos y Multimedia',
        title: 'Gráficos vectoriales, infografías, video y audio',
        mechanism:
          'ChartInfographicElement.tsx integrado en PageSheetRenderer.tsx para renderizado compartido en lienzo, miniaturas y modo presentador.',
        impact:
          'Visualizaciones nítidas y totalmente editables directamente en las diapositivas o documentos.',
      },
      {
        category: 'added',
        module: 'Presentación y Exportación',
        title: 'Reproductor con vista de presentador, exportación PPTX/ODP/Beamer/WebM e IA',
        mechanism:
          'PresentationPlayer.tsx (BroadcastChannel), presentationExporters.ts (pptxgenjs + JSZip + MediaRecorder), ExportPresentationModal.tsx, AiPresentationModal.tsx y POST /api/helper/presentation-generate.',
        impact:
          'Presenta, genera con IA y exporta tus diapositivas a formatos profesionales editables o video.',
      },
      {
        category: 'improved',
        module: 'Plantillas e Identidad',
        title: 'Reconstrucción vectorial de templatesPack85 e identidad frente/reverso lado a lado',
        mechanism:
          'templatesPack85.ts reconstruido con 20 composiciones vectoriales limpias (caché :v9 en NewProjectTemplateModal.tsx); id-card-cr80, foto-identidad, IdPhotoPrintModal.tsx y el creador CR80 en App.tsx colocan el frente arriba a la izquierda y el reverso arriba a la derecha.',
        impact:
          'Plantillas con calidad editorial real y credenciales listas para imprimir alineadas horizontalmente en la parte superior.',
      },
    ],
    architectureNotes: [
      'Se mantiene DB_VERSION = 4 en IndexedDB para conservar intactos todos los documentos, proyectos y assets locales.',
      'El editor de Documentos original permanece sin cambios cuando projectType !== "presentation".',
      'La vista de presentador sincroniza diapositivas mediante BroadcastChannel sin usar window.open ni window.alert.',
      'La compilación del instalador Windows NSIS y el ciclo real de auto-actualización en GitHub Releases siguen pendientes de ejecutarse en GitHub Actions / Windows.',
    ],
  },
  {
    version: '8.10.2',
    codename: 'Helper Estudio, Modo Llamada con Voz Natural, 6 Temas, Ajuste Word y 44 Plantillas',
    date: '26 dic 2026',
    status: 'Estable',
    creatorNote:
      'En la 8.10.2 rediseñé por completo Helper para que se sienta limpio y rápido, agregué comandos @/ para funciones de texto y lienzo, modo llamada con voces naturales (Gemini TTS) para hablar como con un amigo mientras edita en vivo, animaciones reales de escritura con pequeñas correcciones humanas y movimiento de capas/grupos, un registro de versiones estilo Wiki + Reddit en cascada, 6 temas base completos, ajuste de texto estilo Word para formas e iconos y 44 plantillas profesionales limpias.',
    summary:
      'Actualización 8.10.2: Rediseño completo de la interfaz de Helper, paleta de comandos @/, modo llamada con voz natural Gemini TTS (Zephyr, Kore, Puck, Charon, Fenrir), edición animada de elementos y grupos en el lienzo, animación humana al escribir, wiki de versiones en cascada (etapa → sub-versión) con votos, 6 temas base integrados, ajuste de texto estilo Word para formas e iconos, y 44 nuevas plantillas editoriales limpias.',
    highlights: [
      'Helper rediseñado con vista limpia, pestañas de navegación inferior (Chat, Resumen, Notas, Fuentes, Audio, Visión) y barra de acciones directa.',
      'Paleta de comandos @/ (y /) para acceder rápido a funciones de texto, objetos, grupos, ajuste Word, páginas y voz.',
      'Modo Llamada en vivo con voces naturales Gemini TTS (Zephyr, Kore, Puck, Charon, Fenrir) en español e inglés, con respaldo local automático.',
      'Edición animada real por IA: mueve, escala, rota, agrupa, ajusta estilos y envuelve elementos suavemente paso a paso, y escribe con pequeñas correcciones humanas.',
      'Wiki de versiones en cascada: elige primero la etapa mayor y luego la sub-versión para leer su ficha estructurada con votos estilo Reddit.',
      '6 temas base conectados en todo el estudio: Diurno, Papel, Obsidian, Pizarra, Bosque y Medianoche.',
      'Ajuste de texto estilo Word («Plasmar en el texto») extendido a formas e iconos (Cuadrado, Estrecho, Arriba/abajo, Detrás, Delante).',
      '44 nuevas plantillas profesionales y limpias (sin exceso de degradados) editables directamente sobre el lienzo con formas integradas.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Helper UI y @/',
        title: 'Interfaz limpia de estudio y comandos @/',
        mechanism:
          'HelperPanel.tsx rediseñado con cabecera minimalista, navegación subrayada y autocompletado HELPER_SLASH_COMMANDS (27 comandos en 5 categorías).',
        impact:
          'Menor ruido visual y acceso inmediato por teclado a acciones de texto, diseño, capas y llamada.',
        whyForYou:
          'Así trabajas mucho más rápido sin perder espacio en pantalla.',
      },
      {
        category: 'added',
        module: 'Modo Llamada y Voz',
        title: 'Llamada en vivo con voz natural Gemini TTS',
        mechanism:
          'CompanionCallOverlay.tsx + ruta /api/helper/tts con gemini-3.8-flash-lite-tts y gemini-3.8-flash-tts (voces Zephyr, Kore, Puck, Charon, Fenrir) y respaldo SpeechSynthesis.',
        impact:
          'Voces mucho más naturales y expresivas para conversar mientras ves los cambios en la hoja.',
      },
      {
        category: 'added',
        module: 'IA en el Lienzo',
        title: 'Operaciones animadas sobre elementos/grupos y escritura humana',
        mechanism:
          'applyHelperElementOpsAnimated en App.tsx (move, resize, rotate, group, ungroup, setStyle, setWrapMode, addShape, addTextBox) + injectTypoAtHtmlEnd en htmlTypewriter.ts.',
        impact:
          'La IA ya no solo cambia texto: mueve, agrupa y acomoda piezas suavemente mientras ves el proceso.',
      },
      {
        category: 'added',
        module: 'Temas Base',
        title: '6 temas base completos conectados',
        mechanism:
          'BASE_THEMES y resolveBaseThemeMeta en themeHarmony.ts conectados a SettingsView.tsx y App.tsx (Diurno, Papel, Obsidian, Pizarra, Bosque, Medianoche).',
        impact:
          'Cada tema ajusta coherentemente fondo, paneles, tarjetas y bordes mientras las hojas siguen en blanco puro.',
      },
      {
        category: 'added',
        module: 'Plantillas y Ajuste Word',
        title: '44 nuevas plantillas limpias y ajuste de texto para formas e iconos',
        mechanism:
          'src/lib/templatesPack85.ts integrado en projectTemplates.ts + getElementWrapMode extendido en richTextRenderer.ts, PageSheetRenderer.tsx, EditorCanvas.tsx, ContextMenu.tsx y PropertiesPanel.tsx.',
        impact:
          'Documentos profesionales sin exceso de degradados que aprovechan texto directo en lienzo y formas ajustadas al flujo.',
      },
      {
        category: 'improved',
        module: 'Wiki de Actualizaciones',
        title: 'Selector en cascada y fichas tipo Wiki con votos',
        mechanism:
          'ChangelogModal.tsx actualizado con selector de Etapa Mayor → Sub-versión, tabla estructurada de cambios y VoteRail vertical con Firebase.',
        impact:
          'Explorar cada versión y sub-versión es ordenado y mantiene la votación de la comunidad.',
      },
    ],
    architectureNotes: [
      'Se mantiene DB_VERSION = 4 en IndexedDB para preservar intactos todos los documentos y assets locales.',
      'El motor de voz natural (/api/helper/tts) usa Gemini 3.8 TTS (v1beta) en servidor con respaldo automático a SpeechSynthesis del navegador.',
      'El ajuste de texto estilo Word se unificó mediante getElementWrapMode en richTextRenderer.ts, PageSheetRenderer.tsx, EditorCanvas.tsx, ContextMenu.tsx y PropertiesPanel.tsx.',
    ],
  },
  {
    version: '8.5.0',
    codename: 'Compañero IA con voz, comentarios flotantes, assets globales y formato .layco',
    date: '25 dic 2026',
    status: 'Estable',
    creatorNote:
      'Quería que Print App se sintiera como trabajar con un amigo que está ahí contigo: revisa tu página, opina, deja comentarios al margen, habla en español o inglés (voz femenina o masculina) y te ayuda a retocar zonas concretas de una imagen. Además ordené las plantillas por secciones (incluyendo GDD, Character Design Sheet y Moodboard), separé assets del documento y assets globales, creé el formato propio .layco, mejoré grupos/capas superiores y añadí el tirador oscuro para redondear esquinas al instante.',
    summary:
      'Actualización mayor 8.5.0: Compañero IA proactivo con voz ES/EN y búsqueda web, resumen de documento y burbujas de comentarios al margen, modificador de imagen por zona con IA, panel dedicado de permisos IA, assets por documento vs globales, plantillas organizadas por secciones (Básicas, Profesionales, Desarrollo/Juegos, Diseño), submenú flotante de fuentes con vista previa real, firma agrupada con línea vectorial, prioridad a grupos y capas frontales, tirador oscuro de redondeo de esquinas, 6 nuevas formas/marcos, encabezados/pies dentro del margen, formato propio .layco e historial ampliado de actualizaciones.',
    highlights: [
      'Compañero IA proactivo con pestaña flotante rápida, memoria editable, voz ES/EN (Femenina/Masculina), búsqueda en internet y panel «Asistente IA y Permisos» en Configuración.',
      'Resumen de documento y burbujas flotantes de comentarios en el margen derecho (tuyos o de la IA) con etiquetas de acción y botón «Pedir opinión a la IA».',
      'Modificador de imagen por IA desde clic derecho: selecciona una zona de la imagen y describe el cambio para reemplazarla o insertar una copia.',
      'Assets del documento vs Globales: clic derecho para hacer global cualquier asset o moverlo solo a este documento, más gestión directa de globales desde el Inicio.',
      'Plantillas agrupadas por secciones: Básicas, Profesionales y CVs, Desarrollo y Juegos (GDD, Character Design Sheet, Tech Spec/RFC), Diseño y Marketing (Moodboard, Póster), Educativo e Impresión rápida.',
      'Submenú flotante independiente para cambiar la fuente desde clic derecho con cada tipografía renderizada en su propio estilo.',
      'Plantilla de firma mejorada en grupo (nombre cursivo, línea vectorial independiente y datos debajo), 6 nuevas formas/marcos y encabezados/pies dentro del margen.',
      'Mayor comodidad al mover/escalar priorizando selección/grupo y capas superiores, más un tirador oscuro en barra para ajustar el redondeo de esquinas.',
      'Formato propio .layco que conserva capas, comentarios, resumen, notas del compañero y assets (compatible al importar con .json, .laycoprint y .laicoprint).',
    ],
    changes: [
      {
        category: 'added',
        module: 'Compañero IA y Voz',
        title: 'Pestaña rápida proactiva, voz ES/EN (F/M), búsqueda web y panel de permisos',
        mechanism:
          'CompanionQuickWidget, voiceCompanion.ts (SpeechSynthesis/SpeechRecognition), rutas /api/helper/companion-proactive y /api/helper/chat con google_search y memoria opcional, más la pestaña «Asistente IA y Permisos» en SettingsView.',
        impact:
          'Habla o escribe con el asistente en cualquier momento, controla exactamente qué acciones tiene permitidas y recibe sugerencias sin esperar siempre tu primer mensaje.',
        whyForYou:
          'Quería que la IA se sintiera cercana y bajo tu control, nunca invasiva y siempre lista para ayudarte a avanzar más rápido.',
      },
      {
        category: 'added',
        module: 'Resumen y Comentarios',
        title: 'Resumen de documento y burbujas flotantes al margen',
        mechanism:
          'DocumentCommentsOverlay en el margen derecho de la hoja, acción «Dejar comentario» en clic derecho, estado comments en PageDocument y rutas /api/helper/document-summary y /api/helper/comment-reply.',
        impact:
          'Resalta fragmentos, deja notas o citas de la IA («La IA sacó información de aquí», «La IA piensa que esto podría quedar mejor») y responde hilos sin ensuciar la página impresa.',
        whyForYou:
          'Así revisas documentos largos con claridad y mantienes tus notas y las de la IA en un solo sitio.',
      },
      {
        category: 'added',
        module: 'Imagen con IA',
        title: 'Modificador de imagen por zona desde clic derecho',
        mechanism:
          'ImageAiModifierModal con selector rectangular de región y ruta /api/helper/image-modify.',
        impact:
          'Elige una zona concreta de una imagen, describe el cambio (texto, iconos o detalles) y reemplaza o inserta la versión modificada.',
      },
      {
        category: 'added',
        module: 'Assets Globales',
        title: 'Separación entre assets del documento y globales',
        mechanism:
          'Campos scope y projectId en IndexedDB, menú contextual de assets en LeftStudioPanel y modal de gestión de globales en ProjectsDashboard.',
        impact:
          'Lo que subes a un documento se queda en ese documento salvo que lo marques como global o lo agregues directo desde el Inicio.',
      },
      {
        category: 'added',
        module: 'Plantillas',
        title: 'Galería por secciones con plantillas de Desarrollo y Diseño',
        mechanism:
          'Categorías basicas, profesionales, desarrollo, diseno, educativo, rapida y mis-plantillas en projectTemplates.ts y NewProjectTemplateModal.',
        impact:
          'Incluye Hoja con título, Lista estructurada, GDD completo, Character Design Sheet, Tech Spec / RFC, Moodboard Visual y Póster Editorial.',
      },
      {
        category: 'improved',
        module: 'Lienzo, Grupos y Formas',
        title: 'Prioridad a capas superiores/grupos, tirador de redondeo y 6 nuevas formas',
        mechanism:
          'Hit-testing priorizado en EditorCanvas, nuevo tirador oscuro tipo barra para cornerRadiusMm, 6 formas/marcos en vectorLibrary.ts y encabezados/pies dentro de marginsMm en headerFooterUtils.ts.',
        impact:
          'Agarrar y estirar elementos o grupos se siente mucho más preciso, redondear esquinas es inmediato y los encabezados/pies respetan el área de margen.',
      },
      {
        category: 'improved',
        module: 'Menú contextual y Firmas',
        title: 'Submenú flotante de fuentes y firma vectorial agrupada',
        mechanism:
          'Panel flotante data-layco-font-submenu en ContextMenu.tsx con tipografías reales y preset signature en textTemplates.ts compuesto por nombre cursivo, línea vectorial y datos dentro del mismo groupId.',
        impact:
          'Elegir fuente es visual e inmediato y las firmas se mueven y redimensionan limpiamente como un solo grupo.',
      },
      {
        category: 'added',
        module: 'Formato .layco y Actualizaciones',
        title: 'Exportación .layco e historial ampliado de versiones',
        mechanism:
          'exportProjectBackup/importProjectBackup en db.ts preservan comentarios, resumen, notas y assets por scope; SettingsView consulta hasta 8 releases en GitHub.',
        impact:
          'Respaldos completos en formato propio con compatibilidad retroactiva y mejor visibilidad de las versiones publicadas.',
      },
    ],
    architectureNotes: [
      'Se mantiene DB_VERSION = 4 en IndexedDB para preservar todos los proyectos y assets locales existentes.',
      'Los nuevos campos en AppSettings, PrintProject, PageDocument y assets son opcionales para compatibilidad total con documentos previos.',
      'El modificador de imagen usa un modelo de pago en servidor (/api/helper/image-modify); las demás funciones operan en el flujo estándar de /api/helper/*.',
    ],
  },
  {
    version: '7.5.25',
    codename: 'CVs en Carta, tu tema en toda la app y notas más humanas',
    date: '23 dic 2026',
    status: 'Estable',
    creatorNote:
      'Quería que dejaras de sentir partes de la app como si fueran de otro programa. Por eso traje tu tema —fondo degradado, acento y color de botones— directo a Actualizaciones, a Sobre Layo y al Centro de Impresión. También pasé todos los currículums a tamaño Carta, añadí el cambio rápido entre Masculino y Femenino para ahorrarte editar palabra por palabra, y reescribí cada novedad contándote de verdad por qué pensé en añadirla para ti.',
    summary:
      'Currículums siempre en tamaño Carta con selector Masculino/Femenino automático, impresión más precisa con atajos rápidos, Changelog y Sobre Layo totalmente integrados con tu tema y reorganizados, actualizador de escritorio más claro y un Inicio más pulido.',
    highlights: [
      'Todos los currículums ahora usan tamaño Carta (8.5 × 11 pulg.) para que coincidan con las hojas reales que más se usan al imprimir.',
      'Añadí el botón Masculino / Femenino en el creador de CV: al cambiarlo, adapta automáticamente estado civil, nacionalidad, ejemplos y textos sin que tengas que corregirlos a mano.',
      'El Centro de Impresión ahora reconoce explícitamente el papel Carta/A4/Legal, sigue los colores de tu tema y trae atajos rápidos (Original 1:1, Carta B/N y Carta Color).',
      'La sección de Actualizaciones y Sobre Layo ya no se queda negra fija: respeta tu degradado, tus colores y el modo Diurno o Obsidian, y ahora está mucho mejor organizada.',
      'Cada cambio del registro trae una nota personal explicándote en qué estaba pensando al hacerlo y cómo te facilita el día.',
      'El actualizador de Windows ahora muestra el estado paso a paso, la comparación de versiones y las notas de cada publicación con total claridad.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Currículum Vitae',
        title: 'Selector Masculino / Femenino y adaptación inteligente',
        mechanism:
          'Nuevo campo gender en CvQuestionnaireData con adaptCvDataToGender y getDefaultCvDataForGender aplicados en tiempo real sobre estado civil, nacionalidad, ejemplos y profesiones.',
        impact:
          'Cambia entre Masculino y Femenino con un clic y los textos del CV se ajustan al instante.',
        whyForYou:
          'Pensé en cuántas veces haces varios currículums seguidos en una papelería o para tu familia; tener que cambiar «Soltero» por «Soltera» o «Dominicano» por «Dominicana» uno por uno quita tiempo innecesario, así que mejor que la app lo haga por ti.',
        demoId: 'cv-gender',
      },
      {
        category: 'improved',
        module: 'Currículum Vitae',
        title: 'Tamaño Carta por defecto en todas las plantillas de CV',
        mechanism:
          'STARTER_PROJECT_TEMPLATES, buildCvPagesFromQuestionnaire, CvQuestionnaireModal, NewProjectTemplateModal y ProjectsDashboard unificados en preset Carta (215.9 × 279.4 mm).',
        impact:
          'Todos los CV salen listos para papel Carta real sin desajustes ni recortes al imprimir.',
        whyForYou:
          'Me daba rabia cuando un CV salía en A4 y al imprimir en hoja Carta normal se descuadraban los márgenes. Dejarlo siempre en Carta te evita sustos justo cuando ya tienes al cliente esperando.',
        demoId: 'cv-gender',
      },
      {
        category: 'improved',
        module: 'Impresión',
        title: 'Detección real de papel Carta/A4/Legal, tema coherente y atajos rápidos',
        mechanism:
          'resolveCssPageSize en triggerFastDirectDomPrint emite @page con nombre de papel (letter, A4, legal); PrintCenterView usa variables CSS del tema y suma 3 presets en 1 clic.',
        impact:
          'La impresora entiende mejor el tamaño exacto de tu hoja y puedes alternar entre 1:1, Carta B/N y Carta Color en segundos.',
        whyForYou:
          'Quería que imprimir se sintiera igual de cómodo que editar: menos menús repetitivos, colores consistentes con tu gusto y la tranquilidad de saber qué hoja exacta va a salir.',
        demoId: 'print-paper',
      },
      {
        category: 'improved',
        module: 'Sobre Layo y Actualizaciones',
        title: 'Tema aplicado por completo y organización más limpia',
        mechanism:
          'ChangelogModal reemplaza los fondos negros fijos (#050507 / #0B0B0F) por layco-panel, layco-shell-bg, layco-card-grad y variables --layco-accent-* / --layco-btn-*; Sobre Layo reorganizado con secciones claras.',
        impact:
          'Tanto Diurno como cualquier degradado Obsidian que elijas ahora se reflejan también en esta ventana.',
        whyForYou:
          'Si te tomaste el tiempo de personalizar la app a tu gusto, no tenía ningún sentido abrir Actualizaciones o mi perfil y encontrarte un cuadro negro fijo. Quise que todo respire el mismo estilo que elegiste.',
      },
      {
        category: 'improved',
        module: 'Actualizador Windows',
        title: 'Panel de actualizaciones más completo y fácil de entender',
        mechanism:
          'Stepper visual de estado, comparación de versión instalada vs publicada, notas desplegables de la release, hora de última comprobación y mejores mensajes de error en Electron y Web.',
        impact:
          'Sabes siempre en qué paso está la actualización y tus proyectos locales se mantienen intactos.',
        whyForYou:
          'A nadie le gusta darle a «Buscar actualización» y quedarse adivinando si pasó algo o si se van a perder sus documentos. Así lo ves todo claro, paso a paso y sin dudas.',
      },
      {
        category: 'improved',
        module: 'Inicio (Hub)',
        title: 'Superficies más coherentes y acceso más cómodo',
        mechanism:
          'Unificación de tarjetas, botones de importación y plantillas rápidas con layco-card-grad y bordes del tema activo, eliminando colores rígidos en oscuro.',
        impact:
          'El Inicio se siente mucho más armónico, limpio y alineado con el resto del estudio.',
        whyForYou:
          'El Inicio es lo primero que ves cada vez que abres Print App; quería que te recibiera con un diseño ordenado que de verdad te dé gusto usar todos los días.',
      },
    ],
    architectureNotes: [
      'Todos tus documentos en IndexedDB (DB_VERSION = 4) y votos en Firestore permanecen intactos.',
      'El nuevo campo gender en cvQuestionnaireData es opcional para mantener compatibilidad total con CVs guardados anteriormente.',
    ],
  },
  {
    version: '7.5.20',
    codename: 'Botones a tu estilo y Plantillas en un solo lugar',
    date: '23 dic 2026',
    status: 'Estable',
    creatorNote:
      'Esta opción es una de mis favoritas porque te deja personalizar todavía más cómo se siente tu espacio de trabajo: ahora puedes elegir el color de los botones totalmente aparte del fondo y del acento general (sólido o degradado, con contraste automático para que el texto siempre se lea claro). Además, pensé que sería mucho más cómodo que el botón «Plantillas» de la barra lateral abriera la misma galería completa de siempre, sin vistas recortadas ni pasos de más.',
    summary:
      'Un paso más hacia una interfaz consistente y totalmente tuya: galería completa de Plantillas unificada en la barra lateral, color de botones independiente del fondo y del acento (con modo sólido o degradado y contraste automático), y pulido general en toda la experiencia de Inicio y Configuración.',
    highlights: [
      'Pensé que no tenía sentido tener dos vistas distintas para lo mismo: ahora pulsar «Plantillas» en la barra lateral abre exactamente la misma galería completa con vista previa real, búsqueda y categorías.',
      'Esta opción es una de mis favoritas para personalizar: ahora los botones tienen su propio color independiente del fondo y del acento, con opción de seguir el acento o usar un color sólido/degradado propio.',
      'Añadí muestras rápidas (incluyendo Negro Puro) y contraste automático de texto en botones para que cualquier combinación que elijas —amarillo, naranja, negro o degradado— se vea nítida y legible.',
      'Se actualizó el aviso de novedades del Inicio y el registro completo con notas más cercanas y fáciles de leer.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Personalización y Tema',
        title: 'Color de botones independiente del fondo y acento',
        mechanism:
          'Nuevas claves opcionales buttonColorMode, buttonColorType, buttonColor y buttonColorTo en AppSettings con cálculo automático de contraste (--layco-btn-bg, --layco-btn-on, --layco-btn-glow) en deriveThemeVars.',
        impact:
          'Puedes combinar cualquier degradado de fondo con botones sólidos o degradados distintos manteniendo siempre legibilidad perfecta.',
        whyForYou:
          'A veces te encanta un fondo oscuro tranquilo pero quieres botones llamativos o minimalistas en negro puro. Esta opción la disfruto muchísimo porque te da ese toque personal de verdad.',
        demoId: 'buttons',
      },
      {
        category: 'improved',
        module: 'Navegación de Plantillas',
        title: 'Galería unificada desde la barra lateral',
        mechanism:
          'El acceso «Plantillas» de la barra lateral de ProjectsDashboard y los enlaces de catálogo abren directamente NewProjectTemplateModal en la sección templates con estado activo sincronizado.',
        impact:
          'La misma experiencia completa de plantillas, previsualizaciones reales y asistentes guiados sin importar desde dónde entres.',
        whyForYou:
          'Me parecía confuso que dos botones que dicen «Plantillas» mostraran pantallas distintas; ahora vayas por donde vayas entras al mismo catálogo completo.',
      },
      {
        category: 'improved',
        module: 'Configuración y Hub',
        title: 'Controles visuales con vista previa en vivo y banner actualizado',
        mechanism:
          'Tarjeta dedicada de color de botones en SettingsView con selector Sólido/Degradado, swatches rápidos y botones de prueba; actualización del aviso de novedades en Inicio a v7.5.20.',
        impact:
          'Ajustes más claros e inmediatos para dejar Print App exactamente a tu gusto.',
        whyForYou:
          'Nada como ver cómo quedan los botones en el mismo instante en que eliges un color, sin tener que cerrar y volver a abrir pantallas para comprobarlo.',
      },
    ],
    architectureNotes: [
      'Todos los campos nuevos de color de botones son opcionales en AppSettings; no se modifica DB_VERSION (se mantiene en 4) ni tus proyectos locales en IndexedDB.',
      'Fallback automático a las variables --layco-accent-* cuando buttonColorMode está en "follow-accent".',
    ],
  },
  {
    version: '7.5.15',
    codename: 'Todo más cómodo, personal y al instante',
    date: '23 dic 2026',
    status: 'Estable',
    creatorNote:
      'Pensé que les vendría muy bien sentir la app más cercana, rápida y suya. Esta versión junta varias cosas que son de mis favoritas: la calculadora flotante que puedes mover mientras editas para cobrar en el momento sin perder tu ritmo, colores que de verdad respetan lo que eliges (amarillo dorado y naranja vibrante, nada de tonos apagados), un Repositorio de CV donde puedes ver las fotos en lista o vista previa y volver a abrir el cuestionario si lo hiciste aquí, y un balanceo al arrastrar que por fin se siente vivo.',
    summary:
      'Una actualización pensada para trabajar a gusto día a día: asistente de CV instantáneo con paso final de 4 acciones, Repositorio de CV con vistas de lista/cuadrícula y edición guiada, calculadora flotante en vivo dentro del editor, armonía de colores reales en Obsidian y Diurno, ilustraciones rotativas en el Inicio y física de péndulo al arrastrar.',
    highlights: [
      'Pensé en el flujo real de hacer un CV: ahora escribes sin ningún retraso y decides cuándo actualizar la hoja con «Aplicar cambios» (o al cambiar de paso). Al final tienes 4 acciones claras: Vista previa, Entrar a editar manual, Imprimir y Guardar.',
      'Esta opción me encanta para quienes atienden clientes: la calculadora de precios ahora flota en una tarjetita movible mientras editas y calcula cada página real del documento. La quité de la barra lateral para que no estorbe.',
      'Sabía que querían personalizar la app sin sorpresas raras: ajusté cómo se combinan los colores para que el amarillo siga siendo amarillo dorado, el naranja sea naranja vibrante y los tonos oscuros combinen con tu paleta.',
      'En el Repositorio de CV ahora puedes alternar entre Vista previa y Lista (mostrando la foto como encabezado si el CV tiene una), y si el CV se creó dentro de la app te aparece el botón «Editar cuestionario».',
      'Mejoré por completo el balanceo al arrastrar: ahora los elementos cuelgan desde el cursor y se mecen con física real mientras los mueves.',
      'El Hub ahora tiene ilustraciones rotativas que siguen tus colores y un aviso sencillo de novedades para que siempre estés al día.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Cuestionario de CV',
        title: 'Escritura instantánea con vista previa al aplicar',
        mechanism:
          'Separación entre draftData y appliedData en CvQuestionnaireModal; buildCvPagesFromQuestionnaire y PageSheetRenderer solo se recalculan al pulsar Aplicar cambios o cambiar de paso.',
        impact:
          'Elimina la lentitud al escribir en los campos y permite revisar la hoja actualizada con un clic.',
        whyForYou:
          'Quería quitar esa sensación pesada al llenar un currículum con prisa: ahora escribes fluido y solo actualizas la vista previa cuando quieras ver cómo va quedando.',
      },
      {
        category: 'added',
        module: 'Flujo de CV',
        title: 'Pantalla final con 4 acciones directas',
        mechanism:
          'Nuevo paso Finalizar con visor ampliado integrado y callback postAction ("edit" | "print" | "save") conectado a App.tsx.',
        impact:
          'Puedes inspeccionar el CV en grande, editarlo manualmente, mandarlo a imprimir o guardarlo directamente.',
        whyForYou:
          'Pensé en el momento exacto en que terminas un CV: nunca sabes si alguien querrá verlo grande, retocarlo a mano, imprimirlo ya o guardarlo. Poner esas 4 opciones juntas te evita vueltas.',
      },
      {
        category: 'added',
        module: 'Repositorio de CV',
        title: 'Gestión de CVs con carpeta dedicada y autoguardado',
        mechanism:
          'src/lib/cvRepository.ts soporta carpetas nativas de Electron, File System Access API en navegadores modernos y descarga de respaldo; acceso rápido en la barra lateral de Inicio.',
        impact:
          'Encuentra, edita o imprime cualquier CV guardado y crea uno nuevo en Banda Azul si no aparece en la búsqueda.',
        whyForYou:
          'Si atiendes clientes o guardas los currículums de tu familia, buscar entre mil archivos sueltos es un lío. Tener un solo lugar con vistas de lista y miniatura te ordena el día.',
      },
      {
        category: 'added',
        module: 'Calculadora de precios',
        title: 'Cotizador de impresión configurable por puntos',
        mechanism:
          'src/lib/pricingCalculator.ts analiza páginas reales (tamaño, imágenes, color y ediciones) con tarifas base 15/10 y pasos de +5 totalmente editables.',
        impact:
          'Te indica al instante cuánto cobrar por cada trabajo dentro del Centro de Impresión o desde la calculadora rápida.',
        whyForYou:
          'Muchas veces se pierde dinero o tiempo calculando mentalmente cuánto cobrar por un trabajo con color, varias fotos y ediciones. Esta tarjetita movible te quita el cálculo de encima.',
        demoId: 'pricing',
      },
    ],
    architectureNotes: [
      'Preservación íntegra de proyectos en IndexedDB (DB_VERSION = 4); los handles de carpeta del Repositorio de CV viven en una base separada.',
      'Autenticación Google y contadores de votos en Firestore sin cambios de esquema.',
    ],
  },
  {
    version: '7.5.10',
    codename: 'Obsidian Purple Gradients, Instant Templates, Classic CV & Spring Physics',
    date: '23 dic 2026',
    status: 'Estable',
    creatorNote:
      'Sentía que al modo oscuro le faltaba carácter y que abrir plantillas se tomaba más tiempo de la cuenta. Aquí me puse a pulir el fondo degradado, hacer que el catálogo abra al instante y dejar el CV Clásico Banda Azul tal como muchos lo necesitan en el día a día.',
    summary:
      'Salto importante en fluidez, personalización visual y acabado: fondos degradados ambientales a elección (Obsidian negro y morado claramente visible de serie, más tinte suave en Diurno), apertura instantánea de Plantillas con caché y carga progresiva, cuestionario de CV interactivo con barra de progreso y arrastre de foto, plantilla CV Clásico Banda Azul reconstruida fielmente con tipografías exactas y encabezado centrado automático si no hay foto, física elástica boing y balanceo con el mouse con cierres suaves en ventanas, Configuración ampliada y actualizador/instalador NSIS reforzado.',
    highlights: [
      'Fondos degradados ambientales visibles desde el primer momento (Obsidian negro y morado por defecto, 7 presets, colores personalizados y control de intensidad).',
      'Estudio de Plantillas instantáneo: caché en memoria, React.memo en PageSheetRenderer y renderizado diferido por viewport para abrir sin esperas.',
      'Cuestionario interactivo de CV renovado con barra de progreso en vivo, estado por paso, botones Ejemplo/Limpiar y subida de foto por arrastrar y soltar con efecto boing.',
      'Plantilla CV Clásico Banda Azul modular y fiel: marco doble azul, tipografía geométrica en el nombre + Times New Roman en cuerpo/tablas, sin elementos sobrantes; si no subes foto no se muestra recuadro y el encabezado queda centrado.',
      'Física de interfaz configurable: cierres suaves en modales (sin cortes bruscos), rebote elástico boing al soltar, inclinación 3D sutil con el mouse y zona de prueba interactiva en Configuración.',
      'Actualizador e instalador Windows reforzado: paquetes diferenciales, elevación segura, botón Instalar y reiniciar, preferencias persistentes de búsqueda/descarga y preservación total de proyectos locales.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Temas y Fondos',
        title: 'Degradados ambientales visibles (Obsidian morado y negro por defecto)',
        mechanism:
          'Variables CSS --layco-bg-grad-from/to/alpha alimentadas desde AppSettings (7 presets + modo personalizado + intensidad) aplicadas al shell, paneles, cabeceras y tarjetas.',
        impact:
          'El modo nocturno y el diurno ahora tienen profundidad real y personalización directa desde Configuración.',
      },
      {
        category: 'improved',
        module: 'Rendimiento de Plantillas',
        title: 'Apertura instantánea de la galería de plantillas',
        mechanism:
          'PageSheetRenderer memoizado, caché global starterPreviewPageCache y montaje diferido por IntersectionObserver en LazySheetSlot con skeleton ligero.',
        impact:
          'Cambiar de pestaña o abrir Plantillas responde al instante sin congelar el navegador.',
      },
      {
        category: 'improved',
        module: 'Currículum Clásico y Cuestionario',
        title: 'CV Clásico Banda Azul fiel/modular y cuestionario interactivo',
        mechanism:
          'Constructor unificado buildClassicBandCvElements con geometría doble franja exacta, fuentes Times New Roman / geométrica, ocultación total de foto cuando no se sube imagen, encabezado centrado y sin secciones extra no solicitadas.',
        impact:
          'Resultado profesional limpio y fiel tanto con foto como sin foto, editando solo los datos que necesitas.',
      },
      {
        category: 'added',
        module: 'Física UI y Animaciones',
        title: 'Cierres suaves, rebote boing y balanceo con el mouse',
        mechanism:
          'Keyframes laycoBoingDrop y laycoModalPanelOut, listener global rAF para [data-layco-tilt] y zona de prueba interactiva en Configuración con interruptores independientes.',
        impact:
          'Interacciones más vivas, orgánicas y sin cortes bruscos, totalmente desactivables cuando prefieras.',
      },
      {
        category: 'improved',
        module: 'Actualizaciones e Instalador',
        title: 'Actualizador Windows completo e instalador NSIS diferencial',
        mechanism:
          'electron-builder.yml activa differentialPackage y runAfterFinish conservando AppData/IndexedDB; electron/main.cjs y preload.cjs añaden IPC para descargar, instalar/reiniciar y guardar preferencias.',
        impact:
          'Actualizaciones más rápidas y seguras que reemplazan correctamente la versión anterior sin borrar documentos.',
      },
    ],
    architectureNotes: [
      'Preservación íntegra de proyectos y activos en IndexedDB (DB_VERSION = 4) y en actualizaciones de escritorio.',
      'Autenticación Google y contadores de votos en Firestore sin cambios de esquema.',
    ],
  },
  {
    version: '7.5.5',
    codename: 'Daylight & Obsidian, Smooth Canvas & Guided Templates',
    date: '23 dic 2026',
    status: 'Estable',
    summary:
      'Pulido visual, de rendimiento y de flujo de trabajo: temas Obsidian y Diurno (Daylight) renovados con degradados coherentes y estados neutros mejorados, Configuración reorganizada en 7 pestañas (retirando Ayuda de la barra lateral), eliminación del parpadeo al mover objetos o editar texto, vistas previas de plantillas a escala exacta, nueva plantilla CV Clásico con banda y cuestionario guiado, asistente de Foto de Identidad (frente y reverso) con recorte idéntico, márgenes ocultos totalmente limpios e importación PDF/DOCX más fiel.',
    highlights: [
      'Temas Obsidian y Diurno (Daylight, antes Modo claro) con degradados en barra, paneles, tarjetas y estados neutros más legibles.',
      'Configuración completamente reorganizada en 7 pestañas (Apariencia, Editor, Impresión, Cursores, Almacenamiento, Atajos y Ayuda, y Actualizaciones), quitando Ayuda de la barra lateral.',
      'Lienzo sin parpadeos: reconciliación incremental por elemento y miniaturas con debounce; al ocultar márgenes también desaparece el borde del área editable.',
      'Miniaturas de plantillas corregidas a escala real (96 DPI) para evitar texto gigante y 7 nuevas plantillas listas para usar.',
      'Nueva plantilla de Currículum clásico con banda azul y cuestionario guiado de 4 pasos para rellenar datos sin romper el diseño (datos de ejemplo genéricos).',
      'Asistente de Foto de Identidad (Frente y Reverso) con recorte, zoom, rotación, brillo/contraste y tamaño físico idéntico para ambos lados en hoja imprimible.',
      'Importación PDF y DOCX mejorada con color base negro, mejor alineación/columnas, vista previa proporcional por hoja y conteo de texto/imágenes.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Interfaz y Temas',
        title: 'Obsidian y Diurno (Daylight) con degradados y estados neutros renovados',
        mechanism:
          'Tokens CSS --layco-shell-grad, --layco-panel-grad, --layco-header-grad, --layco-card-grad y --layco-neutral-* aplicados en barra lateral, paneles, tarjetas y controles.',
        impact:
          'Mayor contraste visual, jerarquía más clara y transición coherente entre ambos modos.',
      },
      {
        category: 'improved',
        module: 'Configuración y Navegación',
        title: 'Configuración reorganizada en 7 pestañas y Ayuda integrada dentro',
        mechanism:
          'SettingsView reestructurado con tarjetas visuales de tema, un solo probador de cursores, atajos categorizados y respaldo local; se retira el botón Ayuda de la barra lateral.',
        impact:
          'Barra lateral más limpia y acceso ordenado a todas las preferencias y atajos.',
      },
      {
        category: 'fixed',
        module: 'Lienzo y Rendimiento',
        title: 'Sin parpadeos al mover/editar y área editable limpia al ocultar márgenes',
        mechanism:
          'EditorCanvas reconcilia objetos por dataElementId, pospone miniaturas (debounce 450 ms) y evita mostrar el anillo de edición cuando showMarginGuides está desactivado.',
        impact:
          'Edición fluida sin destellos y vista limpia al desactivar las guías de margen.',
      },
      {
        category: 'fixed',
        module: 'Plantillas y Vistas Previas',
        title: 'Miniaturas proporcionales a 96 DPI y 7 nuevas plantillas',
        mechanism:
          'PageSheetRenderer renderiza en un contenedor virtual a resolución real escalado por CSS transform; se añaden CV Clásico con banda, Foto de Identidad, Carta de Renuncia, Acta, Recibo, Diploma e Invitación.',
        impact:
          'Las plantillas se ven nítidas, legibles y fieles a su resultado impreso.',
      },
      {
        category: 'added',
        module: 'Currículum e Identidad',
        title: 'Cuestionario guiado para CV y asistente Foto de Identidad (frente y reverso)',
        mechanism:
          'Nuevos modales CvQuestionnaireModal (4 pasos con vista previa en vivo y datos genéricos) e IdPhotoPrintModal (recorte bloqueado a CR80, rotación, brillo/contraste y exportación a 300 DPI).',
        impact:
          'Rellena currículums y prepara ambos lados de una identificación del mismo tamaño exacto en segundos.',
      },
      {
        category: 'improved',
        module: 'Importación PDF/DOCX',
        title: 'Mayor fidelidad de texto, miniaturas proporcionales y lectura resiliente',
        mechanism:
          'documentImporter usa negro #000000 por defecto, infiere alineación, separa columnas con mayor precisión y envuelve cada página en try/catch; ImportPageSelectorModal ajusta aspectRatio por hoja.',
        impact:
          'Los documentos importados mantienen mejor forma y las hojas apaisadas o credenciales se previsualizan sin deformación.',
      },
    ],
    architectureNotes: [
      'Preservación íntegra de proyectos y activos en IndexedDB (DB_VERSION = 4).',
      'Autenticación Google y contadores de votos en Firestore sin cambios de esquema.',
    ],
  },
  {
    version: '7.5.1',
    codename: 'Remastered Properties, Headers & Smart Helper',
    date: '22 dic 2026',
    status: 'Estable',
    summary:
      'Actualización integral de diseño y control editorial: panel de Propiedades remasterizado con selector de fuentes buscable y vistas previas reales, degradados de texto corregidos en edición e impresión, firmas cursivas con campos separados (Plantilla / Normal), Encabezado y Pie con 8 estilos automáticos y 36 numeradores, Helper IA que escribe directo en la hoja y controla márgenes/fondos/numeración, 13 nuevas formas vectoriales, +24 iconos y 54 emojis, nueva separación entre Crear/Importar/Plantillas y Changelog reorganizado en La App, Sobre Layo y Actualizaciones.',
    highlights: [
      'Propiedades remasterizado con buscador de fuentes y vista previa real (también desde el menú contextual), tinta base negra (#000000) por defecto y degradados en letras corregidos.',
      'Tipografías de firma manuscrita (Great Vibes, Caveat, Dancing Script), vista dividida Plantilla / Normal para bloques compuestos y 7 nuevas plantillas de texto.',
      'Encabezado y Pie en Diseño con 8 estilos automáticos, 36 estilos de numeración, ubicación única por defecto (con opción dual explícita), "No contar esta hoja", número único y páginas pares/impares o primera distinta.',
      'Helper IA actualizado: escribe directamente en el cuerpo de la hoja, aplica degradados, encabezados/pies, numeradores y fondos/márgenes con contorno animado renovado.',
      '13 nuevas formas/marcos/cuadros vectoriales, +24 iconos SVG y 54 emojis/símbolos decorativos.',
      'Creación de proyecto separada claramente entre Hoja en blanco, Importar (PDF/DOCX/Respaldo) y Plantillas con mejor presentación, más el Changelog dividido en La App, Sobre Layo y Actualizaciones.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Propiedades y Tipografía',
        title: 'Selector de fuentes buscable con vista previa y degradados en letras corregidos',
        mechanism:
          'FontFamilyPicker integrado en PropertiesPanel y ContextMenu; RichTextSurface y richTextRenderer preservan degradados mediante data-text-gradient y usan #000000 como color base.',
        impact:
          'Encuentra y cambia tipografías al instante desde Propiedades o clic derecho y aplica degradados limpios al texto.',
      },
      {
        category: 'added',
        module: 'Texto y Firmas',
        title: 'Vista Plantilla / Normal, fuentes cursivas y 7 nuevas plantillas compuestas',
        mechanism:
          'Separación de propiedades entre formulario estructurado y formato libre en bloques de texto, incluyendo firmas con línea vectorial independiente y 7 nuevos bloques listos.',
        impact:
          'Edita datos de firmas, sellos, facturas y avisos sin romper la maquetación.',
      },
      {
        category: 'added',
        module: 'Encabezado y Numeración',
        title: '8 estilos automáticos de encabezado y 36 estilos de numeración',
        mechanism:
          'Controles dedicados en la pestaña Diseño y Propiedades con menús desplegables sin recorte, ubicación única por defecto, opción dual explícita, omitir hoja y número único.',
        impact:
          'Configura encabezados, pies y folios editoriales completos en segundos con paridad en PDF.',
      },
      {
        category: 'improved',
        module: 'Helper IA',
        title: 'Escritura directa en la hoja, control de página/numeración y contorno animado',
        mechanism:
          'server.ts y App.tsx extienden el esquema de Helper con headerFooterPatch y pagePatch, priorizan editTarget: "document", usan el nombre "Lazo" y mejoran la animación de contorno.',
        impact:
          'Helper redacta directo en el documento y puede ajustar encabezados, numeración, márgenes y fondos sin crear cuadros flotantes.',
      },
      {
        category: 'added',
        module: 'Elementos vectoriales',
        title: '13 nuevas formas/marcos/cuadros, +24 iconos y 54 emojis',
        mechanism:
          'Nuevos trazados vectoriales compartidos en vectorLibrary.ts y catálogo completo sin recortar en LeftStudioPanel.',
        impact:
          'Amplía las posibilidades de diseño editorial, marcos y cuadros con imagen interna.',
      },
      {
        category: 'improved',
        module: 'Inicio y Actualizaciones',
        title: 'Flujo Crear/Importar separado y modal en 3 secciones',
        mechanism:
          'NewProjectTemplateModal y ProjectsDashboard separan Hoja en blanco, Importación y Plantillas; ChangelogModal se divide en La App, Sobre Layo y Actualizaciones.',
        impact:
          'Navegación más limpia para empezar proyectos, importar archivos y consultar información de la app, su creador y novedades.',
      },
    ],
    architectureNotes: [
      'Preservación íntegra de proyectos y activos en IndexedDB (DB_VERSION = 4).',
      'Autenticación Google y contadores de votos en Firestore sin cambios de esquema.',
    ],
  },
  {
    version: '7.0.0',
    codename: 'Precision Studio, Live Templates & Fast Direct Print',
    date: '22 dic 2026',
    status: 'Estable',
    summary:
      'Lanzamiento mayor 7.0.0 centrado en control directo en lienzo y precisión física 1:1: cubeta siempre visible por encima con conmutación directa sin salir de Dibujar y pintura directa sobre formas, deduplicación automática de Assets por huella SHA-256, conversión de proyectos en plantillas reutilizables, nuevo estudio realista de plantillas y CVs personalizables en vivo e impresión rápida directa.',
    highlights: [
      'Cubeta siempre visible por encima (barra flotante en lienzo y cabecera fija en Dibujar), clic repetido vuelve a Seleccionar y pintura directa sobre formas, líneas, marcos y superficies.',
      'Deduplicación inteligente de Assets por SHA-256: subir la misma imagen nunca duplica elementos en tu biblioteca local.',
      'Convierte cualquier proyecto en plantilla reutilizable ("A plantilla") con acceso directo desde "Mis plantillas".',
      'Nuevo selector de plantillas realista con miniaturas vectoriales reales en hoja, inspector en vivo, CVs renovados sin colisiones y personalización directa de acento, títulos y formato.',
      'Alineación exacta 1:1 entre editor, vista previa PDF e impresión rápida directa sin saltos de margen ni escalas erróneas.',
    ],
    changes: [
      {
        category: 'improved',
        module: 'Dibujo y Cubeta',
        title: 'Cubeta fija en lo más alto, toggle rápido y relleno directo de formas',
        mechanism:
          'Barra flotante z-[60] sobre el lienzo + barra fija en Dibujar; repetir clic en Cubeta vuelve a Seleccionar sin cerrar Dibujar y hitTestElementsInMm pinta formas, líneas, marcos y fondo de hoja.',
        impact:
          'Pintar formas, rellenar fondos y alternar entre Cubeta y Seleccionar es inmediato y sin interrupciones.',
      },
      {
        category: 'fixed',
        module: 'Assets',
        title: 'Deduplicación automática por contenido SHA-256',
        mechanism:
          'registerImageAsset compara contentHash en IndexedDB y LeftStudioPanel consolida las vistas por huella única.',
        impact:
          'Tu librería de Assets se mantiene limpia aunque subas o pegues la misma foto varias veces.',
      },
      {
        category: 'added',
        module: 'Plantillas',
        title: 'Convertir proyectos en plantillas y Studio realista en vivo',
        mechanism:
          'SavedTemplate almacena proyectos clonados en IndexedDB y NewProjectTemplateModal renderiza hojas reales con PageSheetRenderer e inspector personalizable en vivo.',
        impact:
          'Reutiliza cualquier diseño propio como plantilla y personaliza CVs profesionales antes de crear el proyecto.',
      },
      {
        category: 'improved',
        module: 'Impresión 1:1',
        title: 'Precisión exacta de impresión y botón de Impresión rápida directa',
        mechanism:
          'Sincronización tipográfica base 11pt y márgenes compartidos entre EditorCanvas, PageSheetRenderer, richTextRenderer y pdfEngine junto con triggerFastDirectDomPrint.',
        impact:
          'Imprime más rápido en 1 clic manteniendo coincidencia milimétrica 1:1 entre pantalla y papel.',
      },
    ],
    architectureNotes: [
      'Preservación íntegra de proyectos y activos en IndexedDB (DB_VERSION = 4).',
      'Despacho de impresión directa optimizado tanto en navegador como en escritorio Electron.',
    ],
  },
  {
    version: '6.5.0',
    codename: 'Fidelity Print, Creative Wizards & Live Studio',
    date: '16 dic 2026',
    status: 'Estable',
    summary:
      'Rediseño mayor de fidelidad 1:1 en impresión directa y PDF, selección y menú contextual directo sobre imágenes y encabezados, pegado libre sin bloqueos de texto, selector de colores en vivo sin confirmación extra, asistentes guiados de Etiquetas, Cuadrículas y Credenciales CR80, CVs con retratos y feed Changelog estilo comunidad.',
    highlights: [
      'Impresión directa 1:1 exacta en navegador y Electron sin doble rotación ni distorsión de imágenes.',
      'Pegado de imágenes siempre libre y movible por encima; clic derecho abre el menú contextual directo sobre imágenes, formas, encabezados y pies.',
      'Selector de colores instantáneo en vivo (sin botón de confirmación) con matriz multi-tonos.',
      'Encabezados y pies de página configurables con numeración secuencial, exclusión de conteo y personalización única por hoja.',
      'Plantillas de CV con retrato o sin foto, mini-editor sincronizado de Etiquetas, asistente de carga en Cuadrículas y creador CR80.',
      'Reconstrucción de Imagen a Editable IA en hoja nueva independiente + modal de revisión Helper IA.',
    ],
    changes: [
      {
        category: 'fixed',
        module: 'Impresión y PDF',
        title: 'Fidelidad 1:1 en impresión directa web y Electron',
        mechanism:
          'Normalización EXIF mediante createImageBitmap en pdfEngine.ts, formato "Original" por defecto en PrintCenterView y eliminación de doble rotación en electron/main.cjs.',
        impact:
          'Las imágenes grandes y páginas horizontales se imprimen exactamente a escala 1:1 sin recortes ni rotaciones erróneas.',
      },
      {
        category: 'fixed',
        module: 'Lienzo y Texto',
        title: 'Doble clic directo en cuadros de texto y menú contextual sobre imágenes',
        mechanism:
          'Hit-testing geométrico directo en clic derecho (findHitElementAtPoint) y supresión de micro-movimientos (<1.2 mm) al seleccionar o editar texto.',
        impact:
          'Abrir el menú contextual sobre cualquier imagen o entrar a editar texto ya no desplaza objetos ni requiere pasos previos.',
      },
      {
        category: 'added',
        module: 'Color y Propiedades',
        title: 'Selector de colores en vivo con matriz de tonos',
        mechanism:
          'ColorWheelPicker aplica cada cambio al instante y reemplaza los <input type="color"> nativos por popovers en vivo (ColorField) en Propiedades.',
        impact:
          'Cambiar colores de texto, resaltados, fondos o contornos es inmediato y cuenta con paleta graduada de tonos.',
      },
      {
        category: 'added',
        module: 'Plantillas y Asistentes',
        title: 'Mini-editor de Etiquetas, asistente de Cuadrículas y Creador CR80',
        mechanism:
          'LabelEditorModal sincroniza toda la hoja y puede reabrirse con "Editor de contenido"; GridUploadWizardModal carga celdas en orden con redimensionamiento sincronizado (Shift libera una celda); IdCardCreatorModal encuadra frente y reverso.',
        impact:
          'Flujos especializados rápidos para etiquetas, álbumes en cuadrícula, credenciales físicas y CVs con foto.',
      },
      {
        category: 'improved',
        module: 'Helper IA',
        title: 'Modal de revisión independiente y capas de Visión en hoja separada',
        mechanism:
          'HelperReviewModal permite comparar antes/después, acelerar, refinar o descartar; /api/helper/image-to-editable escala imágenes cliente/servidor y crea una página nueva limpia.',
        impact:
          'Evita superponer capas sobre tu página activa y ofrece control visual completo sobre cada edición de la IA.',
      },
    ],
    architectureNotes: [
      'Sincronización completa de bandas Header/Footer entre EditorCanvas, PageSheetRenderer y pdfEngine.',
      'Normalización EXIF y caché local transparente para activos estáticos y generados en IndexedDB.',
    ],
  },
  {
    version: '5.5.0',
    codename: 'Helper Studio & Layered Vision',
    date: '15 dic 2026',
    status: 'Estable',
    summary:
      'Integración completa del asistente inteligente Helper en la cinta principal, edición animada con contorno pulsante al color de acento, análisis tipográfico documental, transcripción de audio multimedios, conversión de imagen a documento por capas editables, Wiki de Changelog y plantillas profesionales listas para usar.',
    highlights: [
      'Helper IA reemplaza el panel de Propiedades al abrirse y ofrece accesos directos desde el estudio izquierdo.',
      'Pluma con dobles manejadores Bézier en cualquier punto seleccionado, Conectores rectos (Selección, Relleno, Vacío) y Brocha de Selección libre.',
      'Gotero con visor cuadrado redondeado en vivo y Cubeta scanline optimizada para PNG transparentes y polígonos.',
      'Sección Assets unificada (Fotos globales persistentes + Formas editadas) y cajón de Texto con bloques prearmados y formas con texto.',
      '6 plantillas profesionales prellenadas, analizador tipográfico, transcripción de audio e Imagen a capas editables.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Helper IA',
        title: 'Pestaña Helper y chat contextual con detección de selección',
        mechanism:
          'Lee en tiempo real el texto seleccionado o el cuadro/elemento activo y envía su estructura al backend Express (/api/helper/chat) conectado con Gemini.',
        impact:
          'Permite transformar tono (divertido, profesional, simple, corporativo), aplicar sombras, bordes y estilos sin copiar ni pegar manualmente.',
      },
      {
        category: 'added',
        module: 'Lienzo',
        title: 'Contorno pulsante al color de acento y escritura progresiva',
        mechanism:
          'Dibuja un marco animado con el color configurado en Ajustes alrededor del área modificada mientras revela el HTML progresivamente sin romper etiquetas.',
        impact:
          'Visibilidad clara de qué parte cambia y control inmediato mediante los botones flotantes Acelerar, Finalizar tarea o Pedir cambios.',
      },
      {
        category: 'added',
        module: 'Audio IA',
        title: 'Transcripción de archivos de audio multimedios',
        mechanism:
          'Endpoint /api/helper/transcribe con soporte para MP3, WAV, OGG, M4A, AAC, FLAC y WEBM mediante gemini-3.5-transcribe.',
        impact:
          'Convierte notas de voz o grabaciones en texto estructurado listo para insertar con animación en cualquier página.',
      },
      {
        category: 'added',
        module: 'Visión IA',
        title: 'Imagen a documento editable por capas',
        mechanism:
          'Descompone imágenes subidas en figuras geométricas y cuadros de texto independientes ordenados de fondo a frente.',
        impact:
          'Convierte capturas o diseños estáticos en documentos editables en Print App donde cada capa se mueve y edita por separado.',
      },
      {
        category: 'added',
        module: 'Tipografía',
        title: 'Analizador específico de fuentes del documento',
        mechanism:
          'Recorre únicamente párrafos y cuadros de texto (omitiendo imágenes) para auditar familias, tamaños en pt y colores.',
        impact:
          'Detecta inconsistencias tipográficas antes de imprimir y sugiere combinaciones equilibradas.',
      },
      {
        category: 'added',
        module: 'Plantillas',
        title: 'Plantillas profesionales completas por defecto',
        mechanism:
          'Catálogo enriquecido con Currículum Vitae, Carta Formal, Carta de Recomendación, Cotización, Flyer Promocional y Portada de Informe.',
        impact:
          'Reduce el tiempo de inicio al ofrecer estructuras completas y editables desde el primer clic.',
      },
      {
        category: 'added',
        module: 'Dibujo y Vectores',
        title: 'Pluma con doble control Bézier, Conectores y Brocha de selección',
        mechanism:
          'VectorPenOverlay calcula manejadores in/out para cualquier nodo seleccionado; EditorCanvas añade trazado recto de Conectores (Selección, Relleno, Vacío) y Brocha orgánica de selección con recorte directo de imágenes.',
        impact:
          'Edición vectorial profesional, selección de múltiples objetos no textuales y recorte poligonal preciso a PNG transparente.',
      },
      {
        category: 'improved',
        module: 'Color y Relleno',
        title: 'Gotero con muestra cuadrada redondeada y Cubeta scanline para PNG sin fondo',
        mechanism:
          'La lupa del Gotero incorpora un cuadro redondeado de alto contraste con el HEX vivo; floodFillImageAsset usa escaneo por líneas Int32Array compatible con canales alfa transparentes.',
        impact:
          'Relleno fluido y preciso en formas, iconos, dibujos, selecciones poligonales e imágenes PNG transparentes.',
      },
      {
        category: 'improved',
        module: 'Assets y Capas',
        title: 'Biblioteca Assets persistente, miniaturas reales en Capas y cajón de Texto',
        mechanism:
          'Se elimina Recursos, Imágenes pasa a Assets (Fotos globales en IndexedDB aunque se borren de la hoja + Formas editadas guardadas) y Texto despliega plantillas de firma, dirección y formas con texto.',
        impact:
          'Flujo de trabajo más limpio, visual y reutilizable entre documentos.',
      },
      {
        category: 'improved',
        module: 'Documentación',
        title: 'Changelog estilo Wiki con análisis y comparativa por módulos',
        mechanism:
          'Navegación lateral por versiones, buscador, filtros por categoría, métricas reales y matriz histórica integrada al asistente Helper.',
        impact:
          'Consulta rápida y transparente de la evolución técnica de Print App.',
      },
    ],
    architectureNotes: [
      'Backend Express en server.ts con middleware Vite en desarrollo y proxy seguro para GEMINI_API_KEY.',
      'Animación HTML segura mediante segmentación por caracteres visibles (htmlTypewriter.ts).',
      'Persistencia local intacta en IndexedDB para proyectos, activos e historial de versiones.',
    ],
  },
  {
    version: '4.5.2',
    codename: 'Encabezados Únicos & Anclaje',
    date: '15 dic 2026',
    status: 'Estable',
    summary:
      'Introducción de encabezados y pies por página con personalización individual mediante menú contextual, pegado directo de imágenes flotantes, anclaje al texto, tipografía base Arial 20 pt negro y confirmación explícita de color.',
    highlights: [
      'Menú contextual «Personalizar encabezado único» y «Personalizar pie único» por página.',
      'Pegado/arrastre directo de imágenes como objetos libres movibles y rotables.',
      'Opción «Anclar al texto» en imágenes.',
      'Estilo predeterminado Arial 20 pt negro (#000000).',
    ],
    changes: [
      {
        category: 'added',
        module: 'Páginas',
        title: 'Encabezados y pies personalizables por hoja',
        mechanism:
          'Propiedades uniqueHeader, customHeader, uniqueFooter y customFooter en PageDocument con renderizado dedicado.',
        impact:
          'Permite portadas o páginas especiales con encabezados distintos al resto del documento.',
      },
      {
        category: 'added',
        module: 'Imágenes',
        title: 'Acción «Anclar al texto» y pegado libre inmediato',
        mechanism:
          'Las imágenes pegadas se crean como PageImageElement flotantes; el menú contextual permite cambiar el ajuste en línea.',
        impact:
          'Flujo ágil sin pasos manuales extra para mover, escalar o rotar imágenes.',
      },
      {
        category: 'improved',
        module: 'Tipografía',
        title: 'Valor predeterminado Arial 20 pt negro (#000000)',
        mechanism:
          'Actualización de DEFAULT_ACTIVE_FORMAT, createDefaultDocumentHtml y createDefaultTextBoxHtml.',
        impact:
          'Texto de alto contraste listo para lectura e impresión desde la primera pulsación.',
      },
      {
        category: 'added',
        module: 'Color',
        title: 'Botón «Confirmar color» en ColorWheelPicker',
        mechanism:
          'Confirmación explícita al finalizar selección en rueda cromática y paletas.',
        impact:
          'Evita cambios accidentales y registra colores recientes de forma deliberada.',
      },
    ],
    architectureNotes: [
      'Compatible con documentos existentes almacenados en IndexedDB.',
    ],
  },
  {
    version: '4.5.0 — 4.5.1',
    codename: 'Vector Smooth & Escritorio',
    date: '14 dic 2026',
    status: 'Histórica',
    summary:
      'Suavizado de nodos Bézier en pluma vectorial, redondeo de esquinas estilo Word, selección múltiple por hoja o proyecto completo y preparación del empaquetado Windows con Electron y NSIS.',
    highlights: [
      'Suavizado automático de nodos en trazos vectoriales.',
      'Redondeo de esquinas en formas desde el selector visual.',
      'Empaquetado Windows NSIS y comprobación de versiones en Ajustes.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Pluma',
        title: 'Suavizar nodos vectoriales',
        mechanism:
          'Cálculo de tangentes simétricas en VectorPenOverlay para curvas Bézier suaves.',
        impact:
          'Trazos orgánicos y limpios con un solo clic.',
      },
      {
        category: 'improved',
        module: 'Menú contextual',
        title: 'Cobertura completa sobre objetos, texto y páginas',
        mechanism:
          'Detección unificada de clic derecho sobre Fabric, texto enriquecido y márgenes.',
        impact:
          'Acceso inmediato a cortar, copiar, alinear, agrupar y seleccionar todo por hoja o proyecto.',
      },
    ],
    architectureNotes: [
      'Definición de electron/main.cjs, electron/preload.cjs y electron-builder.yml.',
    ],
  },
  {
    version: '4.0.0',
    codename: 'Direct Document Engine',
    date: '2026',
    status: 'Histórica',
    summary:
      'Reestructuración mayor del editor para permitir escritura directa en página al estilo procesador de textos coexistiendo con cuadros libres, importación DOCX/PDF fiel con recortes y sistema avanzado de cursores.',
    highlights: [
      'Escritura directa sobre la página sin insertar cuadros obligatorios.',
      'Importación DOCX y PDF preservando márgenes, tablas y recortes.',
      'Sistema de cursores personalizables con slider de tamaño y pruebas.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Editor',
        title: 'Sistema dual: documento directo + cuadros libres',
        mechanism:
          'RichTextSurface superpuesto con flujo de texto y obstáculos de ajuste alrededor de imágenes.',
        impact:
          'Combina redacción larga con libertad gráfica en la misma hoja.',
      },
      {
        category: 'improved',
        module: 'Importación',
        title: 'Conservación de diseño en DOCX y PDF',
        mechanism:
          'Extracción de rectángulos de recorte OOXML, márgenes de página y bloques de texto.',
        impact:
          'Fidelidad visual al abrir documentos externos para editar e imprimir.',
      },
      {
        category: 'fixed',
        module: 'Impresión',
        title: 'Sincronización exacta entre márgenes del editor y PDF/Impresión',
        mechanism:
          'Uso compartido de PageSheetRenderer y coordenadas en milímetros reales.',
        impact:
          'Lo que se ve en la hoja coincide con la salida impresa.',
      },
    ],
    architectureNotes: [
      'Renderizado WYSIWYG en milímetros mediante SCENE_PX_PER_MM.',
    ],
  },
  {
    version: '3.0.0',
    codename: 'Print Studio Foundation',
    date: 'Base',
    status: 'Histórica',
    summary:
      'Versión fundacional de Print App con Centro de Impresión local, cola de trabajos con confirmación manual por página, plantillas en cuadrícula y almacenamiento privado en IndexedDB.',
    highlights: [
      'Centro de Impresión con copias, orientación, calidad y márgenes.',
      'Cola local de impresión con reanudación segura.',
      'Plantillas inteligentes 2, 4, 6, 9 y 12 por hoja.',
    ],
    changes: [
      {
        category: 'added',
        module: 'Impresión',
        title: 'Cola de trabajos y confirmación página por página',
        mechanism:
          'Persistencia del estado de cada página enviada a la impresora en IndexedDB.',
        impact:
          'Permite retomar impresiones interrumpidas sin perder el conteo.',
      },
    ],
    architectureNotes: [
      'Base de datos local IndexedDB mediante idb con exportación completa en JSON.',
    ],
  },
];

export const WIKI_MODULE_MATRIX: WikiModuleMatrixRow[] = [
  {
    module: 'Edición y texto',
    v34: 'Cuadros básicos',
    v45: 'Hoja directa + encabezados únicos',
    v56: 'Helper IA + fuentes',
    v67: 'Edición sin saltos + color en vivo',
    v78: 'Tema global y notas personales',
  },
  {
    module: 'Currículums y plantillas',
    v34: 'Cuadrículas numéricas',
    v45: 'Invitación y diploma',
    v56: 'Plantillas completas',
    v67: 'CR80 + etiquetas + retratos',
    v78: 'Carta fijo, Masculino/Femenino y Repositorio',
  },
  {
    module: 'Impresión y precios',
    v34: 'Cola local página a página',
    v45: 'Márgenes sincronizados',
    v56: 'Ajuste de fuentes',
    v67: 'Fidelidad 1:1 sin rotación doble',
    v78: 'Presets rápidos + calculadora flotante',
  },
  {
    module: 'Personalización',
    v34: 'Tema fijo básico',
    v45: 'Cursores ajustables',
    v56: 'Contorno al color de acento',
    v67: 'Obsidian y rueda cromática',
    v78: 'Degradados y botones independientes',
  },
  {
    module: 'Wiki y actualizaciones',
    v34: 'Archivo técnico',
    v45: 'Modal simple',
    v56: 'Primera wiki técnica',
    v67: 'Feed con votos en vivo',
    v78: 'Agrupada por eras + pruebas en vivo',
  },
];

export const PRINT_APP_LINKS = {
  repo: 'https://github.com/Layo12gamer/PrintApp',
  releases: 'https://github.com/Layo12gamer/PrintApp/releases',
} as const;

export const CREATOR_PROFILE = {
  name: 'layo',
  brand: 'layCO',
  handle: '@layo_dev',
  redditHandle: 'u/layo_dev',
  age: 17,
  role: 'Estudiante · Artista e ilustrador digital · Desarrollador independiente y fundador principal',
  bio: 'Construyo Print App (layCO) para reunir edición de documentos, acomodo milimétrico, plantillas reales e impresión fiel en un solo lugar, tanto en web como en escritorio.',
  quoteMain:
    'Print App surge de una necesidad práctica: tener las herramientas necesarias sin tener que buscarlas en cinco aplicaciones diferentes.',
  quoteLearning:
    'El aprendizaje y la creación pueden desarrollarse simultáneamente.',
  quoteIdeas:
    'Las ideas se convierten en herramientas cuando decides construirlas.',
} as const;

export interface PhilosophyPillar {
  title: string;
  description: string;
}

export const PHILOSOPHY_PILLARS: PhilosophyPillar[] = [
  {
    title: 'Control',
    description:
      'Cada margen, capa, recorte y unidad en milímetros permanece bajo tu decisión directa, sin resultados inesperados.',
  },
  {
    title: 'Automatización',
    description:
      'Asistentes como cuadrículas sincronizadas, etiquetas replicables y plantillas compuestas ahorran trabajo repetitivo.',
  },
  {
    title: 'Precisión',
    description:
      'Coordenadas físicas reales, exportación PDF fiel e impresión 1:1 respetando orientación y dimensiones exactas.',
  },
  {
    title: 'Libertad creativa',
    description:
      'Combina escritura de documento, cuadros libres, dibujo vectorial, color en vivo e imágenes sin encajonarte.',
  },
];

export const UX_PILLARS: PhilosophyPillar[] = [
  {
    title: 'Simplicidad visual',
    description:
      'Superficies limpias y contraste oscuro obsidian profesional para que el protagonismo siempre sea tu hoja blanca.',
  },
  {
    title: 'Profundidad funcional',
    description:
      'Herramientas potentes cuando las necesitas: pluma Bézier, lazo, recorte directo en hoja y propiedades detalladas.',
  },
  {
    title: 'Fluidez',
    description:
      'Interacciones inmediatas, sin temblores al arrastrar, selector de color en vivo y animaciones suaves configurables.',
  },
];

export interface LayoSocialPost {
  id: string;
  tag: 'Historia' | 'Diseño' | 'Novedad' | 'Escritorio' | 'Comunidad';
  date: string;
  title: string;
  body: string;
  quote?: string;
  hasServiceArt?: boolean;
  hasLogo?: boolean;
  hasGitHubCta?: boolean;
  demoType?: 'print' | 'colors' | 'grid' | 'studio';
  seedUpVotes: number;
}

export const LAYO_SOCIAL_POSTS: LayoSocialPost[] = [
  {
    id: 'post-origin-v65',
    tag: 'Historia',
    date: 'v6.5.0 → v7.0.0',
    title: 'Por qué nació Print App (layCO)',
    body: 'Como estudiante, ilustrador digital y desarrollador independiente, me cansé de saltar entre cinco programas distintos para acomodar fotos, armar una credencial, redactar una carta e imprimirla bien. Así nació Print App: todo el flujo de creación e impresión en una sola mesa de trabajo.',
    quote: CREATOR_PROFILE.quoteMain,
    hasServiceArt: true,
    seedUpVotes: 184,
  },
  {
    id: 'post-obsidian-ui',
    tag: 'Diseño',
    date: '16 dic 2026',
    title: 'Base negra obsidian, degradados y plantillas de firma reales',
    body: 'Renovamos la interfaz oscura a tonos obsidian profundos (#050507 / #0B0B0F) para descansar la vista y destacar la hoja blanca. El color de acento ahora tiñe toda la experiencia (no solo botones), el selector de color incluye degradados listos y gotero, y las firmas usan una línea vectorial aparte con campos editables.',
    demoType: 'colors',
    seedUpVotes: 146,
  },
  {
    id: 'post-direct-canvas',
    tag: 'Novedad',
    date: '16 dic 2026',
    title: 'Lienzo sin temblores, recorte directo en la hoja y Lazo',
    body: 'Movimos el editor de texto activo dentro de cada hoja para que nunca salte al seleccionarlo, redibujamos formas vectoriales al escalar sin estiramiento, eliminamos el temblor del HUD al arrastrar y llevamos el recorte de imágenes directo a la página sin ventanas extra. Además, el menú contextual funciona en toda la hoja y la brocha de selección ahora se llama Lazo.',
    demoType: 'print',
    seedUpVotes: 162,
  },
  {
    id: 'post-cards-templates',
    tag: 'Novedad',
    date: '16 dic 2026',
    title: 'Nuevo editor de tarjetas CR80 y acceso rápido a hoja en blanco',
    body: 'El selector de plantillas ahora se abre desde «+ Nuevo» con un botón rápido de Hoja en blanco (A4). Y el editor de tarjetas permite elegir entre «Campos y fondo» o «Imagen sólida», añadir formas vectoriales y editar desde el menú contextual solo una tarjeta o todas las vinculadas.',
    demoType: 'grid',
    seedUpVotes: 129,
  },
  {
    id: 'post-desktop-github',
    tag: 'Escritorio',
    date: 'Repositorio oficial',
    title: 'Código abierto y seguimiento de la versión de escritorio en GitHub',
    body: 'Print App se mantiene en desarrollo continuo entre su versión web y su evolución de escritorio para Windows. Puedes seguir el código fuente, reportar ideas o consultar las publicaciones oficiales directamente en GitHub Releases.',
    hasLogo: true,
    hasGitHubCta: true,
    seedUpVotes: 205,
  },
  {
    id: 'post-learning-building',
    tag: 'Comunidad',
    date: 'Filosofía layCO',
    title: 'Aprender mientras se construye',
    body: 'A los 17 años cada versión de Print App es también un taller real de ingeniería y diseño. Gracias a quienes prueban cada cambio y dejan su voto para saber qué herramientas seguir puliendo.',
    quote: CREATOR_PROFILE.quoteLearning,
    demoType: 'studio',
    seedUpVotes: 171,
  },
];

export const CHANGELOG_KNOWLEDGE_SUMMARY: string = WIKI_RELEASES.map((rel) => {
  const highlights = rel.highlights.map((h) => `  • ${h}`).join('\n');
  const changes = rel.changes
    .map((c) => `  - [${c.module}] ${c.title}: ${c.impact}`)
    .join('\n');
  return `Versión ${rel.version} (${rel.codename} - ${rel.date}):\n${rel.summary}\nDestacados:\n${highlights}\nCambios:\n${changes}`;
}).join('\n\n');


