import { SIGNATURE_DEFAULT_FONT } from './textStyles';
import type {
  PageElement,
  PageShapeElement,
  PageTextElement,
  TextTemplateField,
  TextTemplateMeta,
} from '../types/print';

function escHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildFieldSpanStyle(field: TextTemplateField): string {
  const colorPart = field.color.includes('gradient(')
    ? `background-image:${field.color};-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;`
    : `color:${field.color};`;
  const weight = field.bold ? 'font-weight:700;' : 'font-weight:400;';
  const italic = field.italic ? 'font-style:italic;' : 'font-style:normal;';
  return `font-family:${field.fontFamily};font-size:${field.fontSizePt}pt;${colorPart}${weight}${italic}`;
}

export function buildHtmlFromTextTemplateMeta(meta: TextTemplateMeta): string {
  const { presetId, fields } = meta;
  const fMap = new Map(fields.map((f) => [f.key, f]));
  const spanFor = (key: string) => {
    const f = fMap.get(key);
    if (!f) return '';
    return `<span style="${buildFieldSpanStyle(f)}">${escHtml(f.value || ' ')}</span>`;
  };

  switch (presetId) {
    case 'signature': {
      const sigPart = fMap.has('signature')
        ? `<p style="margin:0 0 6pt 0;text-align:center;">${spanFor('signature')}</p>`
        : '';
      return (
        sigPart +
        `<p style="margin:0 0 1.5pt 0;text-align:center;">${spanFor('name')}</p>` +
        `<p style="margin:0;text-align:center;">${spanFor('role')}</p>`
      );
    }
    case 'signature-dual-slot': {
      return (
        `<p style="margin:0 0 6pt 0;text-align:center;">${spanFor('signature')}</p>` +
        `<p style="margin:0 0 1.5pt 0;text-align:center;">${spanFor('name')}</p>` +
        `<p style="margin:0;text-align:center;">${spanFor('role')}</p>`
      );
    }
    case 'certificate-seal': {
      return (
        `<p style="margin:0 0 2pt 0;text-align:center;letter-spacing:1.2pt;">${spanFor('ribbon')}</p>` +
        `<p style="margin:0 0 5pt 0;text-align:center;">${spanFor('title')}</p>` +
        `<p style="margin:0 0 4pt 0;text-align:center;">${spanFor('recipient')}</p>` +
        `<p style="margin:0;text-align:center;">${spanFor('detail')}</p>`
      );
    }
    case 'invoice-summary': {
      return (
        `<p style="margin:0 0 3pt 0;">${spanFor('folio')}</p>` +
        `<p style="margin:0 0 3pt 0;">${spanFor('concept')}</p>` +
        `<p style="margin:0 0 3pt 0;">${spanFor('subtotal')}</p>` +
        `<p style="margin:0;">${spanFor('total')}</p>`
      );
    }
    case 'notice-callout': {
      return (
        `<p style="margin:0 0 2pt 0;letter-spacing:0.8pt;">${spanFor('badge')}</p>` +
        `<p style="margin:0 0 2.5pt 0;">${spanFor('headline')}</p>` +
        `<p style="margin:0;">${spanFor('details')}</p>`
      );
    }
    case 'schedule-block': {
      return (
        `<p style="margin:0 0 2pt 0;">${spanFor('day')} · ${spanFor('time')}</p>` +
        `<p style="margin:0 0 2pt 0;">${spanFor('activity')}</p>` +
        `<p style="margin:0;">${spanFor('location')}</p>`
      );
    }
    case 'contact-strip': {
      return (
        `<p style="margin:0 0 2pt 0;text-align:center;">${spanFor('company')}</p>` +
        `<p style="margin:0;text-align:center;">${spanFor('phone')} · ${spanFor('web')}</p>`
      );
    }
    case 'official-stamp': {
      return (
        `<p style="margin:0 0 2pt 0;text-align:center;letter-spacing:1pt;">${spanFor('status')}</p>` +
        `<p style="margin:0 0 1.5pt 0;text-align:center;">${spanFor('code')}</p>` +
        `<p style="margin:0;text-align:center;">${spanFor('date')}</p>`
      );
    }
    case 'name-role': {
      return (
        `<p style="margin:0 0 2pt 0;">${spanFor('name')}</p>` +
        `<p style="margin:0 0 2pt 0;">${spanFor('role')}</p>` +
        `<p style="margin:0;">${spanFor('company')}</p>`
      );
    }
    case 'banner-title': {
      return (
        `<p style="margin:0 0 3pt 0;letter-spacing:0.6pt;">${spanFor('title')}</p>` +
        `<p style="margin:0;">${spanFor('subtitle')}</p>`
      );
    }
    case 'info-card': {
      return (
        `<p style="margin:0 0 3pt 0;">${spanFor('title')}</p>` +
        `<p style="margin:0;">${spanFor('body')}</p>`
      );
    }
    case 'pill-badge': {
      return `<p style="margin:0;text-align:center;">${spanFor('badge')}</p>`;
    }
    case 'callout-quote': {
      return (
        `<p style="margin:0 0 3pt 0;">${spanFor('quote')}</p>` +
        `<p style="margin:0;text-align:right;">${spanFor('author')}</p>`
      );
    }
    case 'address': {
      return (
        `<p style="margin:0 0 2pt 0;">${spanFor('label')}</p>` +
        `<p style="margin:0 0 1.5pt 0;">${spanFor('street')}</p>` +
        `<p style="margin:0;">${spanFor('contact')}</p>`
      );
    }
    case 'letter-header': {
      return (
        `<p style="margin:0 0 2pt 0;text-align:right;">${spanFor('date')}</p>` +
        `<p style="margin:0 0 2pt 0;">${spanFor('recipient')}</p>` +
        `<p style="margin:0;">${spanFor('subject')}</p>`
      );
    }
    case 'checklist': {
      return (
        `<p style="margin:0 0 3pt 0;">${spanFor('title')}</p>` +
        `<p style="margin:0 0 1.5pt 0;">${spanFor('item1')}</p>` +
        `<p style="margin:0 0 1.5pt 0;">${spanFor('item2')}</p>` +
        `<p style="margin:0;">${spanFor('item3')}</p>`
      );
    }
    case 'footer-folio': {
      return `<p style="margin:0;text-align:center;">${spanFor('folio')}</p>`;
    }
    default: {
      return fields
        .map((f) => `<p style="margin:0 0 2pt 0;">${spanFor(f.key)}</p>`)
        .join('');
    }
  }
}

export function buildCompositeTextPreset(
  presetId: string,
  cx: number,
  cy: number,
  accentColor: string
): PageElement[] {
  const groupId = crypto.randomUUID();
  const baseLineStroke = (color = '#000000', widthMm = 0.6) => ({
    enabled: true,
    color,
    widthMm,
    style: 'solid' as const,
  });

  if (presetId === 'signature') {
    const meta: TextTemplateMeta = {
      presetId: 'signature',
      title: 'Sección de firma profesional',
      fields: [
        {
          key: 'signature',
          label: 'Trazo de firma (caligrafía)',
          value: 'Laura Sofía Mendoza',
          fontFamily: SIGNATURE_DEFAULT_FONT,
          fontSizePt: 22,
          color: '#000000',
        },
        {
          key: 'name',
          label: 'Nombre impreso',
          value: 'Ing. Laura Sofía Mendoza',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 10.5,
          color: '#000000',
          bold: true,
        },
        {
          key: 'role',
          label: 'Cargo o autorización',
          value: 'Firma y Autorización · Dirección General',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 9,
          color: '#000000',
        },
      ],
    };
    const sigTextTop: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Firma caligráfica (arriba)',
      centerXMm: cx,
      centerYMm: cy - 6.5,
      widthMm: 82,
      heightMm: 12,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 0.5,
      verticalAlign: 'bottom',
      html: `<p style="margin:0;text-align:center;"><span style="font-family:${SIGNATURE_DEFAULT_FONT};font-size:24pt;color:#000000;">Laura Sofía Mendoza</span></p>`,
      groupId,
    };
    const lineShape: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Línea de firma (vector)',
      shapeType: 'line',
      centerXMm: cx,
      centerYMm: cy + 0.8,
      widthMm: 74,
      heightMm: 1.6,
      angle: 0,
      opacity: 1,
      fill: { type: 'none', color: '#000000' },
      stroke: baseLineStroke('#000000', 0.6),
      groupId,
    };
    const textBoxBottom: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Datos de firma (abajo)',
      centerXMm: cx,
      centerYMm: cy + 7.8,
      widthMm: 82,
      heightMm: 12,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 0.5,
      verticalAlign: 'top',
      html: buildHtmlFromTextTemplateMeta({
        ...meta,
        fields: meta.fields.filter((f) => f.key !== 'signature'),
      }),
      textTemplateMeta: meta,
      groupId,
    };
    return [sigTextTop, lineShape, textBoxBottom];
  }

  if (presetId === 'signature-dual') {
    const leftGroup = crypto.randomUUID();
    const rightGroup = crypto.randomUUID();
    const metaLeft: TextTemplateMeta = {
      presetId: 'signature-dual-slot',
      title: 'Firma izquierda · Entrega / Solicita',
      fields: [
        {
          key: 'signature',
          label: 'Firma caligráfica',
          value: 'Carlos Méndez',
          fontFamily: SIGNATURE_DEFAULT_FONT,
          fontSizePt: 20,
          color: '#000000',
        },
        {
          key: 'name',
          label: 'Nombre completo',
          value: 'Carlos Alberto Méndez',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 10,
          color: '#000000',
          bold: true,
        },
        {
          key: 'role',
          label: 'Rol / Puesto',
          value: 'Elaboró y revisó',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 8.5,
          color: '#000000',
        },
      ],
    };
    const metaRight: TextTemplateMeta = {
      presetId: 'signature-dual-slot',
      title: 'Firma derecha · Autoriza / Recibe',
      fields: [
        {
          key: 'signature',
          label: 'Firma caligráfica',
          value: 'Ana Morales',
          fontFamily: SIGNATURE_DEFAULT_FONT,
          fontSizePt: 20,
          color: '#000000',
        },
        {
          key: 'name',
          label: 'Nombre completo',
          value: 'Lic. Ana Lucía Morales',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 10,
          color: '#000000',
          bold: true,
        },
        {
          key: 'role',
          label: 'Rol / Puesto',
          value: 'Autorizó',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 8.5,
          color: '#000000',
        },
      ],
    };
    return [
      {
        id: crypto.randomUUID(),
        kind: 'text',
        name: 'Firma izquierda',
        centerXMm: cx - 42,
        centerYMm: cy,
        widthMm: 72,
        heightMm: 25,
        angle: 0,
        opacity: 1,
        backgroundColor: 'transparent',
        paddingMm: 1.5,
        verticalAlign: 'middle',
        html: buildHtmlFromTextTemplateMeta(metaLeft),
        textTemplateMeta: metaLeft,
        groupId: leftGroup,
      },
      {
        id: crypto.randomUUID(),
        kind: 'shape',
        name: 'Línea firma izquierda',
        shapeType: 'line',
        centerXMm: cx - 42,
        centerYMm: cy + 0.5,
        widthMm: 62,
        heightMm: 1.8,
        angle: 0,
        opacity: 1,
        fill: { type: 'none', color: '#000000' },
        stroke: baseLineStroke('#000000', 0.5),
        groupId: leftGroup,
      },
      {
        id: crypto.randomUUID(),
        kind: 'text',
        name: 'Firma derecha',
        centerXMm: cx + 42,
        centerYMm: cy,
        widthMm: 72,
        heightMm: 25,
        angle: 0,
        opacity: 1,
        backgroundColor: 'transparent',
        paddingMm: 1.5,
        verticalAlign: 'middle',
        html: buildHtmlFromTextTemplateMeta(metaRight),
        textTemplateMeta: metaRight,
        groupId: rightGroup,
      },
      {
        id: crypto.randomUUID(),
        kind: 'shape',
        name: 'Línea firma derecha',
        shapeType: 'line',
        centerXMm: cx + 42,
        centerYMm: cy + 0.5,
        widthMm: 62,
        heightMm: 1.8,
        angle: 0,
        opacity: 1,
        fill: { type: 'none', color: '#000000' },
        stroke: baseLineStroke('#000000', 0.5),
        groupId: rightGroup,
      },
    ];
  }

  if (presetId === 'certificate-seal') {
    const meta: TextTemplateMeta = {
      presetId: 'certificate-seal',
      title: 'Título de certificado / diploma',
      fields: [
        {
          key: 'ribbon',
          label: 'Lema superior',
          value: 'MENCIÓN HONORÍFICA Y RECONOCIMIENTO',
          fontFamily: '"Montserrat", sans-serif',
          fontSizePt: 8.5,
          color: accentColor,
          bold: true,
        },
        {
          key: 'title',
          label: 'Título principal',
          value: 'CERTIFICADO DE EXCELENCIA',
          fontFamily: '"Playfair Display", Georgia, serif',
          fontSizePt: 18,
          color: '#000000',
          bold: true,
        },
        {
          key: 'recipient',
          label: 'Nombre del homenajeado',
          value: 'María José Rivera',
          fontFamily: SIGNATURE_DEFAULT_FONT,
          fontSizePt: 26,
          color: '#000000',
        },
        {
          key: 'detail',
          label: 'Motivo y fecha',
          value: 'Por su destacada participación e innovación creativa · 2026',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 9.5,
          color: '#000000',
        },
      ],
    };
    const topLine: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Línea superior certificado',
      shapeType: 'line',
      centerXMm: cx,
      centerYMm: cy - 22,
      widthMm: 130,
      heightMm: 2,
      angle: 0,
      opacity: 1,
      fill: { type: 'none', color: accentColor },
      stroke: baseLineStroke(accentColor, 0.7),
      groupId,
    };
    const botLine: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Línea inferior certificado',
      shapeType: 'line',
      centerXMm: cx,
      centerYMm: cy + 22,
      widthMm: 130,
      heightMm: 2,
      angle: 0,
      opacity: 1,
      fill: { type: 'none', color: accentColor },
      stroke: baseLineStroke(accentColor, 0.7),
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Bloque de certificado',
      centerXMm: cx,
      centerYMm: cy,
      widthMm: 146,
      heightMm: 38,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 3,
      verticalAlign: 'middle',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [textBox, topLine, botLine];
  }

  if (presetId === 'callout-quote') {
    const meta: TextTemplateMeta = {
      presetId: 'callout-quote',
      title: 'Cita destacada',
      fields: [
        {
          key: 'quote',
          label: 'Texto de la cita',
          value: '“La precisión y la libertad creativa transforman cada proyecto impreso.”',
          fontFamily: '"Playfair Display", "Georgia", serif',
          fontSizePt: 11.5,
          color: '#000000',
          italic: true,
        },
        {
          key: 'author',
          label: 'Autor o referencia',
          value: '— Nombre del autor',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 9.5,
          color: accentColor,
          bold: true,
        },
      ],
    };
    const accentBar: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Barra de cita',
      shapeType: 'rounded-rect',
      centerXMm: cx - 54,
      centerYMm: cy,
      widthMm: 2.2,
      heightMm: 26,
      angle: 0,
      opacity: 1,
      cornerRadiusMm: 1,
      fill: { type: 'solid', color: accentColor },
      stroke: { enabled: false, color: accentColor, widthMm: 0, style: 'solid' },
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Cita destacada',
      centerXMm: cx + 2,
      centerYMm: cy,
      widthMm: 108,
      heightMm: 28,
      angle: 0,
      opacity: 1,
      backgroundColor: '#FAF9FE',
      cornerRadiusMm: 2,
      paddingMm: 4,
      verticalAlign: 'middle',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [textBox, accentBar];
  }

  if (presetId === 'info-card') {
    const meta: TextTemplateMeta = {
      presetId: 'info-card',
      title: 'Tarjeta informativa',
      fields: [
        {
          key: 'title',
          label: 'Encabezado',
          value: 'Título de la tarjeta informativa',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 13,
          color: accentColor,
          bold: true,
        },
        {
          key: 'body',
          label: 'Contenido',
          value: 'Edita este bloque desde Propiedades sin romper el diseño ni las proporciones de la tarjeta.',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 10,
          color: '#000000',
        },
      ],
    };
    const topBar: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Banda superior tarjeta',
      shapeType: 'rounded-rect',
      centerXMm: cx,
      centerYMm: cy - 17,
      widthMm: 106,
      heightMm: 2.4,
      angle: 0,
      opacity: 1,
      cornerRadiusMm: 1,
      fill: { type: 'solid', color: accentColor },
      stroke: { enabled: false, color: accentColor, widthMm: 0, style: 'solid' },
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Tarjeta informativa',
      centerXMm: cx,
      centerYMm: cy + 1,
      widthMm: 106,
      heightMm: 34,
      angle: 0,
      opacity: 1,
      backgroundColor: '#FAF9FE',
      border: { enabled: true, color: '#CBD5E1', widthMm: 0.35, style: 'solid' },
      cornerRadiusMm: 2.5,
      paddingMm: 4.5,
      verticalAlign: 'middle',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [textBox, topBar];
  }

  if (presetId === 'letter-header') {
    const meta: TextTemplateMeta = {
      presetId: 'letter-header',
      title: 'Encabezado de carta',
      fields: [
        {
          key: 'date',
          label: 'Lugar y fecha',
          value: 'Ciudad de México, 22 de diciembre de 2026',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 9.5,
          color: '#000000',
        },
        {
          key: 'recipient',
          label: 'Destinatario',
          value: 'Estimado/a Destinatario/a:',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 11.5,
          color: '#000000',
          bold: true,
        },
        {
          key: 'subject',
          label: 'Asunto',
          value: 'Asunto: Referencia del documento oficial',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 10,
          color: accentColor,
          bold: true,
        },
      ],
    };
    const dividerLine: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Divisor encabezado carta',
      shapeType: 'line',
      centerXMm: cx,
      centerYMm: cy + 14,
      widthMm: 145,
      heightMm: 2,
      angle: 0,
      opacity: 1,
      fill: { type: 'none', color: accentColor },
      stroke: baseLineStroke(accentColor, 0.55),
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Encabezado de carta',
      centerXMm: cx,
      centerYMm: cy - 1,
      widthMm: 145,
      heightMm: 26,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 2,
      verticalAlign: 'top',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [textBox, dividerLine];
  }

  if (presetId === 'name-role') {
    const meta: TextTemplateMeta = {
      presetId: 'name-role',
      title: 'Nombre y cargo',
      fields: [
        {
          key: 'name',
          label: 'Nombre',
          value: 'María Fernanda López',
          fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
          fontSizePt: 14.5,
          color: '#000000',
          bold: true,
        },
        {
          key: 'role',
          label: 'Cargo',
          value: 'Directora de Diseño e Impresión',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 10.5,
          color: accentColor,
          bold: true,
        },
        {
          key: 'company',
          label: 'Organización',
          value: 'Estudio layCO · División Editorial',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 9,
          color: '#000000',
        },
      ],
    };
    const sideAccent: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Indicador vertical nombre',
      shapeType: 'rounded-rect',
      centerXMm: cx - 44,
      centerYMm: cy,
      widthMm: 1.8,
      heightMm: 20,
      angle: 0,
      opacity: 1,
      cornerRadiusMm: 0.9,
      fill: { type: 'solid', color: accentColor },
      stroke: { enabled: false, color: accentColor, widthMm: 0, style: 'solid' },
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Nombre y cargo',
      centerXMm: cx + 2,
      centerYMm: cy,
      widthMm: 86,
      heightMm: 24,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 2.5,
      verticalAlign: 'middle',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [sideAccent, textBox];
  }

  if (presetId === 'contact-strip') {
    const meta: TextTemplateMeta = {
      presetId: 'contact-strip',
      title: 'Pie de contacto corporativo',
      fields: [
        {
          key: 'company',
          label: 'Empresa o estudio',
          value: 'Print App Studio · Comunicación Visual',
          fontFamily: '"Montserrat", sans-serif',
          fontSizePt: 9.5,
          color: '#000000',
          bold: true,
        },
        {
          key: 'phone',
          label: 'Teléfono',
          value: '+52 (55) 9876-5432',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 8.5,
          color: '#000000',
        },
        {
          key: 'web',
          label: 'Sitio / Correo',
          value: 'hola@printapp.studio',
          fontFamily: '"DM Sans", system-ui, sans-serif',
          fontSizePt: 8.5,
          color: accentColor,
          bold: true,
        },
      ],
    };
    const lineShape: PageShapeElement = {
      id: crypto.randomUUID(),
      kind: 'shape',
      name: 'Línea contacto superior',
      shapeType: 'line',
      centerXMm: cx,
      centerYMm: cy - 8,
      widthMm: 150,
      heightMm: 1.8,
      angle: 0,
      opacity: 1,
      fill: { type: 'none', color: '#000000' },
      stroke: baseLineStroke('#000000', 0.45),
      groupId,
    };
    const textBox: PageTextElement = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: 'Franja de contacto',
      centerXMm: cx,
      centerYMm: cy + 1,
      widthMm: 150,
      heightMm: 14,
      angle: 0,
      opacity: 1,
      backgroundColor: 'transparent',
      paddingMm: 1.5,
      verticalAlign: 'middle',
      html: buildHtmlFromTextTemplateMeta(meta),
      textTemplateMeta: meta,
      groupId,
    };
    return [lineShape, textBox];
  }

  const simpleSpecs: Record<
    string,
    {
      w: number;
      h: number;
      bg: string;
      radius: number;
      pad: number;
      angle?: number;
      border?: PageTextElement['border'];
      meta: TextTemplateMeta;
    }
  > = {
    'banner-title': {
      w: 145,
      h: 28,
      bg: accentColor,
      radius: 3.5,
      pad: 5,
      meta: {
        presetId: 'banner-title',
        title: 'Banner título',
        fields: [
          {
            key: 'title',
            label: 'Título principal',
            value: 'TÍTULO PRINCIPAL DEL DOCUMENTO',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 18,
            color: '#FFFFFF',
            bold: true,
          },
          {
            key: 'subtitle',
            label: 'Subtítulo',
            value: 'Subtítulo descriptivo o fecha del evento',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 10.5,
            color: '#EDE9FE',
          },
        ],
      },
    },
    'pill-badge': {
      w: 58,
      h: 13,
      bg: '#EDE9FE',
      radius: 6.5,
      pad: 2.5,
      border: { enabled: true, color: accentColor, widthMm: 0.4, style: 'solid' },
      meta: {
        presetId: 'pill-badge',
        title: 'Insignia / Etiqueta',
        fields: [
          {
            key: 'badge',
            label: 'Texto insignia',
            value: 'ETIQUETA DESTACADA',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 10,
            color: accentColor,
            bold: true,
          },
        ],
      },
    },
    address: {
      w: 96,
      h: 24,
      bg: 'transparent',
      radius: 0,
      pad: 2.5,
      meta: {
        presetId: 'address',
        title: 'Dirección y contacto',
        fields: [
          {
            key: 'label',
            label: 'Etiqueta',
            value: 'DIRECCIÓN Y CONTACTO',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 9,
            color: accentColor,
            bold: true,
          },
          {
            key: 'street',
            label: 'Dirección física',
            value: 'Av. Reforma 250, Piso 4 · Col. Juárez',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 10,
            color: '#000000',
          },
          {
            key: 'contact',
            label: 'Teléfono y correo',
            value: 'Tel. (55) 1234-5678 · contacto@empresa.com',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9.5,
            color: '#000000',
          },
        ],
      },
    },
    checklist: {
      w: 92,
      h: 34,
      bg: '#F8FAFC',
      radius: 2.5,
      pad: 4,
      border: { enabled: true, color: '#CBD5E1', widthMm: 0.35, style: 'solid' },
      meta: {
        presetId: 'checklist',
        title: 'Lista de verificación',
        fields: [
          {
            key: 'title',
            label: 'Título',
            value: 'Lista de verificación',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 11,
            color: accentColor,
            bold: true,
          },
          {
            key: 'item1',
            label: 'Punto 1',
            value: '☐ Revisar diseño y tipografía',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9.5,
            color: '#000000',
          },
          {
            key: 'item2',
            label: 'Punto 2',
            value: '☐ Confirmar márgenes 1:1',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9.5,
            color: '#000000',
          },
          {
            key: 'item3',
            label: 'Punto 3',
            value: '☐ Exportar o imprimir documento',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9.5,
            color: '#000000',
          },
        ],
      },
    },
    'footer-folio': {
      w: 140,
      h: 13,
      bg: 'transparent',
      radius: 0,
      pad: 2,
      meta: {
        presetId: 'footer-folio',
        title: 'Pie y folio',
        fields: [
          {
            key: 'folio',
            label: 'Texto de pie / folio',
            value: 'Documento oficial · Folio #001 · Generado con Print App',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9,
            color: '#000000',
          },
        ],
      },
    },
    'invoice-summary': {
      w: 84,
      h: 34,
      bg: '#FFFFFF',
      radius: 2.5,
      pad: 4,
      border: { enabled: true, color: '#000000', widthMm: 0.4, style: 'solid' },
      meta: {
        presetId: 'invoice-summary',
        title: 'Resumen de factura / totales',
        fields: [
          {
            key: 'folio',
            label: 'Folio / Referencia',
            value: 'NOTA DE VENTA · FOLIO #2026-084',
            fontFamily: '"JetBrains Mono", monospace',
            fontSizePt: 9,
            color: accentColor,
            bold: true,
          },
          {
            key: 'concept',
            label: 'Concepto',
            value: 'Servicios editoriales e impresión 1:1',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9.5,
            color: '#000000',
          },
          {
            key: 'subtotal',
            label: 'Subtotal e IVA',
            value: 'Subtotal: $1,200.00 · IVA (16%): $192.00',
            fontFamily: '"JetBrains Mono", monospace',
            fontSizePt: 8.5,
            color: '#000000',
          },
          {
            key: 'total',
            label: 'Total final',
            value: 'TOTAL: $1,392.00 MXN',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 11.5,
            color: '#000000',
            bold: true,
          },
        ],
      },
    },
    'notice-callout': {
      w: 116,
      h: 28,
      bg: '#FFFBEB',
      radius: 2.5,
      pad: 4,
      border: { enabled: true, color: '#D97706', widthMm: 0.45, style: 'solid' },
      meta: {
        presetId: 'notice-callout',
        title: 'Aviso importante / Alerta',
        fields: [
          {
            key: 'badge',
            label: 'Etiqueta de alerta',
            value: 'AVISO IMPORTANTE',
            fontFamily: '"Oswald", sans-serif',
            fontSizePt: 9.5,
            color: '#B45309',
            bold: true,
          },
          {
            key: 'headline',
            label: 'Encabezado',
            value: 'Verifica los datos antes de confirmar la impresión',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 11,
            color: '#000000',
            bold: true,
          },
          {
            key: 'details',
            label: 'Detalles',
            value: 'Documento sujeto a validación y firma de autorización.',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9,
            color: '#000000',
          },
        ],
      },
    },
    'schedule-block': {
      w: 98,
      h: 28,
      bg: '#FAF9FE',
      radius: 3,
      pad: 4,
      border: { enabled: true, color: accentColor, widthMm: 0.4, style: 'solid' },
      meta: {
        presetId: 'schedule-block',
        title: 'Agenda / Horario de evento',
        fields: [
          {
            key: 'day',
            label: 'Fecha',
            value: 'VIERNES 22 DIC',
            fontFamily: '"Montserrat", sans-serif',
            fontSizePt: 9,
            color: accentColor,
            bold: true,
          },
          {
            key: 'time',
            label: 'Horario',
            value: '10:00 — 12:30 hrs',
            fontFamily: '"JetBrains Mono", monospace',
            fontSizePt: 9,
            color: '#000000',
            bold: true,
          },
          {
            key: 'activity',
            label: 'Actividad',
            value: 'Presentación oficial de catálogo e impresión',
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
            fontSizePt: 11,
            color: '#000000',
            bold: true,
          },
          {
            key: 'location',
            label: 'Ubicación',
            value: 'Auditorio Central · Sala B',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 9,
            color: '#000000',
          },
        ],
      },
    },
    'official-stamp': {
      w: 58,
      h: 24,
      bg: 'transparent',
      radius: 2,
      pad: 2.5,
      angle: -8,
      border: { enabled: true, color: '#DC2626', widthMm: 0.7, style: 'solid' },
      meta: {
        presetId: 'official-stamp',
        title: 'Sello oficial / Revisado',
        fields: [
          {
            key: 'status',
            label: 'Estado del sello',
            value: 'APROBADO',
            fontFamily: '"Oswald", sans-serif',
            fontSizePt: 14,
            color: '#DC2626',
            bold: true,
          },
          {
            key: 'code',
            label: 'Control',
            value: 'REG-2026-OK',
            fontFamily: '"JetBrains Mono", monospace',
            fontSizePt: 8.5,
            color: '#000000',
            bold: true,
          },
          {
            key: 'date',
            label: 'Fecha sello',
            value: '22 DIC 2026',
            fontFamily: '"DM Sans", system-ui, sans-serif',
            fontSizePt: 8,
            color: '#000000',
          },
        ],
      },
    },
  };

  const spec = simpleSpecs[presetId] ?? simpleSpecs['banner-title'];
  const el: PageTextElement = {
    id: crypto.randomUUID(),
    kind: 'text',
    name: spec.meta.title,
    centerXMm: cx,
    centerYMm: cy,
    widthMm: spec.w,
    heightMm: spec.h,
    angle: spec.angle ?? 0,
    opacity: 1,
    backgroundColor: spec.bg,
    border: spec.border,
    cornerRadiusMm: spec.radius,
    paddingMm: spec.pad,
    verticalAlign: 'middle',
    html: buildHtmlFromTextTemplateMeta(spec.meta),
    textTemplateMeta: spec.meta,
    groupId,
  };
  return [el];
}
