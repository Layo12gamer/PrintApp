import type { PageElement } from '../types/print';

export type HelperChatMode =
  | 'general'
  | 'edit'
  | 'summary'
  | 'companion'
  | 'fonts'
  | 'audio'
  | 'vision';

export interface HelperWebSource {
  url: string;
  title?: string;
}

export interface HelperChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  planSummary?: string;
  chatMode?: HelperChatMode;
  proactive?: boolean;
  actionTag?: string;
  webSources?: HelperWebSource[];
  pageNumberRef?: number;
}

export interface HelperSelectionContext {
  mode: 'text-selection' | 'textbox' | 'document' | 'shape' | 'none';
  elementId?: string;
  elementName?: string;
  selectedText?: string;
  selectedHtml?: string;
  fullTargetHtml?: string;
}

export interface HelperStylePatch {
  backgroundColor?: string;
  borderColor?: string;
  borderWidthMm?: number;
  cornerRadiusMm?: number;
}

export interface HelperHeaderFooterPatch {
  enabled?: boolean;
  headerPresetId?: string;
  headerText?: string;
  footerText?: string;
  headerColor?: string;
  footerColor?: string;
  headerFontFamily?: string;
  showPageNumbers?: boolean;
  pageNumberFormat?: string;
  pageNumberPosition?: string;
  allowDualPageNumber?: boolean;
  secondaryPageNumberPosition?: string;
  differentFirstPage?: boolean;
  differentOddEven?: boolean;
}

export interface HelperPagePatch {
  backgroundFillCss?: string;
  backgroundColor?: string;
  skipPageNumbering?: boolean;
  customPageNumberOverride?: string;
  uniqueHeader?: boolean;
  customHeader?: string;
  uniqueFooter?: boolean;
  customFooter?: string;
  marginsMm?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
}

export interface HelperPendingEdit {
  id: string;
  pageId: string;
  targetKind: 'selection' | 'textbox' | 'document' | 'layers';
  selectionContainer?: 'document' | string;
  targetElementId?: string;
  originalDocumentHtml?: string;
  originalSelectedHtml?: string;
  originalTextBoxHtml?: string;
  originalElementSnapshot?: PageElement;
  originalElementsSnapshot?: PageElement[];
  targetHtml?: string;
  targetStylePatch?: HelperStylePatch;
  totalChars: number;
  revealedChars: number;
  addedLayers?: PageElement[];
  revealedLayersCount?: number;
  isAnimating: boolean;
  previousPlan: string;
  userPrompt: string;
  highlightBoundsMm: {
    leftMm: number;
    topMm: number;
    widthMm: number;
    heightMm: number;
  };
}

export interface HelperFontSummaryItem {
  fontFamily: string;
  sizesPt: number[];
  colors: string[];
  occurrences: number;
  sources: string[];
}

export interface HelperFontRecommendation {
  title: string;
  description: string;
  suggestedFontFamily?: string;
  suggestedSizePt?: number;
  suggestedColor?: string;
}

export interface HelperFontAuditResponse {
  summary: string;
  consistencyNote: string;
  recommendations: HelperFontRecommendation[];
}

export interface HelperVisionLayerDto {
  kind: 'shape' | 'text';
  name: string;
  shapeType?: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  fillColor?: string;
  strokeColor?: string;
  strokeWidthMm?: number;
  cornerRadiusMm?: number;
  opacity?: number;
  text?: string;
  fontFamily?: string;
  fontSizePt?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right' | 'justify';
  backgroundColor?: string;
}

export interface HelperSummaryCommentDto {
  quote: string;
  comment: string;
  type: 'suggestion' | 'praise' | 'revision' | 'source' | 'opinion';
  actionLabel?: string;
}

export interface HelperDocumentSummaryResponse {
  summary: string;
  keyPoints: string[];
  tone?: string;
  readingMinutes?: number;
  comments: HelperSummaryCommentDto[];
}

export interface HelperCompanionProactiveResponse {
  shouldSpeak: boolean;
  message: string;
  mood?: 'friendly' | 'curious' | 'helpful' | 'excited';
  actionTag?: string;
  memoryToSave?: string;
  commentToLeave?: {
    quote: string;
    comment: string;
    kind: 'source' | 'suggestion' | 'opinion' | 'praise' | 'revision';
    actionLabel: string;
  } | null;
  autonomousEdit?: {
    enabled: boolean;
    reason: string;
    updatedHtml?: string;
  } | null;
  quickReplies?: string[];
}

export type HelperElementOpType =
  | 'move'
  | 'resize'
  | 'rotate'
  | 'setStyle'
  | 'setWrapMode'
  | 'group'
  | 'ungroup'
  | 'delete'
  | 'duplicate'
  | 'bringFront'
  | 'sendBack'
  | 'centerH'
  | 'centerV'
  | 'addShape'
  | 'addTextBox';

export interface HelperElementOp {
  op: HelperElementOpType;
  /** Target element id (or comma-separated ids) or matching element name */
  targetId?: string;
  targetIds?: string[];
  targetName?: string;
  label?: string;
  centerXMm?: number;
  centerYMm?: number;
  deltaXMm?: number;
  deltaYMm?: number;
  widthMm?: number;
  heightMm?: number;
  angle?: number;
  opacity?: number;
  fillColor?: string;
  strokeColor?: string;
  strokeWidthMm?: number;
  cornerRadiusMm?: number;
  wrapMode?: 'inline' | 'square' | 'tight' | 'top-bottom' | 'behind' | 'in-front';
  shapeType?: string;
  text?: string;
  fontFamily?: string;
  fontSizePt?: number;
  color?: string;
}

export type HelperCommandCategory =
  | 'texto'
  | 'objetos'
  | 'ajustar'
  | 'pagina'
  | 'voz';

export interface HelperSlashCommand {
  command: string;
  category: HelperCommandCategory;
  categoryLabel: string;
  title: string;
  description: string;
  promptTemplate: string;
  targetMode: HelperChatMode;
  action?: 'open-call' | 'open-summary' | 'open-comments' | 'modify-image' | 'web-search';
}

export const HELPER_SLASH_COMMANDS: HelperSlashCommand[] = [
  // Texto
  {
    command: '@/texto mejorar',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Mejorar redacción',
    description: 'Reescribe con mayor claridad y jerarquía visual directo en la hoja',
    promptTemplate: 'Mejora la redacción del documento directo en la hoja manteniendo mi idea principal: ',
    targetMode: 'edit',
  },
  {
    command: '@/texto profesional',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Tono profesional',
    description: 'Adapta el texto a un estilo formal y ejecutivo',
    promptTemplate: 'Reescribe este texto en tono profesional, limpio y bien estructurado: ',
    targetMode: 'edit',
  },
  {
    command: '@/texto simple',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Simplificar',
    description: 'Acorta frases largas para que se lea más rápido',
    promptTemplate: 'Simplifica el texto actual para que sea breve, directo y fácil de entender: ',
    targetMode: 'edit',
  },
  {
    command: '@/texto ortografia',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Corregir ortografía',
    description: 'Arregla acentos, puntuación y concordancia',
    promptTemplate: 'Corrige ortografía, tildes y puntuación del documento sin cambiar mi voz.',
    targetMode: 'edit',
  },
  {
    command: '@/texto resumir',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Resumir documento',
    description: 'Genera resumen ejecutivo con puntos clave y citas',
    promptTemplate: 'Resume todo el documento actual con puntos clave y citas exactas.',
    targetMode: 'summary',
    action: 'open-summary',
  },
  {
    command: '@/texto traducir',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Traducir texto',
    description: 'Traduce al inglés o español manteniendo el formato',
    promptTemplate: 'Traduce el contenido actual al inglés manteniendo los estilos y estructura.',
    targetMode: 'edit',
  },
  {
    command: '@/texto firma',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Insertar cierre y firma',
    description: 'Añade despedida formal y bloque de firma en la hoja',
    promptTemplate: 'Añade un cierre formal con línea de firma y datos debajo al final de la hoja.',
    targetMode: 'edit',
  },
  {
    command: '@/texto degradado',
    category: 'texto',
    categoryLabel: 'Texto',
    title: 'Acento tipográfico',
    description: 'Aplica jerarquía con color de acento o degradado sutil en títulos',
    promptTemplate: 'Destaca únicamente el título principal con color elegante manteniendo el cuerpo en negro puro.',
    targetMode: 'edit',
  },
  // Objetos y grupos
  {
    command: '@/mover',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Mover elementos',
    description: 'Reubica formas, imágenes o cuadros en la página',
    promptTemplate: 'Mueve ',
    targetMode: 'edit',
  },
  {
    command: '@/agrupar',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Agrupar selección',
    description: 'Une varios elementos en un solo grupo manejable',
    promptTemplate: 'Agrupa los elementos relacionados de la página en un solo grupo.',
    targetMode: 'edit',
  },
  {
    command: '@/desagrupar',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Desagrupar',
    description: 'Separa los elementos de un grupo',
    promptTemplate: 'Desagrupa el grupo actual para poder mover cada pieza por separado.',
    targetMode: 'edit',
  },
  {
    command: '@/centrar',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Centrar en hoja',
    description: 'Alinea horizontalmente uno o varios objetos',
    promptTemplate: 'Centra horizontalmente en la hoja el elemento seleccionado o el título.',
    targetMode: 'edit',
  },
  {
    command: '@/ordenar',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Reorganizar composición',
    description: 'Ajusta posiciones, tamaños y espaciado de toda la hoja',
    promptTemplate: 'Reorganiza visualmente los elementos de la hoja para que se vean equilibrados, alineados y profesionales.',
    targetMode: 'edit',
  },
  {
    command: '@/forma',
    category: 'objetos',
    categoryLabel: 'Objetos y grupos',
    title: 'Añadir forma',
    description: 'Inserta rectángulo, línea, borde o insignia en el lienzo',
    promptTemplate: 'Añade una forma limpia (ej. rectángulo redondeado o línea divisoria) para estructurar la hoja: ',
    targetMode: 'edit',
  },
  // Ajustar en texto (estilo Word)
  {
    command: '@/ajustar cuadrado',
    category: 'ajustar',
    categoryLabel: 'Plasmar en texto',
    title: 'Ajuste cuadrado',
    description: 'El texto rodea la imagen o forma en bloque rectangular',
    promptTemplate: 'Cambia el ajuste de texto del elemento seleccionado a "square" para que el texto lo rodee.',
    targetMode: 'edit',
  },
  {
    command: '@/ajustar estrecho',
    category: 'ajustar',
    categoryLabel: 'Plasmar en texto',
    title: 'Ajuste estrecho',
    description: 'El texto se ciñe al contorno de la imagen o forma',
    promptTemplate: 'Cambia el ajuste de texto del elemento seleccionado a "tight".',
    targetMode: 'edit',
  },
  {
    command: '@/ajustar arriba-abajo',
    category: 'ajustar',
    categoryLabel: 'Plasmar en texto',
    title: 'Arriba y abajo',
    description: 'El texto salta encima y debajo del objeto',
    promptTemplate: 'Cambia el ajuste de texto del elemento seleccionado a "top-bottom".',
    targetMode: 'edit',
  },
  {
    command: '@/ajustar detras',
    category: 'ajustar',
    categoryLabel: 'Plasmar en texto',
    title: 'Detrás del texto',
    description: 'Marca de agua o fondo bajo el contenido escrito',
    promptTemplate: 'Coloca el elemento seleccionado detrás del texto ("behind").',
    targetMode: 'edit',
  },
  {
    command: '@/ajustar delante',
    category: 'ajustar',
    categoryLabel: 'Plasmar en texto',
    title: 'Delante del texto',
    description: 'El objeto flota por encima del contenido',
    promptTemplate: 'Coloca el elemento seleccionado delante del texto ("in-front").',
    targetMode: 'edit',
  },
  // Página y márgenes
  {
    command: '@/encabezado',
    category: 'pagina',
    categoryLabel: 'Página y diseño',
    title: 'Configurar encabezado',
    description: 'Activa o cambia el estilo de encabezado dentro del margen',
    promptTemplate: 'Configura un encabezado editorial discreto dentro del margen con el título del documento.',
    targetMode: 'edit',
  },
  {
    command: '@/pie',
    category: 'pagina',
    categoryLabel: 'Página y diseño',
    title: 'Pie y numeración',
    description: 'Activa numeración de página limpia en el pie',
    promptTemplate: 'Activa numeración de página discreta solo en el pie de página (esquina derecha).',
    targetMode: 'edit',
  },
  {
    command: '@/margenes',
    category: 'pagina',
    categoryLabel: 'Página y diseño',
    title: 'Ajustar márgenes',
    description: 'Modifica márgenes en milímetros de la hoja activa',
    promptTemplate: 'Ajusta los márgenes de la hoja a 18 mm en todos los lados.',
    targetMode: 'edit',
  },
  {
    command: '@/fondo',
    category: 'pagina',
    categoryLabel: 'Página y diseño',
    title: 'Color de hoja',
    description: 'Aplica fondo sólido o tono suave de papel',
    promptTemplate: 'Cambia el fondo de esta hoja a un tono marfil muy suave (#FAF8F3).',
    targetMode: 'edit',
  },
  // Compañero, voz y web
  {
    command: '@/llamar',
    category: 'voz',
    categoryLabel: 'Voz y compañero',
    title: 'Modo llamada',
    description: 'Abre la llamada de voz en vivo con IA para editar hablando',
    promptTemplate: '',
    targetMode: 'companion',
    action: 'open-call',
  },
  {
    command: '@/opinar',
    category: 'voz',
    categoryLabel: 'Voz y compañero',
    title: 'Pedir opinión sincera',
    description: 'Analiza la composición y sugiere mejoras concretas',
    promptTemplate: 'Mira mi página actual como un amigo diseñador y dime 2 cosas que cambiarías para que se vea mucho mejor.',
    targetMode: 'companion',
  },
  {
    command: '@/comentar',
    category: 'voz',
    categoryLabel: 'Voz y compañero',
    title: 'Ver comentarios',
    description: 'Abre las burbujas y notas flotantes de la hoja',
    promptTemplate: '',
    targetMode: 'summary',
    action: 'open-comments',
  },
  {
    command: '@/buscar',
    category: 'voz',
    categoryLabel: 'Voz y compañero',
    title: 'Buscar en internet',
    description: 'Consulta datos actualizados en la web antes de responder',
    promptTemplate: 'Busca información actualizada en internet sobre: ',
    targetMode: 'companion',
    action: 'web-search',
  },
];
