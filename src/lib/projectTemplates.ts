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
    id: 'cv-profesional',
    name: 'Currículum Vitae',
    category: 'documentos',
    description: 'Hoja de vida moderna de dos columnas con perfil, experiencia, formación y habilidades.',
    paperPreset: 'A4',
    orientation: 'vertical',
    badge: 'CV · Lleno',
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
  } else if (templateId === 'cv-profesional') {
    basePage.title = 'Currículum Vitae';
    const sideW = 68;
    const rightX = sideW + 10;
    const rightW = w - rightX - 14;
    elements.push(
      makeShape({
        name: 'Columna Lateral CV',
        shapeType: 'rect',
        centerXMm: sideW / 2,
        centerYMm: h / 2,
        widthMm: sideW,
        heightMm: h,
        fill: { type: 'linear', color: '#1E1B4B', secondaryColor: '#312E81', angle: 180 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeShape({
        name: 'Avatar CV',
        shapeType: 'circle',
        centerXMm: sideW / 2,
        centerYMm: 34,
        widthMm: 30,
        heightMm: 30,
        fill: { type: 'linear', color: '#6D28D9', secondaryColor: '#8B5CF6', angle: 135 },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.8, style: 'solid' },
      }),
      makeText({
        name: 'Iniciales Avatar',
        centerXMm: sideW / 2,
        centerYMm: 34,
        widthMm: 26,
        heightMm: 18,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#FFFFFF;font-size:20pt;font-weight:700">AM</span></p>',
      }),
      makeText({
        name: 'Contacto y Habilidades',
        centerXMm: sideW / 2,
        centerYMm: 165,
        widthMm: sideW - 10,
        heightMm: 210,
        html:
          '<p><span style="color:#C4B5FD;font-size:10pt;font-weight:700;letter-spacing:1px">CONTACTO</span></p>' +
          '<p><span style="color:#E2E8F0;font-size:9.5pt;line-height:1.45">Ciudad de México, MX<br/>+52 55 0100 2030<br/>alejandra.mendoza@correo.com<br/>linkedin.com/in/amendoza</span></p>' +
          '<p style="margin-top:10pt"><span style="color:#C4B5FD;font-size:10pt;font-weight:700;letter-spacing:1px">HABILIDADES</span></p>' +
          '<ul style="color:#E2E8F0;font-size:9.5pt;line-height:1.45;padding-left:12pt"><li>Gestión de Proyectos</li><li>Diseño Editorial y Marca</li><li>Análisis de Procesos</li><li>Liderazgo de Equipos</li></ul>' +
          '<p style="margin-top:10pt"><span style="color:#C4B5FD;font-size:10pt;font-weight:700;letter-spacing:1px">IDIOMAS</span></p>' +
          '<p><span style="color:#E2E8F0;font-size:9.5pt;line-height:1.45">Español — Nativo<br/>Inglés — Avanzado (C1)</span></p>',
      }),
      makeText({
        name: 'Nombre y Puesto',
        centerXMm: rightX + rightW / 2,
        centerYMm: 34,
        widthMm: rightW,
        heightMm: 36,
        html:
          '<p><span style="color:#1E1B4B;font-size:24pt;font-weight:700">Alejandra Mendoza Ruiz</span></p>' +
          '<p><span style="color:#6D28D9;font-size:12pt;font-weight:600">ESPECIALISTA EN OPERACIONES Y DISEÑO DE PRODUCTO</span></p>',
      }),
      makeShape({
        name: 'Separador CV',
        shapeType: 'line',
        centerXMm: rightX + rightW / 2,
        centerYMm: 55,
        widthMm: rightW,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.6, style: 'solid' },
      }),
      makeText({
        name: 'Perfil, Experiencia y Educación',
        centerXMm: rightX + rightW / 2,
        centerYMm: 170,
        widthMm: rightW,
        heightMm: 220,
        html:
          '<p><span style="color:#6D28D9;font-size:11pt;font-weight:700;letter-spacing:1px">PERFIL PROFESIONAL</span></p>' +
          '<p><span style="color:#334155;font-size:10pt;line-height:1.45">Profesional con más de 6 años de experiencia coordinando equipos multidisciplinarios, estandarizando procesos operativos y diseñando materiales ejecutivos orientados a resultados medibles.</span></p>' +
          '<p style="margin-top:10pt"><span style="color:#6D28D9;font-size:11pt;font-weight:700;letter-spacing:1px">EXPERIENCIA LABORAL</span></p>' +
          '<p><span style="color:#0F172A;font-size:10.5pt;font-weight:700">Coordinadora de Proyectos · Grupo Horizonte</span> <span style="color:#64748B;font-size:9pt">(2023 — Actualidad)</span></p>' +
          '<ul style="color:#334155;font-size:9.5pt;line-height:1.45;padding-left:12pt"><li>Optimización del flujo de entregas reduciendo tiempos operativos en un 24%.</li><li>Implementación de estándares documentales y reportes ejecutivos mensuales.</li></ul>' +
          '<p style="margin-top:6pt"><span style="color:#0F172A;font-size:10.5pt;font-weight:700">Analista Senior de Producto · Estudio Norte</span> <span style="color:#64748B;font-size:9pt">(2020 — 2023)</span></p>' +
          '<ul style="color:#334155;font-size:9.5pt;line-height:1.45;padding-left:12pt"><li>Coordinación de lanzamientos comerciales y seguimiento de indicadores clave.</li><li>Elaboración de manuales de identidad y presentaciones corporativas.</li></ul>' +
          '<p style="margin-top:10pt"><span style="color:#6D28D9;font-size:11pt;font-weight:700;letter-spacing:1px">FORMACIÓN ACADÉMICA</span></p>' +
          '<p><span style="color:#0F172A;font-size:10.5pt;font-weight:700">Licenciatura en Administración y Estrategia</span><br/><span style="color:#475569;font-size:9.5pt">Universidad Autónoma · 2015 — 2019</span></p>',
      })
    );
  } else if (templateId === 'carta-formal') {
    basePage.title = 'Carta Formal';
    basePage.marginsMm = { top: 44, right: 22, bottom: 22, left: 22 };
    elements.push(
      makeShape({
        name: 'Banda Membrete',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 6,
        widthMm: w,
        heightMm: 12,
        fill: { type: 'linear', color: '#6D28D9', secondaryColor: '#4F46E5', angle: 90 },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Membrete Remitente',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 44,
        heightMm: 22,
        html:
          '<p><span style="color:#1E1B4B;font-size:15pt;font-weight:700">SOLUCIONES INTEGRALES S.A. DE C.V.</span></p>' +
          '<p><span style="color:#64748B;font-size:9.5pt">Av. Reforma 250, Piso 8 · Ciudad de México · contacto@empresa.com · Tel. (55) 1234 5678</span></p>',
      }),
      makeShape({
        name: 'Línea Membrete',
        shapeType: 'line',
        centerXMm: w / 2,
        centerYMm: 39,
        widthMm: w - 44,
        heightMm: 1,
        fill: { type: 'none', color: 'transparent' },
        stroke: { enabled: true, color: '#C4B5FD', widthMm: 0.6, style: 'solid' },
      })
    );
    basePage.documentContent = {
      enabled: true,
      html:
        '<p style="text-align:right;font-family:Arial,Helvetica,sans-serif;font-size:11pt;color:#475569;margin-bottom:16pt;">Ciudad de México, a 15 de diciembre de 2026</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;margin-bottom:14pt;"><strong>Lic. Carlos Ramírez Navarro</strong><br/>Director de Operaciones<br/>Corporativo del Valle<br/>Presente.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#6D28D9;margin-bottom:14pt;"><strong>Asunto:</strong> Propuesta de colaboración y calendario de entregas 2027</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;">Estimado Lic. Ramírez:</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;text-align:justify;">Por medio de la presente le envío un cordial saludo y, a la vez, someto a su amable consideración la propuesta formal de colaboración para el primer trimestre del próximo año, incluyendo los entregables técnicos y el cronograma de seguimiento semanal.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:10pt;text-align:justify;">Nuestro equipo se encuentra en total disposición para agendar una reunión de revisión en el horario que resulte más conveniente para su agenda y resolver cualquier ajuste operativo necesario.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#1E293B;line-height:1.6;margin-bottom:26pt;">Agradezco de antemano su atención y reitero mi más alta consideración.</p>' +
        '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;">Atentamente,<br/><br/><strong>Ing. Valeria Torres Medina</strong><br/><span style="color:#64748B;font-size:10.5pt;">Gerencia General · Soluciones Integrales</span></p>',
    };
  } else if (templateId === 'carta-recomendacion') {
    basePage.title = 'Carta de Recomendación';
    basePage.marginsMm = { top: 42, right: 24, bottom: 24, left: 24 };
    elements.push(
      makeShape({
        name: 'Acento Superior',
        shapeType: 'rect',
        centerXMm: w / 2,
        centerYMm: 5,
        widthMm: w,
        heightMm: 10,
        fill: { type: 'solid', color: '#1E1B4B' },
        stroke: { enabled: false, color: 'transparent', widthMm: 0, style: 'solid' },
      }),
      makeText({
        name: 'Título Carta Recomendación',
        centerXMm: w / 2,
        centerYMm: 24,
        widthMm: w - 48,
        heightMm: 22,
        html:
          '<p style="text-align:center"><span style="color:#1E1B4B;font-size:16pt;font-weight:700;letter-spacing:1.5px">CARTA DE RECOMENDACIÓN</span></p>' +
          '<p style="text-align:center"><span style="color:#6D28D9;font-size:10pt;font-weight:600">REFERENCIA PROFESIONAL Y DE DESEMPEÑO</span></p>',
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
        '<p style="text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:11.5pt;color:#0F172A;line-height:1.45;">Atentamente,<br/><br/>______________________________<br/><strong>[Nombre de quien recomienda]</strong><br/><span style="color:#64748B;font-size:10.5pt;">[Cargo] · [Teléfono / Correo]</span></p>',
    };
  } else if (templateId === 'cotizacion-servicio') {
    basePage.title = 'Cotización';
    elements.push(
      makeShape({
        name: 'Cabecera Cotización',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 26,
        widthMm: w - 28,
        heightMm: 28,
        cornerRadiusMm: 4,
        fill: { type: 'linear', color: '#1E1B4B', secondaryColor: '#4338CA', angle: 120 },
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
          '<p><span style="color:#FFFFFF;font-size:18pt;font-weight:700">COTIZACIÓN DE SERVICIOS</span></p>' +
          '<p><span style="color:#C4B5FD;font-size:10pt">Folio: COT-2026-014 · Fecha: 15/12/2026 · Vigencia: 15 días</span></p>',
      }),
      makeShape({
        name: 'Caja Datos Cliente',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 60,
        widthMm: w - 28,
        heightMm: 28,
        cornerRadiusMm: 3,
        fill: { type: 'solid', color: '#FAF9FE' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.4, style: 'solid' },
      }),
      makeText({
        name: 'Datos Cliente',
        centerXMm: w / 2,
        centerYMm: 60,
        widthMm: w - 36,
        heightMm: 22,
        verticalAlign: 'middle',
        html:
          '<p><span style="color:#6D28D9;font-size:9.5pt;font-weight:700">PREPARADA PARA:</span></p>' +
          '<p><span style="color:#0F172A;font-size:11pt;font-weight:700">Comercializadora Regional S.A.</span><br/><span style="color:#475569;font-size:9.5pt">Atención: Lic. Sofía Herrera · compras@cliente.com · Tel. (55) 9876 5432</span></p>',
      }),
      makeText({
        name: 'Tabla Conceptos',
        centerXMm: w / 2,
        centerYMm: 152,
        widthMm: w - 28,
        heightMm: 140,
        html:
          '<table style="border-collapse:collapse;width:100%;font-size:10pt;">' +
          '<thead><tr style="background-color:#EDE9FE;color:#1E1B4B;"><th style="border:1px solid #C4B5FD;padding:6px;text-align:left;">Concepto / Descripción</th><th style="border:1px solid #C4B5FD;padding:6px;text-align:center;width:14%;">Cant.</th><th style="border:1px solid #C4B5FD;padding:6px;text-align:right;width:20%;">P. Unitario</th><th style="border:1px solid #C4B5FD;padding:6px;text-align:right;width:20%;">Importe</th></tr></thead>' +
          '<tbody>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Diseño e impresión de papelería corporativa (1,000 pzas)</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">1</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$4,200.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$4,200.00</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Tarjetas de presentación laminado mate (500 pzas)</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">2</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$850.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$1,700.00</td></tr>' +
          '<tr><td style="border:1px solid #E2E8F0;padding:6px;">Maquetación de catálogo digital e impreso</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:center;">1</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$2,600.00</td><td style="border:1px solid #E2E8F0;padding:6px;text-align:right;">$2,600.00</td></tr>' +
          '</tbody></table>' +
          '<p style="text-align:right;margin-top:14pt;font-size:10.5pt;color:#334155;">Subtotal: <strong>$8,500.00</strong><br/>IVA (16%): <strong>$1,360.00</strong><br/><span style="color:#6D28D9;font-size:13pt;font-weight:700;">TOTAL: $9,860.00 MXN</span></p>' +
          '<p style="margin-top:16pt;font-size:9.5pt;color:#64748B;"><strong>Condiciones:</strong> 50% de anticipo al autorizar la orden y 50% contra entrega. Tiempo estimado de producción: 5 días hábiles.</p>',
      })
    );
  } else if (templateId === 'flyer-evento') {
    basePage.title = 'Flyer Promocional';
    elements.push(
      makeShape({
        name: 'Fondo Flyer Superior',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 72,
        widthMm: w - 20,
        heightMm: 120,
        cornerRadiusMm: 6,
        fill: { type: 'linear', color: '#6D28D9', secondaryColor: '#EC4899', angle: 135 },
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
          '<p style="text-align:center"><span style="color:#FFFFFF;font-size:32pt;font-weight:700;line-height:1.1">GRAN FERIA DE DISEÑO E IMPRESIÓN</span></p>' +
          '<p style="text-align:center;margin-top:8pt"><span style="color:#F5F3FF;font-size:13pt">Talleres en vivo, muestras de papel y promociones exclusivas</span></p>',
      }),
      makeShape({
        name: 'Tarjeta Beneficio 1',
        shapeType: 'rounded-rect',
        centerXMm: 44,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FAF5FF' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 1',
        centerXMm: 44,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:14pt;font-weight:700">20% OFF</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">En impresiones de gran formato</span></p>',
      }),
      makeShape({
        name: 'Tarjeta Beneficio 2',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FAF5FF' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 2',
        centerXMm: w / 2,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:14pt;font-weight:700">TALLERES</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">Demostraciones prácticas todo el día</span></p>',
      }),
      makeShape({
        name: 'Tarjeta Beneficio 3',
        shapeType: 'rounded-rect',
        centerXMm: w - 44,
        centerYMm: 168,
        widthMm: 54,
        heightMm: 48,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FAF5FF' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Texto Beneficio 3',
        centerXMm: w - 44,
        centerYMm: 168,
        widthMm: 46,
        heightMm: 38,
        verticalAlign: 'middle',
        html: '<p style="text-align:center"><span style="color:#6D28D9;font-size:14pt;font-weight:700">ENTRADA</span></p><p style="text-align:center"><span style="color:#475569;font-size:9.5pt">Acceso libre con registro previo</span></p>',
      }),
      makeShape({
        name: 'Pie CTA Flyer',
        shapeType: 'rounded-rect',
        centerXMm: w / 2,
        centerYMm: 244,
        widthMm: w - 20,
        heightMm: 56,
        cornerRadiusMm: 5,
        fill: { type: 'solid', color: '#1E1B4B' },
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
          '<p style="text-align:center"><span style="color:#C4B5FD;font-size:11pt">Centro Cultural Metropolitano · Av. Central #410 · Registro en www.evento.com</span></p>',
      })
    );
  } else if (templateId === 'portada-informe') {
    basePage.title = 'Portada de Informe';
    elements.push(
      makeShape({
        name: 'Barra Lateral Portada',
        shapeType: 'rect',
        centerXMm: 10,
        centerYMm: h / 2,
        widthMm: 20,
        heightMm: h,
        fill: { type: 'linear', color: '#6D28D9', secondaryColor: '#1E1B4B', angle: 180 },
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
        fill: { type: 'solid', color: '#F5F3FF' },
        stroke: { enabled: true, color: '#DDD6FE', widthMm: 0.6, style: 'solid' },
      }),
      makeText({
        name: 'Etiqueta Portada',
        centerXMm: 112,
        centerYMm: 84,
        widthMm: 145,
        heightMm: 16,
        html: '<p><span style="color:#6D28D9;font-size:12pt;font-weight:700;letter-spacing:2px">REPORTE EJECUTIVO · 2026</span></p>',
      }),
      makeText({
        name: 'Título Portada',
        centerXMm: 112,
        centerYMm: 132,
        widthMm: 145,
        heightMm: 75,
        html:
          '<p><span style="color:#0F172A;font-size:32pt;font-weight:700;line-height:1.15">INFORME ANUAL DE RESULTADOS Y ESTRATEGIA</span></p>' +
          '<p style="margin-top:10pt"><span style="color:#475569;font-size:13pt;line-height:1.4">Análisis de desempeño operativo, metas cumplidas y plan de crecimiento para el próximo ciclo.</span></p>',
      }),
      makeShape({
        name: 'Caja Autoría Portada',
        shapeType: 'rounded-rect',
        centerXMm: 112,
        centerYMm: 252,
        widthMm: 145,
        heightMm: 36,
        cornerRadiusMm: 4,
        fill: { type: 'solid', color: '#FAF9FE' },
        stroke: { enabled: true, color: '#C4B5FD', widthMm: 0.5, style: 'solid' },
      }),
      makeText({
        name: 'Ficha Autoría',
        centerXMm: 112,
        centerYMm: 252,
        widthMm: 135,
        heightMm: 28,
        verticalAlign: 'middle',
        html:
          '<p><span style="color:#1E1B4B;font-size:11pt;font-weight:700">Elaborado por: Dirección de Planeación</span></p>' +
          '<p><span style="color:#64748B;font-size:10pt">Edición 2026 · Documento confidencial para revisión interna</span></p>',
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
