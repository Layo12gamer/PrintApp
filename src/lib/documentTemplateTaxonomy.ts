import type { StarterProjectTemplate } from './projectTemplates';

export type DocumentHubCategoryId =
  | 'todas'
  | 'informes'
  | 'cartas'
  | 'curriculums'
  | 'propuestas'
  | 'academicos'
  | 'manuales'
  | 'documentacion'
  | 'empresariales'
  | 'facturas'
  | 'otros';

export interface DocumentHubCategoryMeta {
  id: DocumentHubCategoryId;
  label: string;
}

export const DOCUMENT_HUB_CATEGORIES: DocumentHubCategoryMeta[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'informes', label: 'Informes' },
  { id: 'cartas', label: 'Cartas' },
  { id: 'curriculums', label: 'Currículums' },
  { id: 'propuestas', label: 'Propuestas' },
  { id: 'academicos', label: 'Trabajos académicos' },
  { id: 'manuales', label: 'Manuales' },
  { id: 'documentacion', label: 'Documentación' },
  { id: 'empresariales', label: 'Documentos empresariales' },
  { id: 'facturas', label: 'Facturas y presupuestos' },
  { id: 'otros', label: 'Otros documentos' },
];

export function getDocumentTemplateHubCategory(
  tpl: StarterProjectTemplate
): Exclude<DocumentHubCategoryId, 'todas'> {
  const id = tpl.id.toLowerCase();
  const name = tpl.name.toLowerCase();

  if (id.startsWith('cv-') || name.includes('currículum') || name.includes('curriculum')) {
    return 'curriculums';
  }
  if (
    id.includes('invoice') ||
    id.includes('recibo') ||
    id.includes('cotizacion') ||
    name.includes('factura') ||
    name.includes('presupuesto') ||
    name.includes('recibo')
  ) {
    return 'facturas';
  }
  if (
    id.startsWith('carta-') ||
    id === 'p85-formal-letter' ||
    name.includes('carta ')
  ) {
    return 'cartas';
  }
  if (
    id.includes('proposal') ||
    id.includes('propuesta') ||
    id.includes('dossier') ||
    id.includes('marketing-brief') ||
    name.includes('propuesta') ||
    name.includes('dossier') ||
    name.includes('brief')
  ) {
    return 'propuestas';
  }
  if (
    id.includes('report') ||
    id.includes('portada-informe') ||
    id.includes('editorial-article') ||
    name.includes('informe') ||
    name.includes('artículo')
  ) {
    return 'informes';
  }
  if (
    id.includes('study-guide') ||
    id.includes('research-roadmap') ||
    id.includes('certificate') ||
    id.includes('diploma') ||
    name.includes('tesis') ||
    name.includes('académic') ||
    name.includes('estudio') ||
    name.includes('diploma') ||
    name.includes('certificado')
  ) {
    return 'academicos';
  }
  if (
    id.includes('brand-kit') ||
    id.includes('branding-kit') ||
    id.includes('gdd') ||
    id.includes('manual') ||
    name.includes('manual') ||
    name.includes('guía')
  ) {
    return 'manuales';
  }
  if (
    id.includes('tech-spec') ||
    id.includes('ui-wireframe') ||
    id.includes('character') ||
    id.includes('storyboard') ||
    id.includes('roadmap') ||
    name.includes('especificación') ||
    name.includes('wireframe') ||
    name.includes('ficha de personaje')
  ) {
    return 'documentacion';
  }
  if (
    id.includes('acta') ||
    id.includes('meeting') ||
    id.includes('checklist') ||
    id.includes('business-card') ||
    id.includes('hoja-titulo') ||
    name.includes('acta') ||
    name.includes('minuta') ||
    name.includes('reunión') ||
    name.includes('operativo')
  ) {
    return 'empresariales';
  }
  return 'otros';
}

export function getDocumentCategoryLabel(
  catId: DocumentHubCategoryId
): string {
  return DOCUMENT_HUB_CATEGORIES.find((c) => c.id === catId)?.label ?? 'Otros documentos';
}
