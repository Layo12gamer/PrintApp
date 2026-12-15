export type WikiChangeCategory = 'added' | 'improved' | 'fixed';

export interface WikiChangeItem {
  category: WikiChangeCategory;
  module: string;
  title: string;
  mechanism: string;
  impact: string;
}

export interface WikiReleaseEntry {
  version: string;
  codename: string;
  date: string;
  status: 'Actual' | 'Estable' | 'Histórica';
  summary: string;
  highlights: string[];
  changes: WikiChangeItem[];
  architectureNotes: string[];
}

export interface WikiModuleMatrixRow {
  module: string;
  v30: string;
  v40: string;
  v45: string;
  v55: string;
}

export const WIKI_RELEASES: WikiReleaseEntry[] = [
  {
    version: '5.5.0',
    codename: 'Helper Studio & Layered Vision',
    date: '15 dic 2026',
    status: 'Actual',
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
    module: 'Edición de texto',
    v30: 'Cuadros de texto básicos',
    v40: 'Documento directo + cuadros',
    v45: 'Arial 20pt + encabezados únicos',
    v55: 'Helper IA animado + análisis de fuentes',
  },
  {
    module: 'Imágenes y capas',
    v30: 'Inserción en cuadrícula',
    v40: 'Recorte y ajustes de color',
    v45: 'Pegado libre + anclar al texto',
    v55: 'Imagen a capas editables con Visión IA',
  },
  {
    module: 'Audio y dictado',
    v30: 'No disponible',
    v40: 'No disponible',
    v45: 'No disponible',
    v55: 'Transcripción MP3/WAV/OGG/M4A/WEBM',
  },
  {
    module: 'Plantillas',
    v30: 'Cuadrículas numéricas',
    v40: 'Invitaciones, diploma y planner',
    v45: 'Sincronización de tarjetas',
    v55: 'CV, Carta Formal, Recomendación, Cotización',
  },
  {
    module: 'Changelog',
    v30: 'Archivo técnico',
    v40: 'Notas en repositorio',
    v45: 'Modal simple',
    v55: 'Wiki interactiva con análisis y matriz',
  },
];

export const CHANGELOG_KNOWLEDGE_SUMMARY: string = WIKI_RELEASES.map((rel) => {
  const highlights = rel.highlights.map((h) => `  • ${h}`).join('\n');
  const changes = rel.changes
    .map((c) => `  - [${c.module}] ${c.title}: ${c.impact}`)
    .join('\n');
  return `Versión ${rel.version} (${rel.codename} - ${rel.date}):\n${rel.summary}\nDestacados:\n${highlights}\nCambios:\n${changes}`;
}).join('\n\n');

