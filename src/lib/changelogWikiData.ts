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
    version: '7.5.1',
    codename: 'Remastered Properties, Headers & Smart Helper',
    date: '22 dic 2026',
    status: 'Actual',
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


