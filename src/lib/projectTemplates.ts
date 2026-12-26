import { createDefaultPage } from './paperFormats';
import {
  buildPack85TemplatePage,
  TEMPLATES_PACK_85_META,
} from './templatesPack85';
import cvWomanExecImg from '../assets/images/cv_woman_exec_1797391393115.jpg';
import cvManCreativeImg from '../assets/images/cv_man_creative_1797391392488.jpg';
import cvYoungProfImg from '../assets/images/cv_young_prof_1797391392953.jpg';
import cvSeniorArchImg from '../assets/images/cv_senior_arch_1797391392806.jpg';
import type {
  PageDocument,
  PageElement,
  PageImageElement,
  PageShapeElement,
  PageTextElement,
  PaperOrientation,
  PaperPresetId,
} from '../types/print';

export type StarterTemplateCategory =
  | 'todas'
  | 'basicas'
  | 'documentos'
  | 'desarrollo'
  | 'diseno'
  | 'marketing'
  | 'educativo'
  | 'personal';

export interface StarterProjectTemplate {
  id: string;
  name: string;
  category: Exclude<StarterTemplateCategory, 'todas'>;
  description: string;
  paperPreset: PaperPresetId;
  orientation: PaperOrientation;
  badge: string;
}

export const STARTER_PROJECT_TEMPLATES: StarterProjectTemplate[] = [
  {
    id: 'blank',
    name: 'Hoja en blanco',
    category: 'basicas',
    description: 'Documento en blanco listo para editar o redactar texto.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'A4 · Libre',
  },
  {
    id: 'hoja-titulo',
    name: 'Documento con Título y Secciones',
    category: 'basicas',
    description: 'Base limpia con cabecera editorial, subtítulo, fecha y dos bloques listos para escribir.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Básica · Lista',
  },
  {
    id: 'lista-estructurada',
    name: 'Lista / Checklist Estructurada',
    category: 'basicas',
    description: 'Hoja minimalista con encabezado, prioridades, lista con casillas y sección de notas.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'Básica · Orden',
  },
  {
    id: 'cv-clasico-banda',
    name: 'CV Clásico Banda Azul',
    category: 'documentos',
    description: 'Currículum formal tradicional en tamaño Carta con banda azul superior, franja vertical doble lateral, selector Masculino/Femenino y cuestionario guiado (foto opcional: si no subes foto se centra el encabezado).',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'CV · Carta',
  },
  {
    id: 'cv-profesional',
    name: 'CV Ejecutivo (Con foto)',
    category: 'documentos',
    description: 'Currículum en tamaño Carta de dos columnas con retrato profesional, perfil, experiencia y formación en bloques independientes.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'CV · Carta · Foto',
  },
  {
    id: 'cv-creativo',
    name: 'CV Creativo (Con foto)',
    category: 'documentos',
    description: 'Diseño editorial moderno en tamaño Carta con cabecera oscura, retrato circular y secciones limpias de portafolio y logros.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'CV · Carta · Creativo',
  },
  {
    id: 'cv-minimalista',
    name: 'CV Minimalista (Sin foto)',
    category: 'documentos',
    description: 'Currículum ejecutivo en tamaño Carta sin fotografía estilo suizo, optimizado para lectura rápida y sistemas ATS.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'CV · Carta · Sin foto',
  },
  {
    id: 'cv-directivo',
    name: 'CV Directivo / Tech (Con foto)',
    category: 'documentos',
    description: 'Plantilla senior en tamaño Carta con tarjeta de contacto superior, métricas clave y trayectoria en bloques separados.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'CV · Carta · Senior',
  },
  {
    id: 'foto-identidad',
    name: 'Foto de Identidad (Frente y Reverso)',
    category: 'personal',
    description: 'Asistente interactivo para subir, recortar y ajustar el frente y reverso de tu identificación al mismo tamaño físico listo para imprimir.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'ID · 2 caras',
  },
  {
    id: 'carta-renuncia',
    name: 'Carta de Renuncia',
    category: 'documentos',
    description: 'Formato formal de renuncia voluntaria con fecha de aviso, agradecimientos y espacio de firma.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'Formal · Nueva',
  },
  {
    id: 'acta-reunion',
    name: 'Acta / Minuta de Reunión',
    category: 'documentos',
    description: 'Registro estructurado de asistentes, agenda, acuerdos, responsables y fecha de seguimiento.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Minuta · Nueva',
  },
  {
    id: 'recibo-pago',
    name: 'Recibo de Pago',
    category: 'documentos',
    description: 'Comprobante comercial numerado con monto, concepto, método de pago y líneas de firma.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Recibo · Nuevo',
  },
  {
    id: 'diploma-moderno',
    name: 'Diploma Moderno',
    category: 'educativo',
    description: 'Certificado contemporáneo horizontal con franja lateral acentuada, sello geométrico y firmas.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: 'Diploma · Nuevo',
  },
  {
    id: 'invitacion-evento',
    name: 'Invitación de Evento',
    category: 'marketing',
    description: 'Tarjeta elegante para eventos sociales o corporativos con cabecera degradada y bloque de fecha.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Evento · Nuevo',
  },
  {
    id: 'carta-formal',
    name: 'Carta Formal',
    category: 'documentos',
    description: 'Carta corporativa con membrete, destinatario, asunto, cuerpo y firma listos para editar.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'Carta · Llena',
  },
  {
    id: 'carta-recomendacion',
    name: 'Carta de Recomendación',
    category: 'documentos',
    description: 'Formato formal de recomendación laboral o académica con estructura completa.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'Formal · Llena',
  },
  {
    id: 'cotizacion-servicio',
    name: 'Cotización / Presupuesto',
    category: 'documentos',
    description: 'Presupuesto comercial con desglose de partidas en tabla, IVA y condiciones.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Comercial',
  },
  {
    id: 'flyer-evento',
    name: 'Flyer Promocional',
    category: 'marketing',
    description: 'Volante de alto impacto visual con bloques de beneficios, fecha y llamada a la acción.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Flyer · Lleno',
  },
  {
    id: 'portada-informe',
    name: 'Portada de Informe',
    category: 'educativo',
    description: 'Carátula ejecutiva o académica con geometría editorial y ficha de autoría.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Portada',
  },
  {
    id: 'invitation-double',
    name: 'Invitación de Doble Cara',
    category: 'marketing',
    description: 'Diseño profesional con Frente y Reverso editables y marcas de orientación.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: '2 caras · Evento',
  },
  {
    id: 'branding-kit',
    name: 'Kit de Identidad Visual',
    category: 'marketing',
    description: 'Paquete corporativo: Logotipo, Tarjeta de presentación y Hoja membretada.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Kit 3 piezas',
  },
  {
    id: 'certificate',
    name: 'Diploma / Certificado',
    category: 'educativo',
    description: 'Reconocimiento formal con marco ornamental y tipografía clásica.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: 'Diploma',
  },
  {
    id: 'business-card',
    name: 'Tarjetas de Presentación',
    category: 'marketing',
    description: '8 tarjetas profesionales con líneas de corte en formato A4.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: '8 tarjetas',
  },
  {
    id: 'grid-6x1',
    name: 'Cuadrícula 6×1',
    category: 'marketing',
    description: 'Seis tarjetas o fotografías alineadas automáticamente en hoja A4.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: '6 celdas',
  },
  {
    id: 'grid-3x3',
    name: 'Cuadrícula 3×3',
    category: 'marketing',
    description: 'Nueve espacios uniformes para stickers, credenciales o catálogo.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: '9 celdas',
  },
  {
    id: 'todo-list',
    name: 'Lista de tareas',
    category: 'personal',
    description: 'Organizador imprimible con casillas, prioridades y notas.',
    paperPreset: 'Carta',
    orientation: 'vertical',
    badge: 'Carta · Orden',
  },
  {
    id: 'invitation',
    name: 'Invitaciones',
    category: 'marketing',
    description: 'Diseño con marco decorativo lavanda y tipografía elegante.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Evento',
  },
  {
    id: 'calendar',
    name: 'Calendario',
    category: 'educativo',
    description: 'Mes imprimible en formato horizontal con cuadrícula semanal.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: 'Mensual',
  },
  {
    id: 'weekly-planner',
    name: 'Planner Semanal',
    category: 'educativo',
    description: 'Planificador de Lunes a Domingo con bloques de objetivos.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: '7 días',
  },
  {
    id: 'label-tag',
    name: 'Etiqueta',
    category: 'personal',
    description: 'Abre el mini-editor para diseñar una etiqueta y aplicarla a toda la hoja.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Etiquetas',
  },
  {
    id: 'id-card-cr80',
    name: 'Credencial CR80',
    category: 'personal',
    description: 'Sube y encuadra frente y reverso en proporción estándar CR80 (85.6 × 53.98 mm) lista para imprimir.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CR80 · 2 caras',
  },
  // Desarrollo y Juegos (v8.5.0)
  {
    id: 'gdd-completo',
    name: 'GDD — Game Design Document',
    category: 'desarrollo',
    description: 'Documento de diseño de videojuego de 2 páginas: portada, visión general, core loop, mecánicas, controles, pilares de arte y roadmap.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'GDD · 2 páginas',
  },
  {
    id: 'character-design-sheet',
    name: 'Character Design Sheet',
    category: 'desarrollo',
    description: 'Ficha de diseño de personaje en horizontal con marcos de retrato/pose, paleta de colores, estadísticas, equipo, habilidades e historia.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: 'Concept Art · H',
  },
  {
    id: 'tech-spec-rfc',
    name: 'Tech Spec / Arquitectura',
    category: 'desarrollo',
    description: 'Especificación técnica para software con contexto, diagrama modular, contrato de endpoints, riesgos y criterios de despliegue.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'RFC · Técnico',
  },
  // Diseño y Creativos (v8.5.0)
  {
    id: 'moodboard-visual',
    name: 'Moodboard Visual',
    category: 'diseno',
    description: 'Tablero creativo horizontal con cuadros de fotografía, paleta cromática editable y bloque de dirección tipográfica.',
    paperPreset: 'A4',
    orientation: 'horizontal',
    badge: 'Diseño · H',
  },
  {
    id: 'poster-editorial',
    name: 'Póster Editorial',
    category: 'diseno',
    description: 'Cartel contemporáneo con marco doble, retícula tipográfica fuerte y zona central para imagen principal.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Póster · A4',
  },
  ...TEMPLATES_PACK_85_META,
];

export interface TemplateCustomizationOptions {
  accentColor?: string;
  secondaryColor?: string;
  primaryTitle?: string;
  subtitleRole?: string;
  contactLine?: string;
}

export interface CvEntryRow {
  label: string;
  value: string;
}

export type CvGender = 'masculino' | 'femenino';

export interface CvQuestionnaireData {
  gender?: CvGender;
  fullName: string;
  roleTitle: string;
  address: string;
  phone: string;
  email: string;
  photoAssetId?: string;
  objective: string;
  birthDate: string;
  birthPlace: string;
  documentId: string;
  nationality: string;
  maritalStatus: string;
  education: CvEntryRow[];
  experience: CvEntryRow[];
  skills: string;
  languages: string;
  references: CvEntryRow[];
}

export const DEFAULT_CV_QUESTIONNAIRE: CvQuestionnaireData = {
  gender: 'masculino',
  fullName: 'Nombre Completo del Candidato',
  roleTitle: 'ESPECIALISTA EN SERVICIO Y OPERACIONES',
  address: 'Calle Ejemplo #123, Sector Centro, Ciudad',
  phone: '(000) 000-0000',
  email: 'correo@ejemplo.com',
  objective:
    'Aportar mis conocimientos, aptitudes y experiencia para el crecimiento de la institución que requiera mis servicios, alcanzando un desarrollo constante tanto en el plano laboral como profesional.',
  birthDate: '15 de Enero de 2000',
  birthPlace: 'Ciudad, País',
  documentId: '000-0000000-0',
  nationality: 'Dominicano',
  maritalStatus: 'Soltero',
  education: [
    { label: 'Bachillerato / Secundaria', value: 'Centro Educativo Ejemplo' },
    { label: 'Técnico en Informática', value: 'Instituto de Formación Ejemplo' },
  ],
  experience: [
    { label: 'Servicio al cliente', value: 'Empresa Ejemplo · 2023 — 2025' },
  ],
  skills: 'Atención al cliente, Trabajo en equipo, Ofimática, Organización',
  languages: 'Español (Nativo), Inglés (Básico)',
  references: [
    { label: 'Sr. Referencia 1', value: 'Tel.: (000) 000-0001' },
    { label: 'Sra. Referencia 2', value: 'Tel.: (000) 000-0002' },
  ],
};

const GENDER_WORD_PAIRS: Array<[string, string]> = [
  ['Soltero', 'Soltera'],
  ['Casado', 'Casada'],
  ['Divorciado', 'Divorciada'],
  ['Viudo', 'Viuda'],
  ['Separado', 'Separada'],
  ['Comprometido', 'Comprometida'],
  ['Dominicano', 'Dominicana'],
  ['Mexicano', 'Mexicana'],
  ['Colombiano', 'Colombiana'],
  ['Venezolano', 'Venezolana'],
  ['Cubano', 'Cubana'],
  ['Argentino', 'Argentina'],
  ['Chileno', 'Chilena'],
  ['Peruano', 'Peruana'],
  ['Ecuatoriano', 'Ecuatoriana'],
  ['Español', 'Española'],
  ['Puertorriqueño', 'Puertorriqueña'],
  ['Panameño', 'Panameña'],
  ['Hondureño', 'Hondureña'],
  ['Salvadoreño', 'Salvadoreña'],
  ['Guatemalteco', 'Guatemalteca'],
  ['Nicaragüense', 'Nicaragüense'],
  ['Paraguayo', 'Paraguaya'],
  ['Uruguayo', 'Uruguaya'],
  ['Boliviano', 'Boliviana'],
  ['Técnico', 'Técnica'],
  ['Licenciado', 'Licenciada'],
  ['Ingeniero', 'Ingeniera'],
  ['Abogado', 'Abogada'],
  ['Administrador', 'Administradora'],
  ['Contador', 'Contadora'],
  ['Diseñador', 'Diseñadora'],
  ['Desarrollador', 'Desarrolladora'],
  ['Programador', 'Programadora'],
  ['Secretario', 'Secretaria'],
  ['Vendedor', 'Vendedora'],
  ['Cajero', 'Cajera'],
  ['Enfermero', 'Enfermera'],
  ['Médico', 'Médica'],
  ['Profesor', 'Profesora'],
  ['Maestro', 'Maestra'],
  ['Psicólogo', 'Psicóloga'],
  ['Arquitecto', 'Arquitecta'],
  ['Candidato', 'Candidata'],
  ['Interesado', 'Interesada'],
  ['Responsable y comprometido', 'Responsable y comprometida'],
  ['Nativo', 'Nativa'],
  ['Hijo', 'Hija'],
];

function applyCasePattern(source: string, target: string): string {
  if (source === source.toUpperCase() && source.length > 1) return target.toUpperCase();
  if (source[0] === source[0].toUpperCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target.toLowerCase();
}

export function adaptCvGenderText(value: string, gender: CvGender): string {
  if (!value) return value;
  let out = value;
  // Normalize slash forms first
  out = out.replace(/\bSoltero\/a\b/gi, (m) =>
    applyCasePattern(m.slice(0, 7), gender === 'femenino' ? 'Soltera' : 'Soltero')
  );
  out = out.replace(/\bCasado\/a\b/gi, (m) =>
    applyCasePattern(m.slice(0, 6), gender === 'femenino' ? 'Casada' : 'Casado')
  );
  out = out.replace(/\bDivorciado\/a\b/gi, (m) =>
    applyCasePattern(m.slice(0, 10), gender === 'femenino' ? 'Divorciada' : 'Divorciado')
  );
  out = out.replace(/\bViudo\/a\b/gi, (m) =>
    applyCasePattern(m.slice(0, 5), gender === 'femenino' ? 'Viuda' : 'Viudo')
  );
  out = out.replace(/\bdel Candidato\b/gi, gender === 'femenino' ? 'de la Candidata' : 'del Candidato');
  out = out.replace(/\bde la Candidata\b/gi, gender === 'femenino' ? 'de la Candidata' : 'del Candidato');

  for (const [masc, fem] of GENDER_WORD_PAIRS) {
    if (masc === fem) continue;
    const from = gender === 'femenino' ? masc : fem;
    const to = gender === 'femenino' ? fem : masc;
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![\\p{L}])${escaped}(?![\\p{L}])`, 'giu');
    out = out.replace(regex, (match) => applyCasePattern(match, to));
  }
  return out;
}

export function getDefaultCvDataForGender(gender: CvGender): CvQuestionnaireData {
  if (gender === 'femenino') {
    return {
      ...DEFAULT_CV_QUESTIONNAIRE,
      gender: 'femenino',
      fullName: 'Nombre Completo de la Candidata',
      roleTitle: 'ESPECIALISTA EN SERVICIO Y OPERACIONES',
      nationality: 'Dominicana',
      maritalStatus: 'Soltera',
      objective:
        'Aportar mis conocimientos, aptitudes y experiencia para el crecimiento de la institución que requiera mis servicios, desarrollándome como profesional comprometida, organizada y orientada a resultados.',
      education: [
        { label: 'Bachillerato / Secundaria', value: 'Centro Educativo Ejemplo' },
        { label: 'Técnica en Informática', value: 'Instituto de Formación Ejemplo' },
      ],
      experience: [
        { label: 'Servicio al cliente', value: 'Empresa Ejemplo · 2023 — 2025' },
      ],
      languages: 'Español (Nativo), Inglés (Básico)',
      references: [
        { label: 'Sra. Referencia 1', value: 'Tel.: (000) 000-0001' },
        { label: 'Sr. Referencia 2', value: 'Tel.: (000) 000-0002' },
      ],
    };
  }
  return {
    ...DEFAULT_CV_QUESTIONNAIRE,
    gender: 'masculino',
  };
}

export function adaptCvDataToGender(
  data: CvQuestionnaireData,
  gender: CvGender
): CvQuestionnaireData {
  return {
    ...data,
    gender,
    fullName: adaptCvGenderText(data.fullName, gender),
    roleTitle: adaptCvGenderText(data.roleTitle, gender),
    objective: adaptCvGenderText(data.objective, gender),
    nationality: adaptCvGenderText(data.nationality, gender),
    maritalStatus: adaptCvGenderText(data.maritalStatus, gender),
    education: data.education.map((r) => ({
      label: adaptCvGenderText(r.label, gender),
      value: adaptCvGenderText(r.value, gender),
    })),
    experience: data.experience.map((r) => ({
      label: adaptCvGenderText(r.label, gender),
      value: adaptCvGenderText(r.value, gender),
    })),
    skills: adaptCvGenderText(data.skills, gender),
    languages: adaptCvGenderText(data.languages, gender),
  };
}

function escapeTplHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeShape(
  partial: Partial<PageShapeElement> & Pick<PageShapeElement, 'name' | 'shapeType' | 'centerXMm' | 'centerYMm' | 'widthMm' | 'heightMm'>
): PageShapeElement {
  return {
    id: crypto.randomUUID(),
    kind: 'shape',
    angle: 0,
    opacity: 1,
    visible: true,
    fill: { type: 'solid', color: '#F5F3FF' },
    stroke: { enabled: true, color: '#C4B5FD', widthMm: 0.4, style: 'solid', lineCap: 'round' },
    ...partial,
  };
}

function makeText(
  partial: Partial<PageTextElement> & Pick<PageTextElement, 'name' | 'centerXMm' | 'centerYMm' | 'widthMm' | 'heightMm' | 'html'>
): PageTextElement {
  return {
    id: crypto.randomUUID(),
    kind: 'text',
    angle: 0,
    opacity: 1,
    visible: true,
    paddingMm: 2.5,
    verticalAlign: 'top',
    ...partial,
  };
}

function makeImage(
  partial: Partial<PageImageElement> & Pick<PageImageElement, 'name' | 'assetId' | 'centerXMm' | 'centerYMm' | 'widthMm' | 'heightMm'>
): PageImageElement {
  return {
    id: crypto.randomUUID(),
    kind: 'image',
    angle: 0,
    opacity: 1,
    visible: true,
    naturalWidthPx: 800,
    naturalHeightPx: 800,
    lockAspectRatio: true,
    wrapMode: 'in-front',
    anchorMode: 'fixed-page',
    ...partial,
  };
}

export function buildPageFromStarterTemplate(
  templateId: string,
  options: {
    preset: PaperPresetId;
    orientation: PaperOrientation;
    marginMm: number;
    spacingMm: number;
    customWidthMm?: number;
    customHeightMm?: number;
  },
  customization?: TemplateCustomizationOptions
): PageDocument {
  const pack85Page = buildPack85TemplatePage(templateId, options, customization);
  if (pack85Page) return pack85Page;

  const basePage = createDefaultPage(1, {
    preset: options.preset,
    orientation: options.orientation,
    customWidthMm: options.customWidthMm,
    customHeightMm: options.customHeightMm,
    marginMm: options.marginMm,
    spacingMm: options.spacingMm,
  });

  const w = basePage.widthMm;
  const h = basePage.heightMm;
  const elements: PageElement[] = [];
  const accent = customization?.accentColor?.trim() || '';
  const secondary = customization?.secondaryColor?.trim() || '';
  const customTitle = customization?.primaryTitle?.trim()
    ? escapeTplHtml(customization.primaryTitle.trim())
    : '';
  const customRole = customization?.subtitleRole?.trim()
    ? escapeTplHtml(customization.subtitleRole.trim())
    : '';
  const customContact = customization?.contactLine?.trim()
    ? escapeTplHtml(customization.contactLine.trim())
    : '';

  if (templateId === 'grid-6x1') {
    basePage.title = 'Cuadrícula 6×1';
    basePage.templateConfig = {
      presetId: '6',
      name: 'Cuadrícula 6 imágenes',
      columns: 2,
      rows: 3,
      spacingMm: 6,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    };
    const cols = 2;
    const rows = 3;
    const gap = 6;
    const cellW = (w - options.marginMm * 2 - gap * (cols - 1)) / cols;
    const cellH = (h - options.marginMm * 2 - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        elements.push(
          makeShape({
            name: `Celda ${r * cols + c + 1}`,
            shapeType: 'rounded-rect',
            centerXMm: options.marginMm + c * (cellW + gap) + cellW / 2,
            centerYMm: options.marginMm + r * (cellH + gap) + cellH / 2,
            widthMm: Number(cellW.toFixed(1)),
            heightMm: Number(cellH.toFixed(1)),
            cornerRadiusMm: 3,
            fill: { type: 'solid', color: '#F5F3FF' },
            stroke: { enabled: true, color: '#A78BFA', widthMm: 0.4, style: 'dashed' },
          })
        );
      }
    }
  } else if (templateId === 'grid-3x3') {
    basePage.title = 'Cuadrícula 3×3';
    basePage.templateConfig = {
      presetId: '9',
      name: 'Cuadrícula 9 imágenes',
      columns: 3,
      rows: 3,
      spacingMm: 5,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    };
    const cols = 3;
    const rows = 3;
    const gap = 5;
    const cellW = (w - options.marginMm * 2 - gap * (cols - 1)) / cols;
    const cellH = (h - options.marginMm * 2 - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        elements.push(
          makeShape({
            name: `Espacio ${r * cols + c + 1}`,
            shapeType: 'rounded-rect',
            centerXMm: options.marginMm + c * (cellW + gap) + cellW / 2,
            centerYMm: options.marginMm + r * (cellH + gap) + cellH / 2,
            widthMm: Number(cellW.toFixed(1)),
            heightMm: Number(cellH.toFixed(1)),
            cornerRadiusMm: 2.5,
            fill: { type: 'solid', color: '#F5F3FF' },
            stroke: { enabled: true, color: '#8B5CF6', widthMm: 0.35, style: 'dashed' },
          })
        );
      }
    }
  } else if (templateId === 'todo-list') {
    basePage.title = 'Lista de tareas';
    const primaryCol = accent || '#6D28D9';
    const secCol = secondary || '#8B5CF6';
    elements.push(
      makeShape({
        name: 'Encabezado Lista',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 28,
        heightMm: 22,
        cornerRadiusMm: 4,
        fill: {
          type: 'linear',
          color: primaryCol,
          secondaryColor: secCol,
          angle: 135,
        },
        stroke: { enabled: false, color: primaryCol, widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Lista',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 36,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:#FFFFFF;font-size:20pt;font-weight:700">${customTitle || 'LISTA DE TAREAS'}</span></p>`,
      })
    );
    for (let i = 0; i < 8; i++) {
      const y = 52 + i * 24;
      elements.push(
        makeShape({
          name: `Casilla ${i + 1}`,
          shapeType: 'rounded-rect',
          centerXMm: 24,
          centerYMm: y,
          widthMm: 7,
          heightMm: 7,
          cornerRadiusMm: 1.5,
          fill: { type: 'solid', color: '#FFFFFF' },
          stroke: { enabled: true, color: primaryCol, widthMm: 0.5, style: 'solid' },
        }),
        makeShape({
          name: `Línea ${i + 1}`,
          shapeType: 'line',
          centerXMm: w / 2 + 6,
          centerYMm: y + 3,
          widthMm: w - 50,
          heightMm: 2,
          fill: { type: 'none', color: 'transparent' },
          stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
        })
      );
    }
  } else if (templateId === 'invitation') {
    basePage.title = 'Invitación';
    const primaryCol = accent || '#6D28D9';
    elements.push(
      makeShape({
        name: 'Fondo Tarjeta',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 24,
        heightMm: h - 24,
        cornerRadiusMm: 6,
        fill: {
          type: 'linear',
          color: '#F8FAFC',
          secondaryColor: '#F1F5F9',
          angle: 160,
        },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.8, style: 'solid' },
      }),
      makeShape({
        name: 'Marco Interior',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 38,
        heightMm: h - 38,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.5, style: 'dashed' },
      }),
      makeText({
        name: 'Texto Invitación',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 60,
        heightMm: 95,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:12pt;font-weight:600;letter-spacing:2px">${customRole || 'ESTÁS INVITADO A'}</span></p><p style="text-align:center"><span style="color:#0F172A;font-size:28pt;font-weight:700">${customTitle || 'Celebración Especial'}</span></p><p style="text-align:center"><span style="color:#475569;font-size:12pt">${customContact || 'Sábado 24 de Octubre · 18:00 hrs<br/>Salón Principal · Ciudad'}</span></p>`,
      })
    );
  } else if (templateId === 'calendar') {
    basePage.title = 'Calendario Mensual';
    const primaryCol = accent || '#6D28D9';
    elements.push(
      makeText({
        name: 'Encabezado Mes',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: w - 28,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:22pt;font-weight:700">${customTitle || 'CALENDARIO MENSUAL'}</span></p>`,
      })
    );
    const cols = 7;
    const rows = 5;
    const gap = 3;
    const startX = options.marginMm;
    const startY = 36;
    const cellW = (w - options.marginMm * 2 - gap * (cols - 1)) / cols;
    const cellH = (h - startY - options.marginMm - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        elements.push(
          makeShape({
            name: `Día ${r * cols + c + 1}`,
            shapeType: 'rounded-rect',
            centerXMm: startX + c * (cellW + gap) + cellW / 2,
            centerYMm: startY + r * (cellH + gap) + cellH / 2,
            widthMm: Number(cellW.toFixed(1)),
            heightMm: Number(cellH.toFixed(1)),
            cornerRadiusMm: 2,
            fill: { type: 'solid', color: r === 0 ? '#F8FAFC' : '#FFFFFF' },
            stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.35, style: 'solid' },
          })
        );
      }
    }
  } else if (templateId === 'weekly-planner') {
    basePage.title = 'Planner Semanal';
    const primaryCol = accent || '#6D28D9';
    elements.push(
      makeText({
        name: 'Título Planner',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: w - 30,
        heightMm: 15,
        html: `<p style="text-align:left"><span style="color:${primaryCol};font-size:20pt;font-weight:700">${customTitle || 'PLANNER SEMANAL'}</span> <span style="color:#64748B;font-size:11pt">· ${customRole || 'Semana del ___ al ___'}</span></p>`,
      })
    );
    const days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const cols = 4;
    const gap = 4;
    const boxW = (w - options.marginMm * 2 - gap * (cols - 1)) / cols;
    const boxH = 68;
    days.forEach((day, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = options.marginMm + col * (boxW + gap) + boxW / 2;
      const cy = 40 + row * (boxH + gap) + boxH / 2;
      elements.push(
        makeShape({
          name: `Bloque ${day}`,
          shapeType: 'rounded-rect',
          centerXMm: cx,
          centerYMm: cy,
          widthMm: Number(boxW.toFixed(1)),
          heightMm: boxH,
          cornerRadiusMm: 3,
          fill: { type: 'solid', color: '#FFFFFF' },
          stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
        }),
        makeText({
          name: `Día ${day}`,
          centerXMm: cx,
          centerYMm: cy - boxH / 2 + 8,
          widthMm: boxW - 6,
          heightMm: 12,
          html: `<p><span style="color:${primaryCol};font-size:11pt;font-weight:700">${day}</span></p>`,
        })
      );
    });
  } else if (templateId === 'label-tag') {
    basePage.title = 'Etiquetas';
    const primaryCol = accent || '#6D28D9';
    basePage.templateConfig = {
      presetId: 'labels',
      name: 'Hoja de etiquetas sincronizadas',
      columns: 2,
      rows: 5,
      spacingMm: 6,
      fillCrop: false,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    };
    const cols = 2;
    const rows = 5;
    const gapX = 8;
    const gapY = 6;
    const labelW = (w - options.marginMm * 2 - gapX) / cols;
    const labelH = (h - options.marginMm * 2 - gapY * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = options.marginMm + c * (labelW + gapX) + labelW / 2;
        const cy = options.marginMm + r * (labelH + gapY) + labelH / 2;
        elements.push(
          makeShape({
            name: `Etiqueta ${r * cols + c + 1}`,
            shapeType: 'rounded-rect',
            centerXMm: cx,
            centerYMm: cy,
            widthMm: Number(labelW.toFixed(1)),
            heightMm: Number(labelH.toFixed(1)),
            cornerRadiusMm: 4,
            fill: { type: 'solid', color: '#FFFFFF' },
            stroke: { enabled: true, color: primaryCol, widthMm: 0.45, style: 'solid' },
          }),
          makeText({
            name: `Texto Etiqueta ${r * cols + c + 1}`,
            centerXMm: cx,
            centerYMm: cy,
            widthMm: labelW - 10,
            heightMm: labelH - 8,
            verticalAlign: 'middle',
            html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:11pt;font-weight:700">${customTitle || 'PRODUCTO ARTESANAL'}</span></p><p style="text-align:center"><span style="color:#475569;font-size:8.5pt">${customRole || 'Calidad Premium · Lote 2026'}</span></p>`,
          })
        );
      }
    }
  } else if (templateId === 'cv-profesional') {
    basePage.title = 'CV Ejecutivo (Con foto)';
    const primaryCol = accent || '#6D28D9';
    const sidebarBg = secondary || '#14151D';
    const sidebarBgEnd = '#1E202C';
    const sideW = 68;
    const rightX = sideW + 10;
    const rightW = w - rightX - 12;
    const personName = customTitle || 'Alejandra Mendoza Ruiz';
    const personRole = customRole || 'DIRECTORA DE OPERACIONES Y PRODUCTO';
    const contactText =
      customContact ||
      'Ciudad de México, MX<br/>+52 55 0100 2030<br/>alejandra.mendoza@correo.com<br/>linkedin.com/in/amendoza';
    elements.push(
      makeShape({
        name: 'Columna Lateral CV',
        shapeType: 'rect',
        centerXMm: sideW / 2,
        centerYMm: h / 2,
        widthMm: sideW,
        heightMm: h,
        fill: { type: 'linear', color: sidebarBg, secondaryColor: sidebarBgEnd, angle: 180 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Banda Acento Lateral',
        shapeType: 'rect',
        centerXMm: 2,
        centerYMm: h / 2,
        widthMm: 4,
        heightMm: h,
        fill: { type: 'solid', color: primaryCol },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeImage({
        name: 'Foto Candidata',
        assetId: cvWomanExecImg,
        centerXMm: sideW / 2 + 1,
        centerYMm: 34,
        widthMm: 38,
        heightMm: 38,
        cornerRadiusMm: 19,
        border: { enabled: true, color: primaryCol, widthMm: 1, style: 'solid' },
      }),
      makeText({
        name: 'Sección Contacto',
        centerXMm: sideW / 2 + 1,
        centerYMm: 82,
        widthMm: sideW - 12,
        heightMm: 40,
        html:
          `<p><span style="color:${primaryCol};font-size:8.5pt;font-weight:700;letter-spacing:1.4px">CONTACTO</span></p>` +
          `<p style="margin-top:4pt"><span style="color:#E2E8F0;font-size:8.8pt;line-height:1.5">${contactText}</span></p>`,
      }),
      makeShape({
        name: 'Divisor Lateral 1',
        shapeType: 'line',
        centerXMm: sideW / 2 + 1,
        centerYMm: 106,
        widthMm: sideW - 14,
        heightMm: 0.8,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#334155', widthMm: 0.35, style: 'solid' },
      }),
      makeText({
        name: 'Sección Habilidades',
        centerXMm: sideW / 2 + 1,
        centerYMm: 142,
        widthMm: sideW - 12,
        heightMm: 60,
        html:
          `<p><span style="color:${primaryCol};font-size:8.5pt;font-weight:700;letter-spacing:1.4px">COMPETENCIAS CLAVE</span></p>` +
          '<ul style="color:#F1F5F9;font-size:8.8pt;line-height:1.55;padding-left:12pt;margin-top:4pt"><li>Dirección de Operaciones</li><li>Gestión Ágil y OKRs</li><li>Diseño Editorial &amp; Marca</li><li>Negociación Estratégica</li><li>Analítica Financiera</li></ul>',
      }),
      makeShape({
        name: 'Divisor Lateral 2',
        shapeType: 'line',
        centerXMm: sideW / 2 + 1,
        centerYMm: 178,
        widthMm: sideW - 14,
        heightMm: 0.8,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#334155', widthMm: 0.35, style: 'solid' },
      }),
      makeText({
        name: 'Sección Idiomas',
        centerXMm: sideW / 2 + 1,
        centerYMm: 204,
        widthMm: sideW - 12,
        heightMm: 42,
        html:
          `<p><span style="color:${primaryCol};font-size:8.5pt;font-weight:700;letter-spacing:1.4px">IDIOMAS</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#F1F5F9;font-size:8.8pt;line-height:1.6"><strong>Español</strong> — Nativo<br/><strong>Inglés</strong> — Avanzado (C1)<br/><strong>Francés</strong> — Intermedio (B1)</span></p>',
      }),
      makeText({
        name: 'Encabezado Nombre',
        centerXMm: rightX + rightW / 2,
        centerYMm: 29,
        widthMm: rightW,
        heightMm: 30,
        html:
          `<p><span style="color:#0F172A;font-size:21pt;font-weight:700;letter-spacing:-0.3px">${personName}</span></p>` +
          `<p style="margin-top:3pt"><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.1px">${personRole}</span></p>`,
      }),
      makeShape({
        name: 'Separador CV',
        shapeType: 'line',
        centerXMm: rightX + rightW / 2,
        centerYMm: 47,
        widthMm: rightW,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.7, style: 'solid' },
      }),
      makeText({
        name: 'Bloque Perfil Profesional',
        centerXMm: rightX + rightW / 2,
        centerYMm: 72,
        widthMm: rightW,
        heightMm: 38,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">PERFIL PROFESIONAL</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#334155;font-size:9.3pt;line-height:1.5">Ejecutiva con más de 7 años liderando equipos multidisciplinarios, optimizando cadenas operativas e implementando sistemas de calidad medibles orientados a rentabilidad.</span></p>',
      }),
      makeText({
        name: 'Bloque Experiencia Laboral',
        centerXMm: rightX + rightW / 2,
        centerYMm: 148,
        widthMm: rightW,
        heightMm: 102,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">EXPERIENCIA PROFESIONAL</span></p>` +
          '<p style="margin-top:6pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">Directora de Operaciones · Grupo Horizonte</span> <span style="color:#64748B;font-size:8.5pt">(2023 — Act.)</span></p>' +
          '<ul style="color:#334155;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Reducción del 24% en tiempos de entrega mediante rediseño de flujos internos.</li><li>Implementación de tableros de control y auditoría documental automatizada.</li></ul>' +
          '<p style="margin-top:8pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">Gerente de Producto · Estudio Norte</span> <span style="color:#64748B;font-size:8.5pt">(2020 — 2023)</span></p>' +
          '<ul style="color:#334155;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Lanzamiento de 4 líneas comerciales y estandarización de identidad gráfica.</li><li>Coordinación directa de 18 especialistas en diseño, logística e ingeniería.</li></ul>',
      }),
      makeShape({
        name: 'Divisor Educación CV',
        shapeType: 'line',
        centerXMm: rightX + rightW / 2,
        centerYMm: 208,
        widthMm: rightW,
        heightMm: 0.8,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Bloque Educación',
        centerXMm: rightX + rightW / 2,
        centerYMm: 238,
        widthMm: rightW,
        heightMm: 48,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">FORMACIÓN ACADÉMICA</span></p>` +
          '<p style="margin-top:5pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Licenciatura en Administración y Estrategia</span><br/><span style="color:#475569;font-size:8.8pt">Universidad Autónoma · 2015 — 2019</span></p>' +
          '<p style="margin-top:5pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Diplomado en Dirección de Producto y Procesos</span><br/><span style="color:#475569;font-size:8.8pt">Instituto Tecnológico · 2021</span></p>',
      })
    );
  } else if (templateId === 'cv-creativo') {
    basePage.title = 'CV Creativo (Con foto)';
    const primaryCol = accent || '#F59E0B';
    const headerBg = secondary || '#0F172A';
    const personName = customTitle || 'Mateo Navarro Silva';
    const personRole = customRole || 'DIRECTOR DE ARTE & DISEÑO EDITORIAL';
    const contactText =
      customContact || 'mateo.navarro@estudio.com · +52 55 8810 4422 · behance.net/mnavarro';
    elements.push(
      makeShape({
        name: 'Banner Cabecera',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 31,
        widthMm: w,
        heightMm: 62,
        fill: { type: 'linear', color: headerBg, secondaryColor: '#1E293B', angle: 120 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Franja Inferior Banner',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 62.75,
        widthMm: w,
        heightMm: 1.5,
        fill: { type: 'solid', color: primaryCol },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeImage({
        name: 'Retrato Creativo',
        assetId: cvManCreativeImg,
        centerXMm: 33,
        centerYMm: 31,
        widthMm: 40,
        heightMm: 40,
        cornerRadiusMm: 7,
        border: { enabled: true, color: primaryCol, widthMm: 1, style: 'solid' },
      }),
      makeText({
        name: 'Nombre y Rol Creativo',
        centerXMm: 125,
        centerYMm: 31,
        widthMm: 128,
        heightMm: 42,
        verticalAlign: 'middle',
        html:
          `<p><span style="color:#F8FAFC;font-size:22pt;font-weight:700;letter-spacing:-0.3px">${personName}</span></p>` +
          `<p style="margin-top:2pt"><span style="color:${primaryCol};font-size:10pt;font-weight:700;letter-spacing:1.2px">${personRole}</span></p>` +
          `<p style="margin-top:4pt"><span style="color:#CBD5E1;font-size:8.8pt">${contactText}</span></p>`,
      }),
      makeText({
        name: 'Sobre Mí',
        centerXMm: w / 2,
        centerYMm: 84,
        widthMm: w - 28,
        heightMm: 30,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.3px">PERFIL CREATIVO</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#334155;font-size:9.4pt;line-height:1.48">Diseñador visual con 7 años desarrollando sistemas de identidad corporativa, empaques impresos y publicaciones editoriales para marcas culturales y tecnológicas en Latinoamérica y Europa.</span></p>',
      }),
      makeText({
        name: 'Experiencia Creativa',
        centerXMm: 62,
        centerYMm: 180,
        widthMm: 96,
        heightMm: 136,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.3px">TRAYECTORIA Y LOGROS</span></p>` +
          '<p style="margin-top:6pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">Director de Arte · Estudio Ámbar</span><br/><span style="color:#64748B;font-size:8.5pt">2022 — Actualidad</span></p>' +
          '<ul style="color:#475569;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Dirección visual para 18 proyectos de identidad y libros de arte impresos.</li><li>Implementación de guías de preprensa CMYK y acabados especiales.</li></ul>' +
          '<p style="margin-top:10pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">Diseñador Senior · Agencia Pulso</span><br/><span style="color:#64748B;font-size:8.5pt">2019 — 2022</span></p>' +
          '<ul style="color:#475569;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Sistemas tipográficos, cartelería cultural y diseño de producto web.</li><li>Premio Regional de Diseño Editorial 2021.</li></ul>',
      }),
      makeShape({
        name: 'Tarjeta Lateral Habilidades',
        shapeType: 'rounded-rect',
        centerXMm: 158,
        centerYMm: 180,
        widthMm: 78,
        heightMm: 136,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Herramientas y Educación',
        centerXMm: 158,
        centerYMm: 180,
        widthMm: 66,
        heightMm: 122,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">ESPECIALIDADES</span></p>` +
          '<ul style="color:#334155;font-size:9pt;line-height:1.55;padding-left:12pt;margin-top:4pt"><li>Print App &amp; Vector Studio</li><li>Preprensa CMYK y Troqueles</li><li>Tipografía Editorial</li><li>Dirección Fotográfica</li></ul>' +
          `<p style="margin-top:12pt"><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">EDUCACIÓN</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Lic. en Diseño Gráfico</span><br/><span style="color:#475569;font-size:8.5pt">Escuela Nacional de Artes · 2018</span></p>' +
          '<p style="margin-top:6pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Posgrado en Tipografía</span><br/><span style="color:#475569;font-size:8.5pt">Centro de Estudios Gráficos · 2020</span></p>',
      })
    );
  } else if (templateId === 'cv-minimalista') {
    basePage.title = 'CV Minimalista (Sin foto)';
    const primaryCol = accent || '#0F172A';
    const personName = (customTitle || 'SOFÍA CASTELLANOS VEGA').toUpperCase();
    const personRole = customRole || 'Arquitecta de Software & Líder Técnica';
    const contactText =
      customContact || 'Guadalajara, MX · sofia.vega@correo.com · +52 33 1900 4500 · github.com/scastellanos';
    elements.push(
      makeText({
        name: 'Cabecera Minimalista',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 28,
        heightMm: 28,
        html:
          `<p><span style="color:#0F172A;font-size:23pt;font-weight:700;letter-spacing:-0.4px">${personName}</span></p>` +
          `<p style="margin-top:3pt"><span style="color:${primaryCol};font-size:10.5pt;font-weight:600">${personRole}</span></p>` +
          `<p style="margin-top:2pt"><span style="color:#64748B;font-size:9pt">${contactText}</span></p>`,
      }),
      makeShape({
        name: 'Línea Divisor 1',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 44,
        widthMm: w - 28,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.9, style: 'solid' },
      }),
      makeText({
        name: 'Resumen Ejecutivo',
        centerXMm: w / 2,
        centerYMm: 64,
        widthMm: w - 28,
        heightMm: 30,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.5px">RESUMEN EJECUTIVO</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#334155;font-size:9.5pt;line-height:1.5">Ingeniera en sistemas con 8 años de experiencia diseñando plataformas web de alta disponibilidad, arquitectura TypeScript/React y optimización de rendimiento en la nube.</span></p>',
      }),
      makeShape({
        name: 'Línea Divisor 2',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 84,
        widthMm: w - 28,
        heightMm: 0.8,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Experiencia Técnica',
        centerXMm: w / 2,
        centerYMm: 146,
        widthMm: w - 28,
        heightMm: 110,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.5px">EXPERIENCIA PROFESIONAL</span></p>` +
          '<p style="margin-top:6pt"><span style="color:#0F172A;font-size:10.2pt;font-weight:700">Principal Frontend Architect · NubeFin</span> <span style="color:#64748B;font-size:9pt">· 2022 — Presente</span></p>' +
          '<ul style="color:#334155;font-size:9.3pt;line-height:1.48;padding-left:14pt;margin-top:3pt"><li>Liderazgo de arquitectura para 14 ingenieros en 4 productos financieros críticos.</li><li>Reducción de tiempo de carga inicial en 48% y automatización completa de CI/CD.</li></ul>' +
          '<p style="margin-top:10pt"><span style="color:#0F172A;font-size:10.2pt;font-weight:700">Senior Software Engineer · DataFlow</span> <span style="color:#64748B;font-size:9pt">· 2019 — 2022</span></p>' +
          '<ul style="color:#334155;font-size:9.3pt;line-height:1.48;padding-left:14pt;margin-top:3pt"><li>Desarrollo de motores de exportación PDF 1:1 y editores colaborativos en tiempo real.</li><li>Migración incremental de sistema heredado a TypeScript estricto con 0 regresiones.</li></ul>',
      }),
      makeShape({
        name: 'Línea Divisor 3',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 208,
        widthMm: w - 28,
        heightMm: 0.8,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Formación y Competencias',
        centerXMm: w / 2,
        centerYMm: 242,
        widthMm: w - 28,
        heightMm: 52,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.5px">EDUCACIÓN Y STACK TÉCNICO</span></p>` +
          '<p style="margin-top:5pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Ingeniería en Ciencias Computacionales</span> — Tecnológico Regional (2014 — 2018)</p>' +
          '<p style="margin-top:5pt"><span style="color:#334155;font-size:9.3pt;line-height:1.5"><strong>Stack:</strong> TypeScript, React, Node.js, PostgreSQL, Docker, AWS, Arquitectura de Sistemas.<br/><strong>Idiomas:</strong> Español (Nativo), Inglés (Avanzado C1).</span></p>',
      })
    );
  } else if (templateId === 'cv-directivo') {
    basePage.title = 'CV Directivo / Tech (Con foto)';
    const primaryCol = accent || '#0D9488';
    const cardBg = secondary || '#0F172A';
    const personName = customTitle || 'Dr. Ricardo Morales Domínguez';
    const personRole = customRole || 'DIRECTOR DE ARQUITECTURA E INFRAESTRUCTURA';
    const contactText =
      customContact || 'ricardo.morales@corp.mx · +52 55 4321 8765 · Monterrey / CDMX';
    elements.push(
      makeShape({
        name: 'Tarjeta Superior Directivo',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 33,
        widthMm: w - 24,
        heightMm: 46,
        cornerRadiusMm: 4,
        fill: { type: 'linear', color: cardBg, secondaryColor: '#1E293B', angle: 120 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeImage({
        name: 'Retrato Directivo',
        assetId: cvSeniorArchImg,
        centerXMm: 34,
        centerYMm: 33,
        widthMm: 34,
        heightMm: 34,
        cornerRadiusMm: 4,
        border: { enabled: true, color: primaryCol, widthMm: 0.9, style: 'solid' },
      }),
      makeText({
        name: 'Titular Directivo',
        centerXMm: 125,
        centerYMm: 33,
        widthMm: 130,
        heightMm: 36,
        verticalAlign: 'middle',
        html:
          `<p><span style="color:#F8FAFC;font-size:20pt;font-weight:700">${personName}</span></p>` +
          `<p style="margin-top:2pt"><span style="color:${primaryCol};font-size:9.8pt;font-weight:700;letter-spacing:1px">${personRole}</span></p>` +
          `<p style="margin-top:4pt"><span style="color:#CBD5E1;font-size:8.8pt">${contactText}</span></p>`,
      }),
      makeShape({
        name: 'Métrica 1',
        shapeType: 'rounded-rect',
        centerXMm: 42,
        centerYMm: 72,
        widthMm: 56,
        heightMm: 20,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Texto Métrica 1',
        centerXMm: 42,
        centerYMm: 72,
        widthMm: 50,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:13pt;font-weight:700">+12 AÑOS</span><br/><span style="color:#475569;font-size:8pt">Liderazgo Tech</span></p>`,
      }),
      makeShape({
        name: 'Métrica 2',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: 56,
        heightMm: 20,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Texto Métrica 2',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: 50,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:13pt;font-weight:700">45+ PERSONAS</span><br/><span style="color:#475569;font-size:8pt">Equipos Globales</span></p>`,
      }),
      makeShape({
        name: 'Métrica 3',
        shapeType: 'rounded-rect',
        centerXMm: w - 42,
        centerYMm: 72,
        widthMm: 56,
        heightMm: 20,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#E2E8F0', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Texto Métrica 3',
        centerXMm: w - 42,
        centerYMm: 72,
        widthMm: 50,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:13pt;font-weight:700">$1.4M USD</span><br/><span style="color:#475569;font-size:8pt">Ahorro Anual</span></p>`,
      }),
      makeText({
        name: 'Resumen Ejecutivo Directivo',
        centerXMm: w / 2,
        centerYMm: 106,
        widthMm: w - 24,
        heightMm: 30,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">VISIÓN EJECUTIVA</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#334155;font-size:9.3pt;line-height:1.48">Más de 12 años dirigiendo transformación tecnológica, arquitectura empresarial a gran escala y presupuestos corporativos con enfoque en seguridad, rentabilidad y retención de talento.</span></p>',
      }),
      makeText({
        name: 'Cargos Directivos',
        centerXMm: w / 2,
        centerYMm: 174,
        widthMm: w - 24,
        heightMm: 96,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">EXPERIENCIA DIRECTIVA</span></p>` +
          '<p style="margin-top:5pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">VP de Ingeniería · Consorcio Industrial del Norte</span> <span style="color:#64748B;font-size:8.5pt">(2021 — Actualidad)</span></p>' +
          '<ul style="color:#334155;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Gestión estratégica de 45 especialistas distribuidos en 5 gerencias técnicas.</li><li>Ahorro operativo anual de $1.4M USD mediante modernización de sistemas.</li></ul>' +
          '<p style="margin-top:8pt"><span style="color:#0F172A;font-size:10pt;font-weight:700">Director de Proyectos · Grupo Metropolitano</span> <span style="color:#64748B;font-size:8.5pt">(2016 — 2021)</span></p>' +
          '<ul style="color:#334155;font-size:9pt;line-height:1.45;padding-left:12pt;margin-top:2pt"><li>Implementación de estándares ISO 27001 y gobierno de datos corporativo.</li></ul>',
      }),
      makeText({
        name: 'Educación Directivo',
        centerXMm: w / 2,
        centerYMm: 248,
        widthMm: w - 24,
        heightMm: 44,
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">POSGRADOS Y CERTIFICACIONES</span></p>` +
          '<p style="margin-top:4pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">MBA en Dirección Estratégica</span> · EGADE Business School (2018)</p>' +
          '<p style="margin-top:3pt"><span style="color:#0F172A;font-size:9.5pt;font-weight:700">Ingeniería Civil y Sistemas</span> · UNAM (2011) · PMP Certified</p>',
      })
    );
  } else if (templateId === 'id-card-cr80') {
    basePage.title = 'Credenciales CR80';
    const cardW = 85.6;
    const cardH = 53.98;
    const gap = Math.max(6, Math.min(12, (w - cardW * 2 - 16)));
    const pairW = cardW * 2 + gap;
    const frontX = (w - pairW) / 2 + cardW / 2;
    const backX = frontX + cardW + gap;
    const topY = 26 + cardH / 2;
    elements.push(
      makeText({
        name: 'Etiqueta Frente CR80',
        centerXMm: frontX,
        centerYMm: topY - cardH / 2 - 5,
        widthMm: cardW,
        heightMm: 7,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent || '#6D28D9'};font-size:8pt;font-weight:700;letter-spacing:0.06em">LADO FRONTAL · 85.6 × 53.98 mm</span></p>`,
      }),
      makeShape({
        name: 'Guía Frente CR80',
        shapeType: 'rounded-rect',
        centerXMm: frontX,
        centerYMm: topY,
        widthMm: cardW,
        heightMm: cardH,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#F5F3FF' },
        stroke: { enabled: true, color: accent || '#6D28D9', widthMm: 0.4, style: 'dashed' },
      }),
      makeText({
        name: 'Indicador Frente CR80',
        centerXMm: frontX,
        centerYMm: topY,
        widthMm: 72,
        heightMm: 22,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent || '#6D28D9'};font-size:9.5pt;font-weight:700">FRENTE CREDENCIAL</span><br/><span style="color:#64748B;font-size:7.5pt">Izquierda arriba · 85.6 × 53.98 mm</span></p>`,
      }),
      makeText({
        name: 'Etiqueta Reverso CR80',
        centerXMm: backX,
        centerYMm: topY - cardH / 2 - 5,
        widthMm: cardW,
        heightMm: 7,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#475569;font-size:8pt;font-weight:700;letter-spacing:0.06em">LADO TRASERO · 85.6 × 53.98 mm</span></p>',
      }),
      makeShape({
        name: 'Guía Reverso CR80',
        shapeType: 'rounded-rect',
        centerXMm: backX,
        centerYMm: topY,
        widthMm: cardW,
        heightMm: cardH,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#FAF9FE' },
        stroke: { enabled: true, color: '#94A3B8', widthMm: 0.4, style: 'dashed' },
      }),
      makeText({
        name: 'Indicador Reverso CR80',
        centerXMm: backX,
        centerYMm: topY,
        widthMm: 72,
        heightMm: 22,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#475569;font-size:9.5pt;font-weight:700">REVERSO CREDENCIAL</span><br/><span style="color:#64748B;font-size:7.5pt">Derecha arriba · 85.6 × 53.98 mm</span></p>',
      })
    );
  } else if (templateId === 'carta-formal') {
    basePage.title = 'Carta Formal';
    basePage.marginsMm = { top: 44, right: 22, bottom: 22, left: 22 };
    const primaryCol = accent || '#6D28D9';
    const secCol = secondary || '#4F46E5';
    const companyName = customTitle || 'SOLUCIONES INTEGRALES S.A. DE C.V.';
    const contactLineText =
      customContact || 'Av. Reforma 250, Piso 8 · Ciudad de México · contacto@empresa.com · Tel. (55) 1234 5678';
    const senderSubtitle = customRole || 'Gerencia General · Soluciones Integrales';
    elements.push(
      makeShape({
        name: 'Banda Membrete',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 6,
        widthMm: w,
        heightMm: 12,
        fill: { type: 'linear', color: primaryCol, secondaryColor: secCol, angle: 90 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Membrete Remitente',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 44,
        heightMm: 22,
        html:
          `<p><span style="color:#1E1B4B;font-size:15pt;font-weight:700">${companyName}</span></p>` +
          `<p><span style="color:#64748B;font-size:9.5pt">${contactLineText}</span></p>`,
      }),
      makeShape({
        name: 'Línea Membrete',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 39,
        widthMm: w - 44,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.6, style: 'solid' },
      })
    );
    basePage.documentContent = {
      enabled: true,
      html:
        '<p style="text-align:right;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#475569;margin-bottom:16pt;">Ciudad de México, a 15 de diciembre de 2026</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;margin-bottom:14pt;"><strong>Lic. Carlos Ramírez Navarro</strong><br/>Director de Operaciones<br/>Corporativo del Valle<br/>Presente.</p>' +
        `<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:${primaryCol};margin-bottom:14pt;"><strong>Asunto:</strong> Propuesta de colaboración y calendario de entregas 2027</p>` +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;">Estimado Lic. Ramírez:</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;text-align:justify;">Por medio de la presente le envío un cordial saludo y, a la vez, someto a su amable consideración la propuesta formal de colaboración para el primer trimestre del próximo año, incluyendo los entregables técnicos y el cronograma de seguimiento semanal.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;text-align:justify;">Nuestro equipo se encuentra en total disposición para agendar una reunión de revisión en el horario que resulte más conveniente para su agenda y resolver cualquier ajuste operativo necesario.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:26pt;">Agradezco de antemano su atención y reitero mi más alta consideración.</p>' +
        `<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;">Atentamente,<br/><br/><strong>Ing. Valeria Torres Medina</strong><br/><span style="color:#64748B;font-size:10.5pt;">${senderSubtitle}</span></p>`,
    };
  } else if (templateId === 'carta-recomendacion') {
    basePage.title = 'Carta de Recomendación';
    basePage.marginsMm = { top: 42, right: 24, bottom: 24, left: 24 };
    const primaryCol = accent || '#6D28D9';
    const headerBar = secondary || '#1E1B4B';
    const headingText = customTitle || 'CARTA DE RECOMENDACIÓN';
    const subHeading = customRole || 'REFERENCIA PROFESIONAL Y DE DESEMPEÑO';
    elements.push(
      makeShape({
        name: 'Acento Superior',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 5,
        widthMm: w,
        heightMm: 10,
        fill: { type: 'solid', color: headerBar },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Carta Recomendación',
        centerXMm: w / 2,
        centerYMm: 24,
        widthMm: w - 48,
        heightMm: 22,
        html:
          `<p style="text-align:center"><span style="color:#1E1B4B;font-size:16pt;font-weight:700;letter-spacing:1.5px">${headingText}</span></p>` +
          `<p style="text-align:center"><span style="color:${primaryCol};font-size:10pt;font-weight:600">${subHeading}</span></p>`,
      }),
      makeShape({
        name: 'Divisor Recomendación',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 36,
        widthMm: w - 48,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.5, style: 'solid' },
      })
    );
    basePage.documentContent = {
      enabled: true,
      html:
        '<p style="text-align:right;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#475569;margin-bottom:18pt;">15 de diciembre de 2026</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:12pt;color:#0F172A;font-weight:700;margin-bottom:14pt;">A QUIEN CORRESPONDA:</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.65;margin-bottom:12pt;text-align:justify;">Por medio de la presente hago constar que conozco ampliamente a <strong>[Nombre completo del candidato]</strong>, quien colaboró bajo mi supervisión directa en <strong>[Nombre de la empresa o institución]</strong> desempeñando el cargo de <strong>[Puesto desempeñado]</strong> durante el periodo comprendido entre [Fecha de inicio] y [Fecha de término].</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.65;margin-bottom:12pt;text-align:justify;">Durante su trayectoria con nosotros demostró en todo momento un alto sentido de responsabilidad, ética profesional, puntualidad y capacidad resolutiva frente a proyectos exigentes, manteniendo una comunicación respetuosa y efectiva con su equipo.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.65;margin-bottom:14pt;text-align:justify;">Por lo anterior, no tengo inconveniente alguno en recomendarle ampliamente para cualquier responsabilidad profesional o académica que decida emprender, seguro de que cumplirá con excelencia las metas encomendadas.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.65;margin-bottom:28pt;">Se extiende la presente a petición de la persona interesada para los fines que estime convenientes.</p>' +
        `<p style="text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;">Atentamente,<br/><br/>______________________________<br/><strong>[Nombre de quien recomienda]</strong><br/><span style="color:#64748B;font-size:10.5pt;">${customContact || '[Cargo] · [Teléfono / Correo]'}</span></p>`,
    };
  } else if (templateId === 'cotizacion-servicio') {
    basePage.title = 'Cotización';
    const primaryCol = accent || '#6D28D9';
    const bannerStart = secondary || '#1E1B4B';
    const titleText = customTitle || 'COTIZACIÓN DE SERVICIOS';
    const folioText = customRole || 'Folio: COT-2026-014 · Fecha: 15/12/2026 · Vigencia: 15 días';
    const clientContact =
      customContact || 'Atención: Lic. Sofía Herrera · compras@cliente.com · Tel. (55) 9876 5432';
    elements.push(
      makeShape({
        name: 'Cabecera Cotización',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 28,
        heightMm: 28,
        cornerRadiusMm: 4,
        fill: { type: 'linear', color: bannerStart, secondaryColor: primaryCol, angle: 120 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título y Folio',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 38,
        heightMm: 20,
        verticalAlign: 'middle',
        html:
          `<p><span style="color:#FFFFFF;font-size:18pt;font-weight:700">${titleText}</span></p>` +
          `<p><span style="color:#E2E8F0;font-size:10pt">${folioText}</span></p>`,
      }),
      makeShape({
        name: 'Caja Datos Cliente',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 60,
        widthMm: w - 28,
        heightMm: 28,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Datos Cliente',
        centerXMm: w / 2,
        centerYMm: 60,
        widthMm: w - 36,
        heightMm: 22,
        verticalAlign: 'middle',
        html:
          `<p><span style="color:${primaryCol};font-size:9.5pt;font-weight:700">PREPARADA PARA:</span></p>` +
          `<p><span style="color:#0F172A;font-size:11pt;font-weight:700">Comercializadora Regional S.A.</span><br/><span style="color:#475569;font-size:9.5pt">${clientContact}</span></p>`,
      }),
      makeText({
        name: 'Tabla Conceptos',
        centerXMm: w / 2,
        centerYMm: 152,
        widthMm: w - 28,
        heightMm: 140,
        html:
          '<table style="border-collapse:collapse;width:100%;font-size:10pt;">' +
          `<thead><tr style="background-color:#F1F5F9;color:#0F172A;"><th style="border:1px solid #CBD5E1;padding:6px;text-align:left;">Concepto / Descripción</th><th style="border:1px solid #CBD5E1;padding:6px;text-align:center;width:14%;">Cant.</th><th style="border:1px solid #CBD5E1;padding:6px;text-align:right;width:20%;">P. Unitario</th><th style="border:1px solid #CBD5E1;padding:6px;text-align:right;width:20%;">Importe</th></tr></thead>` +
          '<tbody>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Diseño e impresión de papelería corporativa (1,000 pzas)</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">1</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$4,200.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$4,200.00</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Tarjetas de presentación laminado mate (500 pzas)</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">2</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$850.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$1,700.00</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Maquetación de catálogo digital e impreso</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">1</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$2,600.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$2,600.00</td></tr>' +
          '</tbody></table>' +
          `<p style="text-align:right;margin-top:14pt;font-size:10.5pt;color:#334155;">Subtotal: <strong>$8,500.00</strong><br/>IVA (16%): <strong>$1,360.00</strong><br/><span style="color:${primaryCol};font-size:13pt;font-weight:700;">TOTAL: $9,860.00 MXN</span></p>` +
          '<p style="margin-top:16pt;font-size:9.5pt;color:#64748B;"><strong>Condiciones:</strong> 50% de anticipo al autorizar la orden y 50% contra entrega. Tiempo estimado de producción: 5 días hábiles.</p>',
      })
    );
  } else if (templateId === 'flyer-evento') {
    basePage.title = 'Flyer Promocional';
    const primaryCol = accent || '#6D28D9';
    const secCol = secondary || '#EC4899';
    const titleText = customTitle || 'GRAN FERIA DE DISEÑO E IMPRESIÓN';
    const subText = customRole || 'Talleres en vivo, muestras de papel y promociones exclusivas';
    const contactText =
      customContact || 'Centro Cultural Metropolitano · Av. Central #410 · www.evento.com';
    elements.push(
      makeShape({
        name: 'Fondo Flyer Superior',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: w - 20,
        heightMm: 120,
        cornerRadiusMm: 6,
        fill: { type: 'linear', color: primaryCol, secondaryColor: secCol, angle: 135 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Titular Flyer',
        centerXMm: w / 2,
        centerYMm: 70,
        widthMm: w - 40,
        heightMm: 90,
        verticalAlign: 'middle',
        html:
          '<p style="text-align:center"><span style="color:#FDE68A;font-size:11pt;font-weight:700;letter-spacing:2px">EDICIÓN ESPECIAL · CUPOS LIMITADOS</span></p>' +
          `<p style="text-align:center"><span style="color:#FFFFFF;font-size:31pt;font-weight:700;line-height:1.1">${titleText}</span></p>` +
          `<p style="text-align:center;margin-top:8pt"><span style="color:#F5F3FF;font-size:13pt">${subText}</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta Beneficio 1',
        shapeType: 'rounded-rect',
        centerXMm: 44,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 1',
        centerXMm: 44,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:14pt;font-weight:700">20% OFF</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">En impresiones de gran formato</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta Beneficio 2',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 2',
        centerXMm: w / 2,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:14pt;font-weight:700">TALLERES</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">Demostraciones prácticas todo el día</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta Beneficio 3',
        shapeType: 'rounded-rect',
        centerXMm: w - 44,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 3',
        centerXMm: w - 44,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:14pt;font-weight:700">ENTRADA</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">Acceso libre con registro previo</span></p>`,
      }),
      makeShape({
        name: 'Pie CTA Flyer',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 244,
        widthMm: w - 20,
        heightMm: 56,
        cornerRadiusMm: 5,
        fill: { type: 'solid', color: '#0F172A' },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Fecha y Ubicación Flyer',
        centerXMm: w / 2,
        centerYMm: 244,
        widthMm: w - 36,
        heightMm: 44,
        verticalAlign: 'middle',
        html:
          '<p style="text-align:center"><span style="color:#FFFFFF;font-size:16pt;font-weight:700">Sábado 20 de Marzo · 10:00 a 19:00 hrs</span></p>' +
          `<p style="text-align:center"><span style="color:#CBD5E1;font-size:11pt">${contactText}</span></p>`,
      })
    );
  } else if (templateId === 'portada-informe') {
    basePage.title = 'Portada de Informe';
    const primaryCol = accent || '#6D28D9';
    const secCol = secondary || '#1E1B4B';
    const titleText = customTitle || 'INFORME ANUAL DE RESULTADOS Y ESTRATEGIA';
    const subText =
      customRole || 'Análisis de desempeño operativo, metas cumplidas y plan de crecimiento para el próximo ciclo.';
    const authorText = customContact || 'Elaborado por: Dirección de Planeación';
    elements.push(
      makeShape({
        name: 'Barra Lateral Portada',
        shapeType: 'rect',
        centerXMm: 10,
        centerYMm: h / 2,
        widthMm: 20,
        heightMm: h,
        fill: { type: 'linear', color: primaryCol, secondaryColor: secCol, angle: 180 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Bloque Decorativo Portada',
        shapeType: 'rounded-rect',
        centerXMm: w - 38,
        centerYMm: 44,
        widthMm: 52,
        heightMm: 52,
        cornerRadiusMm: 8,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.6, style: 'solid' },
      }),
      makeText({
        name: 'Etiqueta Portada',
        centerXMm: 112,
        centerYMm: 84,
        widthMm: 145,
        heightMm: 16,
        html: `<p><span style="color:${primaryCol};font-size:12pt;font-weight:700;letter-spacing:2px">REPORTE EJECUTIVO · 2026</span></p>`,
      }),
      makeText({
        name: 'Título Portada',
        centerXMm: 112,
        centerYMm: 132,
        widthMm: 145,
        heightMm: 75,
        html:
          `<p><span style="color:#0F172A;font-size:31pt;font-weight:700;line-height:1.15">${titleText}</span></p>` +
          `<p style="margin-top:10pt"><span style="color:#475569;font-size:13pt;line-height:1.4">${subText}</span></p>`,
      }),
      makeShape({
        name: 'Caja Autoría Portada',
        shapeType: 'rounded-rect',
        centerXMm: 112,
        centerYMm: 252,
        widthMm: 145,
        heightMm: 36,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Ficha Autoría',
        centerXMm: 112,
        centerYMm: 252,
        widthMm: 135,
        heightMm: 28,
        verticalAlign: 'middle',
        html:
          `<p><span style="color:#0F172A;font-size:11pt;font-weight:700">${authorText}</span></p>` +
          '<p><span style="color:#64748B;font-size:10pt">Edición 2026 · Documento ejecutivo</span></p>',
      })
    );
  } else if (templateId === 'cv-clasico-banda') {
    basePage.title = 'CV Clásico Banda Azul';
    const previewData: CvQuestionnaireData = {
      ...DEFAULT_CV_QUESTIONNAIRE,
      fullName: customTitle || DEFAULT_CV_QUESTIONNAIRE.fullName,
      roleTitle: '',
      email: '',
      phone: customContact || DEFAULT_CV_QUESTIONNAIRE.phone,
    };
    elements.push(
      ...buildClassicBandCvElements({
        widthMm: w,
        heightMm: h,
        primaryColor: accent || '#0D67AC',
        data: previewData,
      })
    );
  } else if (templateId === 'foto-identidad') {
    basePage.title = 'Foto de Identidad (Frente y Reverso)';
    const primaryCol = accent || '#1D4ED8';
    const cardW = 85.6;
    const cardH = 53.98;
    const gap = Math.max(6, Math.min(12, w - cardW * 2 - 16));
    const pairW = cardW * 2 + gap;
    const frontX = (w - pairW) / 2 + cardW / 2;
    const backX = frontX + cardW + gap;
    const topY = 26 + cardH / 2;
    elements.push(
      makeText({
        name: 'Etiqueta Frente ID',
        centerXMm: frontX,
        centerYMm: topY - cardH / 2 - 5,
        widthMm: cardW,
        heightMm: 7,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:8pt;font-weight:700;letter-spacing:0.06em">LADO FRONTAL · 85.6 × 53.98 mm</span></p>`,
      }),
      makeShape({
        name: 'Marco Frente ID',
        shapeType: 'rounded-rect',
        centerXMm: frontX,
        centerYMm: topY,
        widthMm: cardW,
        heightMm: cardH,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#F1F5F9' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.45, style: 'dashed' },
      }),
      makeText({
        name: 'Texto Frente ID',
        centerXMm: frontX,
        centerYMm: topY,
        widthMm: 74,
        heightMm: 26,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${primaryCol};font-size:9.5pt;font-weight:700">FRENTE</span><br/><span style="color:#475569;font-size:7.6pt">Lado frontal · Izquierda arriba</span></p>`,
      }),
      makeText({
        name: 'Etiqueta Reverso ID',
        centerXMm: backX,
        centerYMm: topY - cardH / 2 - 5,
        widthMm: cardW,
        heightMm: 7,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#334155;font-size:8pt;font-weight:700;letter-spacing:0.06em">LADO TRASERO · 85.6 × 53.98 mm</span></p>',
      }),
      makeShape({
        name: 'Marco Reverso ID',
        shapeType: 'rounded-rect',
        centerXMm: backX,
        centerYMm: topY,
        widthMm: cardW,
        heightMm: cardH,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#F1F5F9' },
        stroke: { enabled: true, color: '#64748B', widthMm: 0.45, style: 'dashed' },
      }),
      makeText({
        name: 'Texto Reverso ID',
        centerXMm: backX,
        centerYMm: topY,
        widthMm: 74,
        heightMm: 26,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#334155;font-size:9.5pt;font-weight:700">REVERSO</span><br/><span style="color:#475569;font-size:7.6pt">Lado trasero · Derecha arriba</span></p>',
      })
    );
  } else if (templateId === 'carta-renuncia') {
    basePage.title = 'Carta de Renuncia';
    basePage.marginsMm = { top: 36, right: 24, bottom: 24, left: 24 };
    const primaryCol = accent || '#1E293B';
    elements.push(
      makeShape({
        name: 'Banda Superior Renuncia',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 4,
        widthMm: w,
        heightMm: 8,
        fill: { type: 'solid', color: primaryCol },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Renuncia',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: w - 48,
        heightMm: 16,
        html: `<p><span style="color:${primaryCol};font-size:15pt;font-weight:700;letter-spacing:1px">${customTitle || 'CARTA DE RENUNCIA VOLUNTARIA'}</span></p>`,
      })
    );
    basePage.documentContent = {
      enabled: true,
      html:
        '<p style="text-align:right;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#475569;margin-bottom:16pt;">Ciudad, a ___ de __________ de 2026</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;margin-bottom:14pt;"><strong>Atención: [Nombre del Director / RR.HH.]</strong><br/>[Nombre de la Empresa]<br/>Presente.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:12pt;text-align:justify;">Por medio de la presente le comunico de manera formal mi decisión de presentar mi <strong>renuncia voluntaria</strong> al cargo de <strong>[Puesto actual]</strong>, la cual tendrá efecto a partir del día <strong>[Último día laboral]</strong>.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:12pt;text-align:justify;">Agradezco sinceramente la oportunidad, la confianza brindada y el aprendizaje obtenido durante el tiempo que formé parte de esta organización. Durante este periodo de transición, quedo a entera disposición para entregar mis responsabilidades de forma ordenada.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:32pt;">Sin más por el momento, les deseo el mayor de los éxitos en sus proyectos futuros.</p>' +
        '<p style="text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#0F172A;line-height:1.5;">Atentamente,<br/><br/>______________________________<br/><strong>[Nombre completo del empleado]</strong><br/><span style="color:#64748B;font-size:10pt;">Documento: [Número] · Tel.: [Teléfono]</span></p>',
    };
  } else if (templateId === 'acta-reunion') {
    basePage.title = 'Acta de Reunión';
    const primaryCol = accent || '#0F766E';
    elements.push(
      makeShape({
        name: 'Cabecera Acta',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 28,
        heightMm: 26,
        cornerRadiusMm: 4,
        fill: { type: 'linear', color: primaryCol, secondaryColor: '#0F172A', angle: 120 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Acta',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 38,
        heightMm: 18,
        verticalAlign: 'middle',
        html: `<p><span style="color:#FFFFFF;font-size:17pt;font-weight:700">${customTitle || 'ACTA / MINUTA DE REUNIÓN'}</span></p><p><span style="color:#CCFBF1;font-size:9.5pt">${customRole || 'Fecha: ___/___/2026 · Hora: __:__ · Lugar / Enlace: ________'}</span></p>`,
      }),
      makeText({
        name: 'Cuerpo Acta',
        centerXMm: w / 2,
        centerYMm: 158,
        widthMm: w - 28,
        heightMm: 215,
        html:
          `<p><span style="color:${primaryCol};font-size:10pt;font-weight:700;letter-spacing:1px">1. ASISTENTES</span></p>` +
          '<p style="color:#334155;font-size:9.8pt;margin-bottom:10pt;">• [Nombre 1 — Cargo]<br/>• [Nombre 2 — Cargo]<br/>• [Nombre 3 — Cargo]</p>' +
          `<p><span style="color:${primaryCol};font-size:10pt;font-weight:700;letter-spacing:1px">2. ORDEN DEL DÍA</span></p>` +
          '<ol style="color:#334155;font-size:9.8pt;margin-bottom:12pt;"><li>Revisión de avances del periodo anterior.</li><li>Definición de prioridades y entregables clave.</li><li>Asignación de responsables y fechas límite.</li></ol>' +
          `<p><span style="color:${primaryCol};font-size:10pt;font-weight:700;letter-spacing:1px">3. ACUERDOS Y COMPROMISOS</span></p>` +
          '<table style="border-collapse:collapse;width:100%;font-size:9.5pt;margin-top:4pt;"><thead><tr style="background:#F1F5F9;"><th style="border:1px solid #CBD5E1;padding:6px;text-align:left;">Acuerdo / Acción</th><th style="border:1px solid #CBD5E1;padding:6px;width:24%;text-align:left;">Responsable</th><th style="border:1px solid #CBD5E1;padding:6px;width:18%;text-align:center;">Fecha</th></tr></thead>' +
          '<tbody><tr><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td><td style="border:1px solid #E2E8F0;padding:8px;">&nbsp;</td></tr></tbody></table>' +
          '<p style="margin-top:16pt;font-size:9.5pt;color:#475569;"><strong>Próxima reunión:</strong> ___/___/2026 a las __:__ hrs.</p>',
      })
    );
  } else if (templateId === 'recibo-pago') {
    basePage.title = 'Recibo de Pago';
    const primaryCol = accent || '#1D4ED8';
    elements.push(
      makeShape({
        name: 'Marco Recibo',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 86,
        widthMm: w - 24,
        heightMm: 124,
        cornerRadiusMm: 5,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.7, style: 'solid' },
      }),
      makeShape({
        name: 'Franja Recibo',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 38,
        widthMm: w - 24,
        heightMm: 28,
        cornerRadiusMm: 4,
        fill: { type: 'linear', color: primaryCol, secondaryColor: '#0F172A', angle: 135 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Encabezado Recibo',
        centerXMm: w / 2,
        centerYMm: 38,
        widthMm: w - 38,
        heightMm: 20,
        verticalAlign: 'middle',
        html: `<p><span style="color:#FFFFFF;font-size:17pt;font-weight:700">${customTitle || 'RECIBO DE PAGO'}</span> <span style="color:#DBEAFE;font-size:10pt">&nbsp;&nbsp;N.º 0001</span></p><p><span style="color:#E2E8F0;font-size:9pt">${customRole || 'Comprobante comercial de pago recibido'}</span></p>`,
      }),
      makeText({
        name: 'Detalle Recibo',
        centerXMm: w / 2,
        centerYMm: 98,
        widthMm: w - 40,
        heightMm: 86,
        html:
          '<p style="font-size:10.5pt;color:#0F172A;line-height:2;"><strong>Fecha:</strong> ___ / ___ / 2026 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>Monto:</strong> $ __________________</p>' +
          '<p style="font-size:10.5pt;color:#0F172A;line-height:2;"><strong>Recibí de:</strong> ________________________________________________</p>' +
          '<p style="font-size:10.5pt;color:#0F172A;line-height:2;"><strong>La suma de:</strong> ______________________________________________</p>' +
          '<p style="font-size:10.5pt;color:#0F172A;line-height:2;"><strong>Por concepto de:</strong> __________________________________________</p>' +
          '<p style="font-size:10pt;color:#475569;margin-top:6pt;"><strong>Método de pago:</strong> &nbsp;☐ Efectivo &nbsp;&nbsp;☐ Transferencia &nbsp;&nbsp;☐ Tarjeta &nbsp;&nbsp;☐ Cheque</p>' +
          '<p style="text-align:center;margin-top:26pt;font-size:9.5pt;color:#334155;">__________________________ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; __________________________<br/>Firma quien entrega &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Firma quien recibe</p>',
      })
    );
  } else if (templateId === 'diploma-moderno') {
    basePage.title = 'Diploma Moderno';
    const primaryCol = accent || '#6D28D9';
    const secCol = secondary || '#0EA5E9';
    elements.push(
      makeShape({
        name: 'Franja Izquierda Diploma',
        shapeType: 'rect',
        centerXMm: 14,
        centerYMm: h / 2,
        widthMm: 28,
        heightMm: h,
        fill: { type: 'linear', color: primaryCol, secondaryColor: secCol, angle: 180 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Marco Interior Diploma',
        shapeType: 'rounded-rect',
        centerXMm: w / 2 + 12,
        centerYMm: h / 2,
        widthMm: w - 48,
        heightMm: h - 26,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.6, style: 'solid' },
      }),
      makeText({
        name: 'Contenido Diploma',
        centerXMm: w / 2 + 12,
        centerYMm: h / 2 - 4,
        widthMm: w - 76,
        heightMm: 120,
        verticalAlign: 'middle',
        html:
          `<p style="text-align:center"><span style="color:${primaryCol};font-size:12pt;font-weight:700;letter-spacing:3px">DIPLOMA DE EXCELENCIA</span></p>` +
          `<p style="text-align:center;margin-top:10pt"><span style="color:#475569;font-size:11pt">Se otorga el presente reconocimiento a:</span></p>` +
          `<p style="text-align:center;margin-top:8pt"><span style="color:#0F172A;font-size:32pt;font-weight:700;font-family:'Times New Roman',Georgia,serif">${customTitle || 'Nombre del Participante'}</span></p>` +
          `<p style="text-align:center;margin-top:10pt"><span style="color:#334155;font-size:12pt">${customRole || 'Por su destacada participación y aprovechamiento en el programa formativo 2026.'}</span></p>` +
          '<p style="text-align:center;margin-top:26pt;font-size:10pt;color:#475569;">_______________________ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; _______________________<br/>Dirección General &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Coordinación Académica</p>',
      })
    );
  } else if (templateId === 'invitacion-evento') {
    basePage.title = 'Invitación de Evento';
    const primaryCol = accent || '#9F1239';
    const secCol = secondary || '#1E1B4B';
    elements.push(
      makeShape({
        name: 'Cabecera Invitación',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 64,
        widthMm: w - 26,
        heightMm: 96,
        cornerRadiusMm: 8,
        fill: { type: 'linear', color: secCol, secondaryColor: primaryCol, angle: 135 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Titular Invitación',
        centerXMm: w / 2,
        centerYMm: 64,
        widthMm: w - 48,
        heightMm: 74,
        verticalAlign: 'middle',
        html:
          '<p style="text-align:center"><span style="color:#FDE68A;font-size:10.5pt;font-weight:700;letter-spacing:2.5px">INVITACIÓN EXCLUSIVA</span></p>' +
          `<p style="text-align:center;margin-top:8pt"><span style="color:#FFFFFF;font-size:29pt;font-weight:700">${customTitle || 'Gala Anual 2026'}</span></p>` +
          `<p style="text-align:center;margin-top:6pt"><span style="color:#F1F5F9;font-size:12pt">${customRole || 'Un encuentro para celebrar logros y nuevas alianzas'}</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta Detalles Evento',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 186,
        widthMm: w - 36,
        heightMm: 96,
        cornerRadiusMm: 6,
        fill: { type: 'solid', color: '#FAFAFC' },
        stroke: { enabled: true, color: primaryCol, widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Detalles Invitación',
        centerXMm: w / 2,
        centerYMm: 186,
        widthMm: w - 58,
        heightMm: 74,
        verticalAlign: 'middle',
        html:
          `<p style="text-align:center"><span style="color:${primaryCol};font-size:11pt;font-weight:700;letter-spacing:1.5px">FECHA Y HORA</span><br/><span style="color:#0F172A;font-size:14pt;font-weight:600">Viernes 18 de Diciembre · 19:30 hrs</span></p>` +
          `<p style="text-align:center;margin-top:12pt"><span style="color:${primaryCol};font-size:11pt;font-weight:700;letter-spacing:1.5px">LUGAR</span><br/><span style="color:#334155;font-size:12pt">${customContact || 'Salón Panorámico · Centro de Convenciones'}</span></p>` +
          '<p style="text-align:center;margin-top:12pt"><span style="color:#64748B;font-size:9.5pt">Favor de confirmar asistencia · Código de vestimenta: Formal</span></p>',
      })
    );
  }

  basePage.elements = elements;
  return basePage;
}

export function buildProjectPagesFromStarterTemplate(
  templateId: string,
  options: {
    preset: PaperPresetId;
    orientation: PaperOrientation;
    marginMm: number;
    spacingMm: number;
    customWidthMm?: number;
    customHeightMm?: number;
  },
  customization?: TemplateCustomizationOptions
): PageDocument[] {
  const pack85Page = buildPack85TemplatePage(templateId, options, customization);
  if (pack85Page) return [pack85Page];

  const accent = customization?.accentColor?.trim() || '#6D28D9';
  const secondary = customization?.secondaryColor?.trim() || '#8B5CF6';
  const customTitle = customization?.primaryTitle?.trim()
    ? escapeTplHtml(customization.primaryTitle.trim())
    : '';
  const customRole = customization?.subtitleRole?.trim()
    ? escapeTplHtml(customization.subtitleRole.trim())
    : '';

  if (templateId === 'invitation-double') {
    const page1 = buildPageFromStarterTemplate('invitation', options, customization);
    page1.title = 'Frente (Invitación)';
    const page2 = buildPageFromStarterTemplate('blank', options, customization);
    page2.title = 'Reverso (Invitación)';
    page2.elements = [
      makeText({
        name: 'Texto Reverso',
        centerXMm: page2.widthMm / 2,
        centerYMm: page2.heightMm / 2,
        widthMm: page2.widthMm - 50,
        heightMm: 70,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent};font-size:16pt;font-weight:700">INFORMACIÓN ADICIONAL</span></p><p style="text-align:center"><span style="color:#475569;font-size:11pt">${customRole || 'Confirma asistencia antes del 15 de Octubre.'}<br/>Código de vestimenta: Formal / Etiqueta</span></p>`,
      }),
    ];
    return [page1, page2];
  }

  if (templateId === 'branding-kit') {
    const p1 = buildPageFromStarterTemplate('blank', options, customization);
    p1.title = 'Logotipo y Símbolo';
    p1.elements = [
      makeShape({
        name: 'Símbolo Logo',
        shapeType: 'circle',
        centerXMm: p1.widthMm / 2,
        centerYMm: p1.heightMm / 2 - 20,
        widthMm: 50,
        heightMm: 50,
        fill: {
          type: 'linear',
          color: accent,
          secondaryColor: secondary,
          angle: 135,
        },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Nombre de Marca',
        centerXMm: p1.widthMm / 2,
        centerYMm: p1.heightMm / 2 + 25,
        widthMm: 140,
        heightMm: 20,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:#1E1B4B;font-size:24pt;font-weight:700;letter-spacing:3px">${customTitle || 'layCO BRAND'}</span></p>`,
      }),
    ];

    const p2 = buildPageFromStarterTemplate('label-tag', options, customization);
    p2.title = 'Tarjetas de Presentación (Kit)';
    const p3 = buildPageFromStarterTemplate('todo-list', options, customization);
    p3.title = 'Hoja Membretada (Kit)';
    return [p1, p2, p3];
  }

  if (templateId === 'certificate') {
    const p = buildPageFromStarterTemplate('blank', options, customization);
    p.title = 'Diploma de Reconocimiento';
    p.elements = [
      makeShape({
        name: 'Marco Diploma',
        shapeType: 'rounded-rect',
        centerXMm: p.widthMm / 2,
        centerYMm: p.heightMm / 2,
        widthMm: p.widthMm - 20,
        heightMm: p.heightMm - 20,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FAFAFC' },
        stroke: { enabled: true, color: accent, widthMm: 1.2, style: 'solid' },
      }),
      makeText({
        name: 'Texto Diploma',
        centerXMm: p.widthMm / 2,
        centerYMm: p.heightMm / 2,
        widthMm: p.widthMm - 50,
        heightMm: 100,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent};font-size:14pt;font-weight:600;letter-spacing:1.4px">CERTIFICADO DE RECONOCIMIENTO</span></p><p style="text-align:center;margin-top:6pt"><span style="color:#0F172A;font-size:26pt;font-weight:700">${customTitle || 'Otorgado a [Nombre]'}</span></p><p style="text-align:center;margin-top:6pt"><span style="color:#475569;font-size:11pt">${customRole || 'Por su destacada trayectoria y excelencia profesional'}</span></p>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'business-card') {
    const p = buildPageFromStarterTemplate('grid-6x1', options, customization);
    p.title = 'Tarjetas de Presentación (8x)';
    return [p];
  }

  if (templateId === 'hoja-titulo') {
    const p = buildPageFromStarterTemplate('blank', options, customization);
    p.title = 'Documento con Título';
    const w = p.widthMm;
    const m = Math.max(14, p.marginsMm.left);
    const cw = w - m * 2;
    p.elements = [
      makeShape({
        name: 'Acento Superior',
        shapeType: 'rect',
        centerXMm: m + 16,
        centerYMm: 20,
        widthMm: 32,
        heightMm: 2.2,
        fill: { type: 'solid', color: accent },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Principal',
        centerXMm: w / 2,
        centerYMm: 34,
        widthMm: cw,
        heightMm: 22,
        html: `<p><span style="color:#0F172A;font-size:24pt;font-weight:800">${customTitle || 'Título del documento'}</span></p><p style="margin-top:4pt"><span style="color:#64748B;font-size:11pt">${customRole || 'Subtítulo breve, autor o fecha · 2026'}</span></p>`,
      }),
      makeShape({
        name: 'Línea divisoria',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 49,
        widthMm: cw,
        heightMm: 2,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Sección 1',
        centerXMm: w / 2,
        centerYMm: 92,
        widthMm: cw,
        heightMm: 72,
        html: `<p><span style="color:${accent};font-size:11pt;font-weight:700;letter-spacing:0.6px">01 · CONTEXTO E INTRODUCCIÓN</span></p><p style="margin-top:6pt"><span style="color:#334155;font-size:10.5pt;line-height:1.6">Redacta aquí el objetivo principal del documento. Puedes seleccionar cualquier párrafo y hacer clic derecho para dejar un comentario o pedirle opinión al asistente IA.</span></p>`,
      }),
      makeText({
        name: 'Sección 2',
        centerXMm: w / 2,
        centerYMm: 162,
        widthMm: cw,
        heightMm: 56,
        html: `<p><span style="color:${accent};font-size:11pt;font-weight:700;letter-spacing:0.6px">02 · PUNTOS CLAVE</span></p><ul style="color:#334155;font-size:10pt;line-height:1.7;padding-left:14pt;margin-top:5pt"><li>Idea o entregable principal.</li><li>Siguiente paso con fecha objetivo.</li><li>Recursos o referencias asociadas.</li></ul>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'lista-estructurada') {
    const p = buildPageFromStarterTemplate('blank', options, customization);
    p.title = 'Lista Estructurada';
    const w = p.widthMm;
    const m = Math.max(14, p.marginsMm.left);
    const cw = w - m * 2;
    p.elements = [
      makeShape({
        name: 'Cabecera Lista',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: cw,
        heightMm: 22,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: accent },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Lista',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: cw - 14,
        heightMm: 16,
        verticalAlign: 'middle',
        html: `<p><span style="color:#FFFFFF;font-size:17pt;font-weight:800">${customTitle || 'LISTA DE CONTROL'}</span></p><p><span style="color:rgba(255,255,255,0.85);font-size:9pt">${customRole || 'Fecha: ____ / ____ / 2026 · Responsable: ____________'}</span></p>`,
      }),
      makeShape({
        name: 'Bloque Prioridades',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 66,
        widthMm: cw,
        heightMm: 46,
        cornerRadiusMm: 2.5,
        fill: { type: 'solid', color: secondary },
        stroke: { enabled: true, color: accent, widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Prioridades',
        centerXMm: w / 2,
        centerYMm: 66,
        widthMm: cw - 12,
        heightMm: 38,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800">★ PRIORIDADES PRINCIPALES</span></p><p style="margin-top:5pt;line-height:1.9"><span style="color:#1E293B;font-size:10pt">☐ 1. ____________________________________________<br/>☐ 2. ____________________________________________<br/>☐ 3. ____________________________________________</span></p>`,
      }),
      makeText({
        name: 'Checklist Principal',
        centerXMm: w / 2,
        centerYMm: 152,
        widthMm: cw,
        heightMm: 112,
        html: `<p><span style="color:#0F172A;font-size:10pt;font-weight:800">TAREAS Y PENDIENTES</span></p><p style="margin-top:6pt;line-height:2.05"><span style="color:#334155;font-size:10pt">☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________<br/>☐ _______________________________________________________</span></p>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'gdd-completo') {
    const p1 = buildPageFromStarterTemplate('blank', options, customization);
    p1.title = 'GDD · Portada y Visión';
    const w = p1.widthMm;
    const h = p1.heightMm;
    const cw = w - 28;
    p1.elements = [
      makeShape({
        name: 'Marco Tech Portada',
        shapeType: 'borde-tech',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 16,
        heightMm: h - 16,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: accent, widthMm: 0.9, style: 'solid' },
      }),
      makeShape({
        name: 'Banner GDD',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 44,
        widthMm: cw,
        heightMm: 46,
        cornerRadiusMm: 3,
        fill: { type: 'linear', color: '#0F172A', secondaryColor: accent, angle: 125 },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título GDD',
        centerXMm: w / 2,
        centerYMm: 44,
        widthMm: cw - 16,
        heightMm: 36,
        verticalAlign: 'middle',
        html: `<p><span style="color:#A78BFA;font-size:8.5pt;font-weight:700;letter-spacing:2px">GAME DESIGN DOCUMENT · v1.0</span></p><p style="margin-top:4pt"><span style="color:#FFFFFF;font-size:24pt;font-weight:800">${customTitle || 'PROYECTO: NEON ECLIPSE'}</span></p><p style="margin-top:3pt"><span style="color:#E2E8F0;font-size:10pt">${customRole || 'Género: Acción / Aventura · Plataforma: PC / Consola · Motor: Unity / Unreal'}</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta High Concept',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 96,
        widthMm: cw,
        heightMm: 38,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'High Concept',
        centerXMm: w / 2,
        centerYMm: 96,
        widthMm: cw - 12,
        heightMm: 30,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800;letter-spacing:1px">01 · ELEVATOR PITCH / HIGH CONCEPT</span></p><p style="margin-top:4pt"><span style="color:#334155;font-size:9.5pt;line-height:1.5">Resume en 2 o 3 líneas qué hace único al juego, cuál es la fantasía del jugador y el conflicto principal del mundo.</span></p>`,
      }),
      makeShape({
        name: 'Columna Pilares',
        shapeType: 'rounded-rect',
        centerXMm: 14 + cw * 0.24,
        centerYMm: 158,
        widthMm: cw * 0.48,
        heightMm: 72,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: secondary },
        stroke: { enabled: true, color: accent, widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Pilares de Diseño',
        centerXMm: 14 + cw * 0.24,
        centerYMm: 158,
        widthMm: cw * 0.48 - 10,
        heightMm: 62,
        html: `<p><span style="color:${accent};font-size:9pt;font-weight:800">02 · PILARES DE DISEÑO</span></p><ul style="color:#1E293B;font-size:8.8pt;line-height:1.6;padding-left:12pt;margin-top:4pt"><li><b>Pilar 1:</b> Exploración con recompensa vertical.</li><li><b>Pilar 2:</b> Combate táctico ágil de riesgo/recompensa.</li><li><b>Pilar 3:</b> Narrativa ambiental sin interrumpir ritmo.</li></ul>`,
      }),
      makeShape({
        name: 'Columna Referencias',
        shapeType: 'rounded-rect',
        centerXMm: 14 + cw * 0.76,
        centerYMm: 158,
        widthMm: cw * 0.48,
        heightMm: 72,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Ficha Técnica',
        centerXMm: 14 + cw * 0.76,
        centerYMm: 158,
        widthMm: cw * 0.48 - 10,
        heightMm: 62,
        html: `<p><span style="color:#0F172A;font-size:9pt;font-weight:800">03 · FICHA DEL PROYECTO</span></p><p style="margin-top:4pt;color:#334155;font-size:8.8pt;line-height:1.65"><b>Público objetivo:</b> 16–35 años<br/><b>Duración estimada:</b> 8–12 horas<br/><b>Cámara:</b> Tercera persona<br/><b>Referencias:</b> Title A, Title B<br/><b>Equipo:</b> Diseño, Arte, Audio, Dev</p>`,
      }),
      makeText({
        name: 'Core Loop',
        centerXMm: w / 2,
        centerYMm: 230,
        widthMm: cw,
        heightMm: 52,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800;letter-spacing:1px">04 · CORE GAMEPLAY LOOP</span></p><p style="margin-top:6pt;color:#0F172A;font-size:10pt;font-weight:700;text-align:center">[ Explorar zona ]  →  [ Recolectar recursos / pistas ]  →  [ Superar reto / jefe ]  →  [ Mejorar equipo ]</p><p style="margin-top:6pt;color:#475569;font-size:8.8pt;line-height:1.5"><b>Micro-loop (30 seg):</b> Observar → Actuar → Feedback visual/sonoro.<br/><b>Macro-loop (15–30 min):</b> Desbloquear bioma → Descubrir historia → Guardar progreso.</p>`,
      }),
    ];

    const p2 = buildPageFromStarterTemplate('blank', options, customization);
    p2.title = 'GDD · Sistemas y Arte';
    p2.elements = [
      makeText({
        name: 'Cabecera P2',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: cw,
        heightMm: 14,
        html: `<p><span style="color:${accent};font-size:11pt;font-weight:800;letter-spacing:1px">MECÁNICAS, CONTROLES, ARTE Y ROADMAP</span></p>`,
      }),
      makeShape({
        name: 'Caja Mecánicas',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: cw,
        heightMm: 74,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Mecánicas',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: cw - 12,
        heightMm: 64,
        html: `<p><span style="color:#0F172A;font-size:9.5pt;font-weight:800">05 · MECÁNICAS PRINCIPALES Y CONTROLES</span></p><p style="margin-top:5pt;color:#334155;font-size:8.9pt;line-height:1.65"><b>Movimiento:</b> WASD / Stick Izquierdo · Sprint (Shift) · Esquiva (Espacio)<br/><b>Acción principal:</b> Clic Izq. / X — Ataque o interacción contextual<br/><b>Habilidad especial:</b> Q / E — Energía regenerable con combos<br/><b>Progresión:</b> Árbol de 3 ramas (Sigilo, Fuerza, Tecnología) + equipo modular.</p>`,
      }),
      makeShape({
        name: 'Caja Arte y Audio',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 152,
        widthMm: cw,
        heightMm: 62,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: accent, widthMm: 0.45, style: 'solid' },
      }),
      makeText({
        name: 'Arte y Audio',
        centerXMm: w / 2,
        centerYMm: 152,
        widthMm: cw - 12,
        heightMm: 52,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800">06 · DIRECCIÓN DE ARTE, UI Y AUDIO</span></p><p style="margin-top:5pt;color:#334155;font-size:8.9pt;line-height:1.6"><b>Estilo visual:</b> Estilizado low-poly / cel-shading con iluminación volumétrica.<br/><b>Paleta clave:</b> Sombras frías (#0F172A) + acentos neón de contraste.<br/><b>Audio:</b> Música adaptativa por tensión (exploración / combate / jefe).</p>`,
      }),
      makeText({
        name: 'Roadmap',
        centerXMm: w / 2,
        centerYMm: 226,
        widthMm: cw,
        heightMm: 56,
        html: `<p><span style="color:#0F172A;font-size:9.5pt;font-weight:800">07 · HITOS Y ROADMAP</span></p><ul style="color:#334155;font-size:9pt;line-height:1.7;padding-left:14pt;margin-top:4pt"><li><b>Fase 1 (Prototipo):</b> Controlador de personaje, física y greybox del nivel 1.</li><li><b>Fase 2 (Vertical Slice):</b> 10 min jugables con arte, UI y audio final.</li><li><b>Fase 3 (Alfa / Beta):</b> Contenido completo, balance y pruebas con usuarios.</li></ul>`,
      }),
    ];
    return [p1, p2];
  }

  if (templateId === 'character-design-sheet') {
    const p = buildPageFromStarterTemplate(
      'blank',
      { ...options, orientation: 'horizontal' },
      customization
    );
    p.title = 'Character Design Sheet';
    const w = p.widthMm;
    const h = p.heightMm;
    p.elements = [
      makeShape({
        name: 'Borde HUD Personaje',
        shapeType: 'borde-tech',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 12,
        heightMm: h - 12,
        fill: { type: 'solid', color: '#FAFAFC' },
        stroke: { enabled: true, color: accent, widthMm: 0.75, style: 'solid' },
      }),
      makeText({
        name: 'Nombre Personaje',
        centerXMm: 78,
        centerYMm: 22,
        widthMm: 128,
        heightMm: 18,
        html: `<p><span style="color:${accent};font-size:8pt;font-weight:800;letter-spacing:1.6px">CHARACTER DESIGN SHEET</span></p><p><span style="color:#0F172A;font-size:20pt;font-weight:800">${customTitle || 'LYRA VANCE'}</span></p>`,
      }),
      makeShape({
        name: 'Marco Retrato / Pose Principal',
        shapeType: 'cuadro-redondeado',
        centerXMm: 62,
        centerYMm: 102,
        widthMm: 96,
        heightMm: 132,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F1F5F9' },
        stroke: { enabled: true, color: accent, widthMm: 0.65, style: 'dashed' },
      }),
      makeText({
        name: 'Etiqueta Pose',
        centerXMm: 62,
        centerYMm: 176,
        widthMm: 96,
        heightMm: 10,
        html: `<p style="text-align:center"><span style="color:#64748B;font-size:7.8pt;font-weight:700">VISTA FRONTAL / ARTE PRINCIPAL (ARRASTRA IMAGEN)</span></p>`,
      }),
      makeShape({
        name: 'Turnaround / Expresiones',
        shapeType: 'cuadro-rect',
        centerXMm: 162,
        centerYMm: 62,
        widthMm: 86,
        heightMm: 52,
        fill: { type: 'solid', color: '#F1F5F9' },
        stroke: { enabled: true, color: '#94A3B8', widthMm: 0.45, style: 'dashed' },
      }),
      makeText({
        name: 'Etiqueta Turnaround',
        centerXMm: 162,
        centerYMm: 93,
        widthMm: 86,
        heightMm: 8,
        html: `<p style="text-align:center"><span style="color:#64748B;font-size:7.5pt;font-weight:700">ESCALA / PERFIL / EXPRESIONES</span></p>`,
      }),
      // Color palette swatches
      ...[accent, '#0F172A', '#38BDF8', '#F59E0B', '#E2E8F0'].map((hex, i) =>
        makeShape({
          name: `Color ${i + 1}`,
          shapeType: 'circle',
          centerXMm: 130 + i * 16,
          centerYMm: 112,
          widthMm: 11,
          heightMm: 11,
          fill: { type: 'solid', color: hex },
          stroke: { enabled: true, color: '#94A3B8', widthMm: 0.3, style: 'solid' },
        })
      ),
      makeText({
        name: 'Etiqueta Paleta',
        centerXMm: 162,
        centerYMm: 102,
        widthMm: 84,
        heightMm: 7,
        html: `<p><span style="color:#0F172A;font-size:8pt;font-weight:800">PALETA CROMÁTICA</span></p>`,
      }),
      makeShape({
        name: 'Tarjeta Biografía',
        shapeType: 'rounded-rect',
        centerXMm: 162,
        centerYMm: 152,
        widthMm: 86,
        heightMm: 56,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: '#FFFFFF' },
        stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Biografía y Personalidad',
        centerXMm: 162,
        centerYMm: 152,
        widthMm: 78,
        heightMm: 48,
        html: `<p><span style="color:${accent};font-size:8.5pt;font-weight:800">ROL Y PERSONALIDAD</span></p><p style="margin-top:3pt;color:#334155;font-size:8pt;line-height:1.5"><b>Arquetipo:</b> ${customRole || 'Exploradora / Estratega'}<br/><b>Edad / Altura:</b> 24 años · 1.68 m<br/><b>Rasgos:</b> Observadora, leal, impulsiva bajo presión.<br/><b>Historia breve:</b> Creció entre ruinas antiguas buscando el mapa perdido.</p>`,
      }),
      makeShape({
        name: 'Tarjeta Stats',
        shapeType: 'rounded-rect',
        centerXMm: 248,
        centerYMm: 108,
        widthMm: 68,
        heightMm: 142,
        cornerRadiusMm: 2,
        fill: { type: 'solid', color: secondary },
        stroke: { enabled: true, color: accent, widthMm: 0.45, style: 'solid' },
      }),
      makeText({
        name: 'Stats y Equipo',
        centerXMm: 248,
        centerYMm: 108,
        widthMm: 60,
        heightMm: 130,
        html: `<p><span style="color:${accent};font-size:8.5pt;font-weight:800">ATRIBUTOS</span></p><p style="margin-top:4pt;color:#0F172A;font-size:8pt;line-height:1.75"><b>FUERZA</b> · ██████░░░░ 6<br/><b>AGILIDAD</b> · █████████░ 9<br/><b>MAGIA / TEC</b> · ███████░░░ 7<br/><b>DEFENSA</b> · █████░░░░░ 5<br/><b>CARISMA</b> · ████████░░ 8</p><p style="margin-top:10pt"><span style="color:${accent};font-size:8.5pt;font-weight:800">HABILIDADES</span></p><ul style="color:#1E293B;font-size:7.8pt;line-height:1.55;padding-left:10pt;margin-top:3pt"><li>Salto de gancho</li><li>Visión táctica</li><li>Pulso de energía</li></ul><p style="margin-top:10pt"><span style="color:${accent};font-size:8.5pt;font-weight:800">EQUIPO / PROPS</span></p><p style="margin-top:3pt;color:#334155;font-size:7.8pt;line-height:1.5">Brújula rúnica, capa modular, guantelete de plasma.</p>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'tech-spec-rfc') {
    const p = buildPageFromStarterTemplate('blank', options, customization);
    p.title = 'Tech Spec / RFC';
    const w = p.widthMm;
    const cw = w - 28;
    p.elements = [
      makeShape({
        name: 'Barra Estado RFC',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: cw,
        heightMm: 24,
        cornerRadiusMm: 2.5,
        fill: { type: 'solid', color: '#0F172A' },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título RFC',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: cw - 12,
        heightMm: 18,
        verticalAlign: 'middle',
        html: `<p><span style="color:#A78BFA;font-size:7.8pt;font-weight:700;letter-spacing:1.4px">RFC-012 · ESTADO: BORRADOR · AUTOR: EQUIPO DEV</span></p><p><span style="color:#FFFFFF;font-size:15pt;font-weight:800">${customTitle || 'Especificación Técnica de Arquitectura'}</span></p>`,
      }),
      makeText({
        name: 'Resumen y Contexto',
        centerXMm: w / 2,
        centerYMm: 62,
        widthMm: cw,
        heightMm: 34,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800">1. CONTEXTO Y OBJETIVO</span></p><p style="margin-top:4pt;color:#334155;font-size:9.2pt;line-height:1.5">Describe el problema técnico actual, las métricas de éxito esperadas y el alcance explícito (qué entra y qué queda fuera de esta fase).</p>`,
      }),
      makeShape({
        name: 'Contenedor Diagrama',
        shapeType: 'group-box',
        centerXMm: w / 2,
        centerYMm: 112,
        widthMm: cw,
        heightMm: 52,
        fill: { type: 'solid', color: '#F8FAFC' },
        stroke: { enabled: true, color: accent, widthMm: 0.5, style: 'dashed' },
      }),
      makeText({
        name: 'Label Diagrama',
        centerXMm: w / 2,
        centerYMm: 112,
        widthMm: cw - 16,
        heightMm: 36,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent};font-size:9pt;font-weight:800">2. DIAGRAMA DE ARQUITECTURA</span></p><p style="text-align:center;margin-top:6pt;color:#475569;font-size:9pt">[ Cliente Web / Desktop ]  ⇄  [ API Gateway ]  ⇄  [ Servicios Core ]  ⇄  [ Persistencia ]</p>`,
      }),
      makeText({
        name: 'Contrato API y Riesgos',
        centerXMm: w / 2,
        centerYMm: 186,
        widthMm: cw,
        heightMm: 78,
        html: `<p><span style="color:${accent};font-size:9.5pt;font-weight:800">3. CONTRATO DE INTERFACES Y SEGURIDAD</span></p><p style="margin-top:4pt;color:#334155;font-size:8.8pt;line-height:1.6">• <b>POST /api/resource</b> — Validación estricta de entrada y autenticación.<br/>• <b>GET /api/resource/:id</b> — Paginación y caché de lectura.<br/>• <b>Observabilidad:</b> Logs estructurados, trazas y alertas de latencia p95.</p><p style="margin-top:10pt"><span style="color:${accent};font-size:9.5pt;font-weight:800">4. RIESGOS Y PLAN DE DESPLIEGUE</span></p><p style="margin-top:4pt;color:#334155;font-size:8.8pt;line-height:1.6">Despliegue gradual (canary 10% → 50% → 100%) con rollback automático si la tasa de error supera 1%.</p>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'moodboard-visual') {
    const p = buildPageFromStarterTemplate(
      'blank',
      { ...options, orientation: 'horizontal' },
      customization
    );
    p.title = 'Moodboard Visual';
    const w = p.widthMm;
    const h = p.heightMm;
    p.elements = [
      makeText({
        name: 'Título Moodboard',
        centerXMm: 78,
        centerYMm: 22,
        widthMm: 120,
        heightMm: 16,
        html: `<p><span style="color:${accent};font-size:8pt;font-weight:800;letter-spacing:2px">MOODBOARD · DIRECCIÓN CREATIVA</span></p><p><span style="color:#0F172A;font-size:19pt;font-weight:800">${customTitle || 'Concepto Visual 2026'}</span></p>`,
      }),
      makeShape({
        name: 'Foto Principal',
        shapeType: 'cuadro-redondeado',
        centerXMm: 78,
        centerYMm: 108,
        widthMm: 120,
        heightMm: 132,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#E2E8F0' },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Foto Secundaria 1',
        shapeType: 'cuadro-redondeado',
        centerXMm: 184,
        centerYMm: 72,
        widthMm: 76,
        heightMm: 60,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#F1F5F9' },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Foto Secundaria 2',
        shapeType: 'cuadro-redondeado',
        centerXMm: 256,
        centerYMm: 72,
        widthMm: 54,
        heightMm: 60,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#E2E8F0' },
        stroke: { enabled: false, color: '', widthMm: 0, style: 'solid' },
      }),
      ...[accent, secondary, '#0F172A', '#64748B', '#F8FAFC'].map((hex, i) =>
        makeShape({
          name: `Muestra ${i + 1}`,
          shapeType: 'rounded-rect',
          centerXMm: 162 + i * 28,
          centerYMm: 128,
          widthMm: 24,
          heightMm: 32,
          cornerRadiusMm: 2.5,
          fill: { type: 'solid', color: hex },
          stroke: { enabled: true, color: '#CBD5E1', widthMm: 0.3, style: 'solid' },
        })
      ),
      makeText({
        name: 'Notas Tipografía',
        centerXMm: 215,
        centerYMm: 168,
        widthMm: 136,
        heightMm: 28,
        html: `<p><span style="color:${accent};font-size:8.5pt;font-weight:800;letter-spacing:1.2px">TIPOGRAFÍA Y TEXTURAS</span></p><p style="margin-top:3pt;color:#334155;font-size:9pt">${customRole || 'Titulares: Montserrat / Playfair Display · Cuerpo: Inter · Acabado mate editorial.'}</p>`,
      }),
    ];
    return [p];
  }

  if (templateId === 'poster-editorial') {
    const p = buildPageFromStarterTemplate('blank', options, customization);
    p.title = 'Póster Editorial';
    const w = p.widthMm;
    const h = p.heightMm;
    p.elements = [
      makeShape({
        name: 'Marco Editorial',
        shapeType: 'borde-editorial',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 22,
        heightMm: h - 22,
        fill: { type: 'solid', color: '#FAF9FE' },
        stroke: { enabled: true, color: '#0F172A', widthMm: 0.9, style: 'solid' },
      }),
      makeText({
        name: 'Titular Póster',
        centerXMm: w / 2,
        centerYMm: 54,
        widthMm: w - 40,
        heightMm: 48,
        html: `<p style="text-align:center"><span style="color:${accent};font-size:9.5pt;font-weight:700;letter-spacing:3px">EDICIÓN ESPECIAL · 2026</span></p><p style="text-align:center;margin-top:6pt"><span style="color:#0F172A;font-size:36pt;font-weight:900;line-height:1.05">${customTitle || 'DISEÑO VIVO'}</span></p>`,
      }),
      makeShape({
        name: 'Imagen Focal',
        shapeType: 'cuadro-arco',
        centerXMm: w / 2,
        centerYMm: 156,
        widthMm: w - 58,
        heightMm: 132,
        fill: { type: 'solid', color: secondary },
        stroke: { enabled: true, color: accent, widthMm: 0.7, style: 'solid' },
      }),
      makeText({
        name: 'Pie Póster',
        centerXMm: w / 2,
        centerYMm: 250,
        widthMm: w - 44,
        heightMm: 26,
        html: `<p style="text-align:center"><span style="color:#334155;font-size:10.5pt;font-weight:600">${customRole || 'Sábado 28 de Noviembre · 19:00 hrs · Galería Central'}</span></p><p style="text-align:center;margin-top:4pt"><span style="color:#64748B;font-size:8.5pt;letter-spacing:1.5px">ENTRADA LIBRE · PRINT APP STUDIO</span></p>`,
      }),
    ];
    return [p];
  }

  return [buildPageFromStarterTemplate(templateId, options, customization)];
}

function buildClassicBandCvElements(params: {
  widthMm: number;
  heightMm: number;
  primaryColor: string;
  data: CvQuestionnaireData;
}): PageElement[] {
  const { widthMm: w, heightMm: h, primaryColor, data } = params;
  const serif = "'Times New Roman',Times,Georgia,serif";
  const displaySans = "'Century Gothic','Montserrat','Plus Jakarta Sans','DM Sans',Arial,sans-serif";
  const hasPhoto = Boolean(data.photoAssetId);

  // Classic frame coordinates matching exact reference proportions
  const outerMargin = 4.2;
  const topBandTop = 4.2;
  const topBandH = 14.2;
  const topBandBottom = topBandTop + topBandH;
  const outerBarLeft = outerMargin;
  const outerBarW = 6.6;
  const innerBarLeft = outerBarLeft + outerBarW + 2.4;
  const innerBarW = 16.5;
  const leftInnerLineX = innerBarLeft + innerBarW + 2.2;
  const rightOuterLineX = w - 4.6;
  const rightInnerLineX = w - 7.6;

  // Content area spans symmetrically inside the inner hairline frame
  const contentLeft = leftInnerLineX + 6.5;
  const contentRight = rightInnerLineX - 6.5;
  const contentW = Math.max(90, contentRight - contentLeft);
  const contentCx = contentLeft + contentW / 2;

  const elements: PageElement[] = [
    // Top horizontal solid band
    makeShape({
      name: 'Banda Superior CV',
      shapeType: 'rect',
      centerXMm: (outerMargin + (w - outerMargin)) / 2,
      centerYMm: topBandTop + topBandH / 2,
      widthMm: w - outerMargin * 2,
      heightMm: topBandH,
      fill: { type: 'solid', color: primaryColor },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    // Left vertical outer narrow bar
    makeShape({
      name: 'Franja Izquierda Exterior',
      shapeType: 'rect',
      centerXMm: outerBarLeft + outerBarW / 2,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: outerBarW,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'solid', color: primaryColor },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    // Left vertical inner wide bar
    makeShape({
      name: 'Franja Izquierda Interior',
      shapeType: 'rect',
      centerXMm: innerBarLeft + innerBarW / 2,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: innerBarW,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'solid', color: primaryColor },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    // Thin white horizontal crossing gap along bottom of top band (matches classic double bar)
    makeShape({
      name: 'Separador Blanco Horizontal',
      shapeType: 'rect',
      centerXMm: w / 2,
      centerYMm: topBandBottom - 2.0,
      widthMm: w - outerMargin * 2 + 0.4,
      heightMm: 1.5,
      fill: { type: 'solid', color: '#FFFFFF' },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    // White vertical crossing gaps cutting cleanly through the top band on the left & right
    makeShape({
      name: 'Separador Blanco Vertical Izq',
      shapeType: 'rect',
      centerXMm: outerBarLeft + outerBarW + 1.2,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: 2.2,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'solid', color: '#FFFFFF' },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    makeShape({
      name: 'Separador Blanco Vertical Der',
      shapeType: 'rect',
      centerXMm: rightInnerLineX + 1.5,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: 2.0,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'solid', color: '#FFFFFF' },
      stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
    }),
    // Inner blue hairline top border
    makeShape({
      name: 'Línea Superior Interna',
      shapeType: 'line',
      centerXMm: (leftInnerLineX + rightInnerLineX) / 2,
      centerYMm: topBandBottom + 2.6,
      widthMm: rightInnerLineX - leftInnerLineX,
      heightMm: 0.6,
      fill: { type: 'none', color: 'transparent' },
      stroke: { enabled: true, color: primaryColor, widthMm: 0.55, style: 'solid' },
    }),
    // Inner blue hairline left vertical border
    makeShape({
      name: 'Línea Izquierda Interna',
      shapeType: 'line',
      centerXMm: leftInnerLineX,
      centerYMm: (topBandBottom + 2.6 + (h - outerMargin)) / 2,
      widthMm: 0.6,
      heightMm: h - outerMargin - (topBandBottom + 2.6),
      fill: { type: 'none', color: 'transparent' },
      stroke: { enabled: true, color: primaryColor, widthMm: 0.55, style: 'solid' },
    }),
    // Double thin right vertical blue frame lines
    makeShape({
      name: 'Marco Vertical Derecho Interior',
      shapeType: 'line',
      centerXMm: rightInnerLineX,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: 0.6,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'none', color: 'transparent' },
      stroke: { enabled: true, color: primaryColor, widthMm: 0.55, style: 'solid' },
    }),
    makeShape({
      name: 'Marco Vertical Derecho Exterior',
      shapeType: 'line',
      centerXMm: rightOuterLineX,
      centerYMm: (topBandTop + (h - outerMargin)) / 2,
      widthMm: 0.5,
      heightMm: h - topBandTop - outerMargin,
      fill: { type: 'none', color: 'transparent' },
      stroke: { enabled: true, color: primaryColor, widthMm: 0.4, style: 'solid' },
    }),
  ];

  // Top-left photo ONLY rendered when the user actually uploaded a photo (no empty box!)
  if (hasPhoto && data.photoAssetId) {
    elements.push(
      makeImage({
        name: 'Foto Candidato',
        assetId: data.photoAssetId,
        centerXMm: outerMargin + 17.5,
        centerYMm: 26.8,
        widthMm: 35,
        heightMm: 43,
        cornerRadiusMm: 0,
        border: { enabled: true, color: '#FFFFFF', widthMm: 0.9, style: 'solid' },
      })
    );
  }

  // Exact header typography: geometric bold sans Name + centered Times New Roman address & Cel.
  const nameSafe = escapeTplHtml(data.fullName.trim() || DEFAULT_CV_QUESTIONNAIRE.fullName);
  const addressSafe = escapeTplHtml(data.address.trim());
  const rawPhone = data.phone.trim();
  const phoneLine = rawPhone
    ? /^(cel|tel)/i.test(rawPhone)
      ? escapeTplHtml(rawPhone)
      : `Cel. ${escapeTplHtml(rawPhone)}`
    : '';
  const emailSafe = data.email.trim() ? escapeTplHtml(data.email.trim()) : '';

  const contactLines = [addressSafe, phoneLine, emailSafe].filter(Boolean);
  const headerTopY = hasPhoto ? 24 : 26;
  const headerHeightMm = contactLines.length >= 3 ? 31 : 27;

  // Header is centered symmetrically across the white body area in BOTH photo and no-photo modes
  elements.push(
    makeText({
      name: 'Encabezado Nombre CV',
      centerXMm: contentCx,
      centerYMm: headerTopY + headerHeightMm / 2,
      widthMm: contentW,
      heightMm: headerHeightMm,
      verticalAlign: 'middle',
      html:
        `<p style="text-align:center;margin:0 0 4pt 0;line-height:1.1"><span style="color:#000000;font-size:${nameSafe.length > 30 ? '18.5' : '21'}pt;font-weight:700;font-family:${displaySans};letter-spacing:-0.2px">${nameSafe}</span></p>` +
        (contactLines.length > 0
          ? `<p style="text-align:center;margin:0;line-height:1.32"><span style="color:#000000;font-size:10.5pt;font-weight:400;font-family:${serif}">${contactLines.join('<br/>')}</span></p>`
          : ''),
    })
  );

  // Rigid borderless table matching exact ':' alignment & Times New Roman weights
  const buildClassicRows = (rows: CvEntryRow[], boldValues = false) =>
    '<table style="width:100%;border-collapse:collapse;margin-top:5pt;">' +
    rows
      .map(
        (r) =>
          `<tr>` +
          `<td style="width:41%;padding:3.2pt 4pt 3.2pt 0;font-family:${serif};font-size:11.5pt;font-weight:700;color:#000000;border:none;vertical-align:top;">${escapeTplHtml(r.label)}</td>` +
          `<td style="width:4%;padding:3.2pt 2pt;font-family:${serif};font-size:11.5pt;font-weight:700;color:#000000;text-align:center;border:none;vertical-align:top;">:</td>` +
          `<td style="width:55%;padding:3.2pt 0 3.2pt 4pt;font-family:${serif};font-size:11.5pt;font-weight:${boldValues ? '700' : '400'};color:#000000;border:none;vertical-align:top;">${escapeTplHtml(r.value)}</td>` +
          `</tr>`
      )
      .join('') +
    '</table>';

  const headingStyle = `font-family:${serif};font-size:11.8pt;font-weight:700;font-style:italic;text-decoration:underline;color:#000000;margin:0 0 2pt 0;`;

  let cursorY = hasPhoto ? 59 : 57;
  const pushSection = (heightMm: number, name: string, html: string, gapAfter = 4.5) => {
    if (!html) return;
    elements.push(
      makeText({
        name,
        centerXMm: contentCx,
        centerYMm: cursorY + heightMm / 2,
        widthMm: contentW,
        heightMm,
        html,
      })
    );
    cursorY += heightMm + gapAfter;
  };

  if (data.objective.trim()) {
    const approxLines = Math.max(2, Math.ceil(data.objective.trim().length / 78));
    pushSection(
      Math.max(20, 7 + approxLines * 5.6),
      'Sección Objetivo',
      `<p style="font-family:${serif};font-size:10.8pt;line-height:1.4;color:#000000;text-align:justify;margin:0"><span style="font-weight:700;font-style:italic;text-decoration:underline;color:#000000">OBJETIVO:</span> ${escapeTplHtml(data.objective.trim())}</p>`,
      7
    );
  }

  const personalRows: CvEntryRow[] = [
    { label: 'Fecha de Nacimiento', value: data.birthDate },
    { label: 'Lugar de Nacimiento', value: data.birthPlace },
    { label: 'Cédula', value: data.documentId },
    { label: 'Nacionalidad', value: data.nationality },
    { label: 'Estado Civil', value: data.maritalStatus },
  ].filter((r) => r.value.trim());

  if (personalRows.length > 0) {
    pushSection(
      Math.max(22, 11 + personalRows.length * 8.6),
      'Sección Datos Personales',
      `<p style="${headingStyle}">DATOS PERSONALES:</p>${buildClassicRows(personalRows, false)}`,
      5
    );
  }

  const eduRows = data.education.filter((r) => r.label.trim() || r.value.trim());
  if (eduRows.length > 0) {
    pushSection(
      Math.max(20, 11 + eduRows.length * 9.0),
      'Sección Estudios Realizados',
      `<p style="${headingStyle}">ESTUDIOS REALIZADOS:</p>${buildClassicRows(eduRows, false)}`,
      5
    );
  }

  const expRows = data.experience.filter((r) => r.label.trim() || r.value.trim());
  if (expRows.length > 0) {
    pushSection(
      Math.max(20, 11 + expRows.length * 9.0),
      'Sección Experiencia Laboral',
      `<p style="${headingStyle}">EXPERIENCIA LABORAL:</p>${buildClassicRows(expRows, true)}`,
      5
    );
  }

  const refRows = data.references.filter((r) => r.label.trim() || r.value.trim());
  if (refRows.length > 0) {
    pushSection(
      Math.max(20, 11 + refRows.length * 9.4),
      'Sección Referencias Personales',
      `<p style="${headingStyle}">REFERENCIAS PERSONALES:</p>${buildClassicRows(refRows, false)}`,
      4
    );
  }

  return elements;
}

export function buildCvPagesFromQuestionnaire(
  templateId: string,
  data: CvQuestionnaireData,
  options: {
    preset: PaperPresetId;
    orientation: PaperOrientation;
    marginMm: number;
    spacingMm: number;
    customWidthMm?: number;
    customHeightMm?: number;
  },
  customization?: TemplateCustomizationOptions
): PageDocument[] {
  const accent = customization?.accentColor?.trim() || '';
  // All CVs strictly use Carta (US Letter: 215.9 × 279.4 mm)
  const cvOptions = { ...options, preset: 'Carta' as PaperPresetId };

  if (templateId === 'cv-clasico-banda') {
    const page = createDefaultPage(1, {
      preset: 'Carta',
      orientation: cvOptions.orientation,
      marginMm: cvOptions.marginMm,
      spacingMm: cvOptions.spacingMm,
    });
    page.title = `CV — ${data.fullName.trim() || 'Clásico Banda Azul'}`;
    page.elements = buildClassicBandCvElements({
      widthMm: page.widthMm,
      heightMm: page.heightMm,
      primaryColor: accent || '#0D67AC',
      data,
    });
    return [page];
  }

  // Fallback for all other CV styles (cv-profesional, cv-creativo, cv-minimalista, cv-directivo):
  // Build customized template and inject user photo & questionnaire content cleanly.
  const contactSummary = [data.address, data.phone, data.email].filter(Boolean).join(' · ');
  const pages = buildProjectPagesFromStarterTemplate(templateId, cvOptions, {
    ...customization,
    primaryTitle: data.fullName || customization?.primaryTitle,
    subtitleRole: data.roleTitle || customization?.subtitleRole,
    contactLine: contactSummary || customization?.contactLine,
  });

  const firstPage = pages[0];
  if (firstPage) {
    if (data.photoAssetId) {
      firstPage.elements = firstPage.elements.map((el) =>
        el.kind === 'image' ? { ...el, assetId: data.photoAssetId! } : el
      );
    }
    firstPage.title = `CV — ${data.fullName.trim() || firstPage.title}`;
    const accentCol = accent || '#6D28D9';
    firstPage.elements = firstPage.elements.map((el) => {
      if (el.kind !== 'text') return el;
      const nm = el.name.toLowerCase();
      if (nm.includes('perfil') || nm.includes('resumen') || nm.includes('sobre m')) {
        return {
          ...el,
          html:
            `<p><span style="color:${accentCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">PERFIL Y OBJETIVO</span></p>` +
            `<p style="margin-top:4pt"><span style="color:#334155;font-size:9.2pt;line-height:1.48">${escapeTplHtml(data.objective)}</span></p>`,
        };
      }
      if (nm.includes('experiencia') || nm.includes('trayectoria') || nm.includes('cargos')) {
        const expItems = data.experience
          .filter((r) => r.label.trim() || r.value.trim())
          .map(
            (r) =>
              `<p style="margin-top:5pt"><span style="color:#0F172A;font-size:9.8pt;font-weight:700">${escapeTplHtml(r.label)}</span><br/><span style="color:#475569;font-size:9pt">${escapeTplHtml(r.value)}</span></p>`
          )
          .join('');
        if (expItems) {
          return {
            ...el,
            html:
              `<p><span style="color:${accentCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">EXPERIENCIA PROFESIONAL</span></p>` +
              expItems,
          };
        }
      }
      if (nm.includes('educaci') || nm.includes('formaci') || nm.includes('posgrado')) {
        const eduItems = data.education
          .filter((r) => r.label.trim() || r.value.trim())
          .map(
            (r) =>
              `<p style="margin-top:4pt"><span style="color:#0F172A;font-size:9.4pt;font-weight:700">${escapeTplHtml(r.label)}</span><br/><span style="color:#475569;font-size:8.7pt">${escapeTplHtml(r.value)}</span></p>`
          )
          .join('');
        if (eduItems) {
          return {
            ...el,
            html:
              `<p><span style="color:${accentCol};font-size:9.5pt;font-weight:700;letter-spacing:1.2px">FORMACIÓN ACADÉMICA</span></p>` +
              eduItems,
          };
        }
      }
      if (nm.includes('habilidades') && data.skills.trim()) {
        const items = data.skills
          .split(/[,;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => `<li>${escapeTplHtml(s)}</li>`)
          .join('');
        return {
          ...el,
          html:
            `<p><span style="color:${accentCol};font-size:8.5pt;font-weight:700;letter-spacing:1.4px">COMPETENCIAS CLAVE</span></p>` +
            `<ul style="color:#F1F5F9;font-size:8.8pt;line-height:1.5;padding-left:12pt;margin-top:4pt">${items}</ul>`,
        };
      }
      if (nm.includes('idiomas') && data.languages.trim()) {
        return {
          ...el,
          html:
            `<p><span style="color:${accentCol};font-size:8.5pt;font-weight:700;letter-spacing:1.4px">IDIOMAS</span></p>` +
            `<p style="margin-top:4pt"><span style="color:#F1F5F9;font-size:8.8pt;line-height:1.55">${escapeTplHtml(data.languages)}</span></p>`,
        };
      }
      return el;
    });
  }

  return pages;
}
