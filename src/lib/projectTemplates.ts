import { createDefaultPage } from './paperFormats';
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
  | 'documentos'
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
    category: 'documentos',
    description: 'Documento en blanco listo para editar o redactar texto.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'A4 · Libre',
  },
  {
    id: 'cv-profesional',
    name: 'CV Ejecutivo (Con foto)',
    category: 'documentos',
    description: 'Currículum de dos columnas con retrato profesional, perfil, experiencia y formación en bloques independientes.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CV · Foto',
  },
  {
    id: 'cv-creativo',
    name: 'CV Creativo (Con foto)',
    category: 'documentos',
    description: 'Diseño editorial moderno con cabecera oscura, retrato circular y secciones limpias de portafolio y logros.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CV · Creativo',
  },
  {
    id: 'cv-minimalista',
    name: 'CV Minimalista (Sin foto)',
    category: 'documentos',
    description: 'Currículum ejecutivo sin fotografía estilo suizo, optimizado para lectura rápida y sistemas ATS.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CV · Sin foto',
  },
  {
    id: 'cv-directivo',
    name: 'CV Directivo / Tech (Con foto)',
    category: 'documentos',
    description: 'Plantilla senior con tarjeta de contacto superior, métricas clave y trayectoria en bloques separados.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CV · Senior',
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
];

export interface TemplateCustomizationOptions {
  accentColor?: string;
  secondaryColor?: string;
  primaryTitle?: string;
  subtitleRole?: string;
  contactLine?: string;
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
    elements.push(
      makeShape({
        name: 'Guía Frente CR80',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 85,
        widthMm: 85.6,
        heightMm: 53.98,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#F5F3FF' },
        stroke: { enabled: true, color: accent || '#6D28D9', widthMm: 0.4, style: 'dashed' },
      }),
      makeText({
        name: 'Indicador Frente CR80',
        centerXMm: w / 2,
        centerYMm: 85,
        widthMm: 75,
        heightMm: 22,
        verticalAlign: 'middle',
        html: `<p style="text-align:center"><span style="color:${accent || '#6D28D9'};font-size:10pt;font-weight:700">FRENTE CREDENCIAL (85.6 × 53.98 mm)</span></p>`,
      }),
      makeShape({
        name: 'Guía Reverso CR80',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 165,
        widthMm: 85.6,
        heightMm: 53.98,
        cornerRadiusMm: 3.18,
        fill: { type: 'solid', color: '#FAF9FE' },
        stroke: { enabled: true, color: '#94A3B8', widthMm: 0.4, style: 'dashed' },
      }),
      makeText({
        name: 'Indicador Reverso CR80',
        centerXMm: w / 2,
        centerYMm: 165,
        widthMm: 75,
        heightMm: 22,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#475569;font-size:10pt;font-weight:700">REVERSO CREDENCIAL (85.6 × 53.98 mm)</span></p>',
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

  return [buildPageFromStarterTemplate(templateId, options, customization)];
}
