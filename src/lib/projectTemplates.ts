import { createDefaultPage } from './paperFormats';
import type {
  PageDocument,
  PageElement,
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
    description: 'Plantilla de etiquetas con borde redondeado y marca de corte.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'Etiquetas',
  },
];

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
    paddingMm: 3,
    verticalAlign: 'top',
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
  }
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
          color: '#6D28D9',
          secondaryColor: '#8B5CF6',
          angle: 135,
        },
        stroke: { enabled: false, color: '#6D28D9', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Lista',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 36,
        heightMm: 16,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#FFFFFF;font-size:20pt;font-weight:700">LISTA DE TAREAS</span></p>',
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
          stroke: { enabled: true, color: '#6D28D9', widthMm: 0.5, style: 'solid' },
        }),
        makeShape({
          name: `Línea ${i + 1}`,
          shapeType: 'line',
          centerXMm: w / 2 + 6,
          centerYMm: y + 3,
          widthMm: w - 50,
          heightMm: 2,
          fill: { type: 'none', color: 'transparent' },
          stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.4, style: 'solid' },
        })
      );
    }
  } else if (templateId === 'invitation') {
    basePage.title = 'Invitación';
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
          color: '#FAF5FF',
          secondaryColor: '#EDE9FE',
          angle: 160,
        },
        stroke: { enabled: true, color: '#8B5CF6', widthMm: 0.8, style: 'solid' },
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
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.5, style: 'dashed' },
      }),
      makeText({
        name: 'Texto Invitación',
        centerXMm: w / 2,
        centerYMm: h / 2,
        widthMm: w - 60,
        heightMm: 95,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:12pt;font-weight:600;letter-spacing:2px">ESTÁS INVITADO A</span></p><p style="text-align:center"><span style="color:#1E1B4B;font-size:28pt;font-weight:700">Celebración Especial</span></p><p style="text-align:center"><span style="color:#475569;font-size:12pt">Sábado 24 de Octubre · 18:00 hrs<br/>Salón Principal · Ciudad</span></p>',
      })
    );
  } else if (templateId === 'calendar') {
    basePage.title = 'Calendario Mensual';
    elements.push(
      makeText({
        name: 'Encabezado Mes',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: w - 28,
        heightMm: 16,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:22pt;font-weight:700">CALENDARIO MENSUAL</span></p>',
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
            fill: { type: 'solid', color: r === 0 ? '#F5F3FF' : '#FFFFFF' },
            stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.35, style: 'solid' },
          })
        );
      }
    }
  } else if (templateId === 'weekly-planner') {
    basePage.title = 'Planner Semanal';
    elements.push(
      makeText({
        name: 'Título Planner',
        centerXMm: w / 2,
        centerYMm: 22,
        widthMm: w - 30,
        heightMm: 15,
        html: '<p style="text-align:left"><span style="color:#5B21B6;font-size:20pt;font-weight:700">PLANNER SEMANAL</span> <span style="color:#64748B;font-size:11pt">· Semana del ___ al ___</span></p>',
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
          stroke: { enabled: true, color: '#C4B5FD', widthMm: 0.4, style: 'solid' },
        }),
        makeText({
          name: `Día ${day}`,
          centerXMm: cx,
          centerYMm: cy - boxH / 2 + 8,
          widthMm: boxW - 6,
          heightMm: 12,
          html: `<p><span style="color:#6D28D9;font-size:11pt;font-weight:700">${day}</span></p>`,
        })
      );
    });
  } else if (templateId === 'label-tag') {
    basePage.title = 'Etiquetas';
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
            stroke: { enabled: true, color: '#7C3AED', widthMm: 0.45, style: 'solid' },
          }),
          makeText({
            name: `Texto Etiqueta ${r * cols + c + 1}`,
            centerXMm: cx,
            centerYMm: cy,
            widthMm: labelW - 10,
            heightMm: labelH - 8,
            verticalAlign: 'middle',
            html: `<p><span style="color:#6D28D9;font-size:11pt;font-weight:700">Etiqueta #${r * cols + c + 1}</span></p><p><span style="color:#475569;font-size:9pt">Nombre / Código / Precio</span></p>`,
          })
        );
      }
    }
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
  }
): PageDocument[] {
  if (templateId === 'invitation-double') {
    const page1 = buildPageFromStarterTemplate('invitation', options);
    page1.title = 'Frente (Invitación)';
    const page2 = buildPageFromStarterTemplate('blank', options);
    page2.title = 'Reverso (Invitación)';
    page2.elements = [
      makeText({
        name: 'Texto Reverso',
        centerXMm: page2.widthMm / 2,
        centerYMm: page2.heightMm / 2,
        widthMm: page2.widthMm - 50,
        heightMm: 70,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:16pt;font-weight:700">INFORMACIÓN ADICIONAL</span></p><p style="text-align:center"><span style="color:#475569;font-size:11pt">Confirma asistencia antes del 15 de Octubre.<br/>Código de vestimenta: Formal / Etiqueta</span></p>',
      }),
    ];
    return [page1, page2];
  }

  if (templateId === 'branding-kit') {
    const p1 = buildPageFromStarterTemplate('blank', options);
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
          color: '#6D28D9',
          secondaryColor: '#8B5CF6',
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
        html: '<p style="text-align:center"><span style="color:#1E1B4B;font-size:24pt;font-weight:700;letter-spacing:3px">layCO BRAND</span></p>',
      }),
    ];

    const p2 = buildPageFromStarterTemplate('label-tag', options);
    p2.title = 'Tarjetas de Presentación (Kit)';
    const p3 = buildPageFromStarterTemplate('todo-list', options);
    p3.title = 'Hoja Membretada (Kit)';
    return [p1, p2, p3];
  }

  if (templateId === 'certificate') {
    const p = buildPageFromStarterTemplate('blank', options);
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
        fill: { type: 'solid', color: '#FAF5FF' },
        stroke: { enabled: true, color: '#8B5CF6', widthMm: 1.2, style: 'solid' },
      }),
      makeText({
        name: 'Texto Diploma',
        centerXMm: p.widthMm / 2,
        centerYMm: p.heightMm / 2,
        widthMm: p.widthMm - 50,
        heightMm: 100,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:14pt;font-weight:600">CERTIFICADO DE RECONOCIMIENTO</span></p><p style="text-align:center"><span style="color:#1E1B4B;font-size:26pt;font-weight:700">Otorgado a [Nombre]</span></p><p style="text-align:center"><span style="color:#475569;font-size:11pt">Por su destacada trayectoria y excelencia profesional</span></p>',
      }),
    ];
    return [p];
  }

  if (templateId === 'business-card') {
    const p = buildPageFromStarterTemplate('grid-6x1', options);
    p.title = 'Tarjetas de Presentación (8x)';
    return [p];
  }

  return [buildPageFromStarterTemplate(templateId, options)];
}
