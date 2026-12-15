import type {
  CornerRadiiMm,
  FillStyle,
  PageShapeElement,
  ShapeCategory,
  ShapeKind,
  VectorPathNode,
} from '../types/print';

export type VectorIconCategory =
  | 'basicos'
  | 'geometricos'
  | 'flechas'
  | 'tecnologia'
  | 'educacion'
  | 'oficina'
  | 'papeleria'
  | 'comunicacion'
  | 'redes'
  | 'naturaleza'
  | 'decoracion'
  | 'simbolos';

export const VECTOR_ICON_CATEGORIES: Array<{
  id: 'all' | VectorIconCategory;
  label: string;
}> = [
  { id: 'all', label: 'Todo' },
  { id: 'basicos', label: 'Básicos' },
  { id: 'geometricos', label: 'Geométricos' },
  { id: 'flechas', label: 'Flechas' },
  { id: 'oficina', label: 'Oficina' },
  { id: 'papeleria', label: 'Papelería' },
  { id: 'comunicacion', label: 'Comunicación' },
  { id: 'redes', label: 'Redes' },
  { id: 'educacion', label: 'Educación' },
  { id: 'tecnologia', label: 'Tecnología' },
  { id: 'naturaleza', label: 'Naturaleza' },
  { id: 'decoracion', label: 'Decoración' },
  { id: 'simbolos', label: 'Símbolos' },
];

export interface VectorIconDef {
  key: string;
  label: string;
  category: VectorIconCategory;
  viewBox: string;
  paths: string[];
}

export const VECTOR_ICONS: VectorIconDef[] = [
  // Básicos
  {
    key: 'home',
    label: 'Inicio',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: ['M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z'],
  },
  {
    key: 'user',
    label: 'Usuario',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2',
      'M12 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    ],
  },
  {
    key: 'settings-gear',
    label: 'Ajustes',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
    ],
  },
  {
    key: 'bell',
    label: 'Campana',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9',
      'M13.73 21a2 2 0 0 1-3.46 0',
    ],
  },
  {
    key: 'search-lens',
    label: 'Buscar',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M11 3a8 8 0 1 0 0 16 8 8 0 1 0 0-16z',
      'M21 21l-4.35-4.35',
    ],
  },
  {
    key: 'check-badge',
    label: 'Verificado',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2l2.4 2.2 3.2-.5 1 3.1 2.9 1.5-.8 3.2 1.8 2.7-2.2 2.4.5 3.2-3.1 1-1.5 2.9-3.2-.8-2.7 1.8-2.4-2.2-3.2.5-1-3.1-2.9-1.5.8-3.2-1.8-2.7 2.2-2.4-.5-3.2 3.1-1L9.3 2.8l3.2.8z',
      'M9 12.5l2 2 4-4.5',
    ],
  },

  // Geométricos
  {
    key: 'geo-square',
    label: 'Cuadro',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M4 4h16v16H4z'],
  },
  {
    key: 'geo-diamond',
    label: 'Rombo',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M12 2l9 10-9 10-9-10z'],
  },
  {
    key: 'geo-hexagon',
    label: 'Hexágono',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M12 2l8.5 5v10L12 22l-8.5-5V7z'],
  },
  {
    key: 'geo-star4',
    label: 'Destello 4p',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z'],
  },
  {
    key: 'geo-rings',
    label: 'Anillos',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
      'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    ],
  },
  {
    key: 'geo-grid',
    label: 'Mosaico',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M3 3h8v8H3z', 'M13 3h8v8h-8z', 'M3 13h8v8H3z', 'M13 13h8v8h-8z'],
  },

  // Flechas
  {
    key: 'arrow-right',
    label: 'Flecha derecha',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: ['M5 12h14', 'M13 6l6 6-6 6'],
  },
  {
    key: 'arrow-left',
    label: 'Flecha izquierda',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: ['M19 12H5', 'M11 6l-6 6 6 6'],
  },
  {
    key: 'arrow-up',
    label: 'Flecha arriba',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: ['M12 19V5', 'M6 11l6-6 6 6'],
  },
  {
    key: 'arrow-down',
    label: 'Flecha abajo',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: ['M12 5v14', 'M6 13l6 6 6-6'],
  },
  {
    key: 'arrow-cycle',
    label: 'Ciclo',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: [
      'M21 12a9 9 0 0 0-15.5-6.3L3 8',
      'M3 3v5h5',
      'M3 12a9 9 0 0 0 15.5 6.3L21 16',
      'M21 21v-5h-5',
    ],
  },
  {
    key: 'arrow-turn',
    label: 'Retorno',
    category: 'flechas',
    viewBox: '0 0 24 24',
    paths: ['M9 14L4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11'],
  },

  // Oficina
  {
    key: 'calendar',
    label: 'Calendario',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M3 4h18v18H3z', 'M16 2v4', 'M8 2v4', 'M3 10h18'],
  },
  {
    key: 'clock',
    label: 'Reloj',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z', 'M12 6v6l4 2'],
  },
  {
    key: 'folder',
    label: 'Carpeta',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'],
  },
  {
    key: 'briefcase',
    label: 'Portafolio',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M2 7h20v14H2z',
      'M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2',
      'M2 13h20',
    ],
  },
  {
    key: 'clipboard',
    label: 'Lista',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
      'M8 2h8v4H8z',
      'M8 11h8',
      'M8 15h5',
    ],
  },
  {
    key: 'paperclip',
    label: 'Clip',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48',
    ],
  },

  // Papelería
  {
    key: 'scissors',
    label: 'Corte',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M6 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M20 4L8.12 15.88',
      'M14.47 14.48L20 20',
      'M8.12 8.12L12 12',
    ],
  },
  {
    key: 'tag',
    label: 'Etiqueta',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z',
      'M7 7h.01',
    ],
  },
  {
    key: 'printer',
    label: 'Impresora',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M6 9V2h12v7',
      'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2',
      'M6 14h12v8H6z',
    ],
  },
  {
    key: 'qr-frame',
    label: 'Marco QR',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M3 3h7v7H3z',
      'M14 3h7v7h-7z',
      'M3 14h7v7H3z',
      'M14 14h3v3h-3z',
      'M19 14h2v7h-7v-2',
    ],
  },
  {
    key: 'ruler',
    label: 'Regla',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M21.3 8.7l-6-6a1 1 0 0 0-1.4 0L2.7 13.9a1 1 0 0 0 0 1.4l6 6a1 1 0 0 0 1.4 0L21.3 10.1a1 1 0 0 0 0-1.4z',
      'M7.5 10.5l2 2',
      'M10.5 7.5l2 2',
      'M13.5 4.5l2 2',
    ],
  },
  {
    key: 'pencil-icon',
    label: 'Lápiz',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z',
    ],
  },

  // Comunicación
  {
    key: 'phone',
    label: 'Teléfono',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
    ],
  },
  {
    key: 'mail',
    label: 'Correo',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z',
      'M22 6l-10 7L2 6',
    ],
  },
  {
    key: 'pin',
    label: 'Ubicación',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z',
      'M12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    ],
  },
  {
    key: 'chat-bubble',
    label: 'Mensaje',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
    ],
  },
  {
    key: 'megaphone',
    label: 'Anuncio',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M3 11l18-5v12L3 14v-3z',
      'M11.6 16.8a3 3 0 1 1-5.8-1.6',
    ],
  },
  {
    key: 'globe',
    label: 'Sitio Web',
    category: 'comunicacion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z',
      'M2 12h20',
      'M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z',
    ],
  },

  // Redes sociales
  {
    key: 'social-share',
    label: 'Compartir',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: [
      'M18 5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M6 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M18 19m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M8.59 13.51l6.83 3.98',
      'M15.41 6.51l-6.82 3.98',
    ],
  },
  {
    key: 'social-thumbs',
    label: 'Me gusta',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: [
      'M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z',
      'M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3',
    ],
  },
  {
    key: 'social-camera',
    label: 'Cámara / Foto',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: [
      'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z',
      'M12 13m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    ],
  },
  {
    key: 'social-at',
    label: 'Mención @',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: [
      'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
      'M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94',
    ],
  },
  {
    key: 'social-play',
    label: 'Video',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: ['M5 3l14 9-14 9V3z'],
  },
  {
    key: 'social-bookmark',
    label: 'Guardar',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: ['M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'],
  },

  // Educación
  {
    key: 'edu-book',
    label: 'Libro',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z',
      'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z',
    ],
  },
  {
    key: 'edu-cap',
    label: 'Graduación',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M22 10v6',
      'M2 10l10-5 10 5-10 5z',
      'M6 12v5c3 3 9 3 12 0v-5',
    ],
  },
  {
    key: 'edu-bulb',
    label: 'Idea',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M9 18h6',
      'M10 22h4',
      'M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14',
    ],
  },
  {
    key: 'edu-compass',
    label: 'Brújula',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z',
      'M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z',
    ],
  },
  {
    key: 'award',
    label: 'Sello / Premio',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 8m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
      'M8.21 13.89L7 23l5-3 5 3-1.21-9.12',
    ],
  },

  // Tecnología
  {
    key: 'tech-laptop',
    label: 'Portátil',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M4 5h16v11H4z',
      'M2 19h20',
    ],
  },
  {
    key: 'tech-smartphone',
    label: 'Móvil',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z',
      'M12 18h.01',
    ],
  },
  {
    key: 'tech-wifi',
    label: 'Wi-Fi',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M5 12.55a11 11 0 0 1 14.08 0',
      'M1.42 9a16 16 0 0 1 21.16 0',
      'M8.53 16.11a6 6 0 0 1 6.95 0',
      'M12 20h.01',
    ],
  },
  {
    key: 'tech-cloud',
    label: 'Nube',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: ['M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z'],
  },
  {
    key: 'tech-bolt',
    label: 'Energía',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
  },

  // Naturaleza
  {
    key: 'nat-leaf',
    label: 'Hoja',
    category: 'naturaleza',
    viewBox: '0 0 24 24',
    paths: [
      'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z',
      'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12',
    ],
  },
  {
    key: 'nat-sun',
    label: 'Sol',
    category: 'naturaleza',
    viewBox: '0 0 24 24',
    paths: [
      'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
      'M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42',
    ],
  },
  {
    key: 'nat-moon',
    label: 'Luna',
    category: 'naturaleza',
    viewBox: '0 0 24 24',
    paths: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
  },
  {
    key: 'nat-drop',
    label: 'Gota',
    category: 'naturaleza',
    viewBox: '0 0 24 24',
    paths: ['M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'],
  },

  // Decoración
  {
    key: 'heart',
    label: 'Corazón',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
    ],
  },
  {
    key: 'deco-crown',
    label: 'Corona',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: ['M2 18h20v2H2z', 'M3 16l2-9 4.5 4.5L12 5l2.5 6.5L19 7l2 9H3z'],
  },
  {
    key: 'deco-gift',
    label: 'Regalo',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M20 12v10H4V12',
      'M2 7h20v5H2z',
      'M12 22V7',
      'M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z',
      'M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
    ],
  },
  {
    key: 'deco-star',
    label: 'Estrella',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: ['M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z'],
  },
  {
    key: 'deco-cart',
    label: 'Carrito',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
      'M20 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
      'M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6',
    ],
  },

  // Símbolos
  {
    key: 'sym-plus',
    label: 'Más',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: ['M12 5v14', 'M5 12h14'],
  },
  {
    key: 'sym-minus',
    label: 'Menos',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: ['M5 12h14'],
  },
  {
    key: 'sym-equal',
    label: 'Igual',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: ['M5 9h14', 'M5 15h14'],
  },
  {
    key: 'sym-close',
    label: 'Cruz',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: ['M18 6L6 18', 'M6 6l12 12'],
  },
  {
    key: 'sym-info',
    label: 'Información',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z',
      'M12 16v-4',
      'M12 8h.01',
    ],
  },
  {
    key: 'sym-music',
    label: 'Música',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M9 18V5l12-2v13',
      'M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
      'M18 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',
    ],
  },
  {
    key: 'signature-pen',
    label: 'Firma',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M2 19h20',
      'M4 16c2.5-3 4.5-3 6 0 1.2-2.5 2.8-2.5 4 0',
      'M15 4l5 5-8 8H7v-5l8-8z',
    ],
  },
  {
    key: 'id-badge',
    label: 'Credencial',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M4 5h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
      'M8 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
      'M5 17a3 3 0 0 1 6 0',
      'M14 10h5',
      'M14 14h4',
    ],
  },
  {
    key: 'doc-verified',
    label: 'Doc. válido',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
      'M14 2v6h6',
      'M9 15l2 2 4-4',
    ],
  },
  {
    key: 'shield-check',
    label: 'Garantía',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2l8 3v6c0 5.25-3.4 9.74-8 11-4.6-1.26-8-5.75-8-11V5l8-3z',
      'M9 12l2 2 4-4',
    ],
  },
  {
    key: 'ticket-offer',
    label: 'Cupón',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z',
      'M13 5v14',
    ],
  },
  {
    key: 'sparkles-magic',
    label: 'Destellos',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z',
      'M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16z',
    ],
  },
];

export const DECORATIVE_SYMBOLS_AND_EMOJIS: Array<{
  key: string;
  label: string;
  iconKind: 'emoji' | 'symbol';
}> = [
  { key: '★', label: 'Estrella llena', iconKind: 'symbol' },
  { key: '☆', label: 'Estrella contorno', iconKind: 'symbol' },
  { key: '✓', label: 'Palomita', iconKind: 'symbol' },
  { key: '✕', label: 'Marca X', iconKind: 'symbol' },
  { key: '❖', label: 'Ornamento', iconKind: 'symbol' },
  { key: '➜', label: 'Flecha', iconKind: 'symbol' },
  { key: '✂', label: 'Tijeras corte', iconKind: 'symbol' },
  { key: '©', label: 'Copyright', iconKind: 'symbol' },
  { key: '®', label: 'Registrado', iconKind: 'symbol' },
  { key: '🎓', label: 'Graduación', iconKind: 'emoji' },
  { key: '🎉', label: 'Celebración', iconKind: 'emoji' },
  { key: '🎈', label: 'Globo', iconKind: 'emoji' },
  { key: '📸', label: 'Fotografía', iconKind: 'emoji' },
  { key: '📄', label: 'Documento', iconKind: 'emoji' },
  { key: '🏷️', label: 'Etiqueta', iconKind: 'emoji' },
  { key: '📌', label: 'Chincheta', iconKind: 'emoji' },
];

export const SHAPE_CATEGORIES: Array<{
  id: ShapeCategory;
  label: string;
}> = [
  { id: 'basicas', label: 'Formas básicas' },
  { id: 'lineas', label: 'Líneas' },
  { id: 'diagramas', label: 'Diagramas' },
  { id: 'decorativas', label: 'Decorativas' },
];

export interface ShapeCatalogItem {
  shapeType: ShapeKind;
  label: string;
  category: ShapeCategory;
  isLineLike?: boolean;
  defaultAspect?: number; // width / height ratio
  previewSvgPaths: string[];
  previewDashed?: boolean;
}

export const SHAPE_CATALOG: ShapeCatalogItem[] = [
  // Formas básicas
  {
    shapeType: 'rect',
    label: 'Rectángulo',
    category: 'basicas',
    defaultAspect: 1.5,
    previewSvgPaths: ['M5 7H27V25H5Z'],
  },
  {
    shapeType: 'rounded-rect',
    label: 'Rect. redondeado',
    category: 'basicas',
    defaultAspect: 1.5,
    previewSvgPaths: ['M8 7H24Q27 7 27 10V22Q27 25 24 25H8Q5 25 5 22V10Q5 7 8 7Z'],
  },
  {
    shapeType: 'square',
    label: 'Cuadrado',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M7 7H25V25H7Z'],
  },
  {
    shapeType: 'circle',
    label: 'Círculo',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5Z'],
  },
  {
    shapeType: 'ellipse',
    label: 'Elipse',
    category: 'basicas',
    defaultAspect: 1.5,
    previewSvgPaths: ['M16 8A12 8 0 1 0 16 24A12 8 0 1 0 16 8Z'],
  },
  {
    shapeType: 'triangle',
    label: 'Triángulo',
    category: 'basicas',
    defaultAspect: 1.15,
    previewSvgPaths: ['M16 5L27 26H5Z'],
  },
  {
    shapeType: 'diamond',
    label: 'Rombo',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L27 16L16 28L5 16Z'],
  },
  {
    shapeType: 'pentagon',
    label: 'Pentágono',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L27 12L23 26H9L5 12Z'],
  },
  {
    shapeType: 'polygon',
    label: 'Hexágono',
    category: 'basicas',
    defaultAspect: 1.1,
    previewSvgPaths: ['M16 4L26 10V22L16 28L6 22V10Z'],
  },
  {
    shapeType: 'octagon',
    label: 'Octágono',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M11 5H21L27 11V21L21 27H11L5 21V11Z'],
  },

  // Líneas
  {
    shapeType: 'line',
    label: 'Línea sólida',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 4,
    previewSvgPaths: ['M4 16H28'],
  },
  {
    shapeType: 'dashed-line',
    label: 'Discontinua',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 4,
    previewDashed: true,
    previewSvgPaths: ['M4 16H28'],
  },
  {
    shapeType: 'arrow-line',
    label: 'Línea con flecha',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 3.2,
    previewSvgPaths: ['M4 16H26', 'M20 11L27 16L20 21'],
  },
  {
    shapeType: 'double-line',
    label: 'Doble línea',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 3.5,
    previewSvgPaths: ['M4 12H28', 'M4 20H28'],
  },
  {
    shapeType: 'connector',
    label: 'Conector',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 1.5,
    previewSvgPaths: ['M5 24H15V8H26', 'M22 5L27 8L22 11'],
  },

  // Diagramas
  {
    shapeType: 'arrow',
    label: 'Flecha bloque',
    category: 'diagramas',
    defaultAspect: 1.8,
    previewSvgPaths: ['M4 12H18V7L28 16L18 25V20H4Z'],
  },
  {
    shapeType: 'flow-process',
    label: 'Proceso',
    category: 'diagramas',
    defaultAspect: 1.6,
    previewSvgPaths: ['M5 8H27V24H5Z', 'M9 14H23', 'M9 18H19'],
  },
  {
    shapeType: 'flow-decision',
    label: 'Decisión',
    category: 'diagramas',
    defaultAspect: 1.2,
    previewSvgPaths: ['M16 5L28 16L16 27L4 16Z'],
  },
  {
    shapeType: 'flow-document',
    label: 'Documento',
    category: 'diagramas',
    defaultAspect: 1.4,
    previewSvgPaths: ['M5 6H27V22Q21 19 16 23Q11 27 5 23Z'],
  },
  {
    shapeType: 'brace-left',
    label: 'Llave',
    category: 'diagramas',
    isLineLike: true,
    defaultAspect: 0.45,
    previewSvgPaths: ['M21 5Q15 5 15 10V13Q15 16 10 16Q15 16 15 19V22Q15 27 21 27'],
  },
  {
    shapeType: 'bracket-left',
    label: 'Corchete',
    category: 'diagramas',
    isLineLike: true,
    defaultAspect: 0.45,
    previewSvgPaths: ['M21 5H12V27H21'],
  },
  {
    shapeType: 'group-box',
    label: 'Contenedor',
    category: 'diagramas',
    defaultAspect: 1.35,
    previewDashed: true,
    previewSvgPaths: ['M6 7H26V25H6Z'],
  },

  // Decorativas
  {
    shapeType: 'star',
    label: 'Estrella',
    category: 'decorativas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L19.5 11.4L27.6 12.5L21.7 18.2L23.2 26.2L16 22.3L8.8 26.2L10.3 18.2L4.4 12.5L12.5 11.4Z'],
  },
  {
    shapeType: 'speech-bubble',
    label: 'Globo diálogo',
    category: 'decorativas',
    defaultAspect: 1.35,
    previewSvgPaths: ['M7 6H25Q27 6 27 8V19Q27 21 25 21H14L8 27V21H7Q5 21 5 19V8Q5 6 7 6Z'],
  },
  {
    shapeType: 'thought-bubble',
    label: 'Nube diálogo',
    category: 'decorativas',
    defaultAspect: 1.35,
    previewSvgPaths: ['M10 19H23A4 4 0 0 0 24 11.5A5 5 0 0 0 14.5 9A4.5 4.5 0 0 0 7 13A3.5 3.5 0 0 0 10 19Z', 'M9 22A1.5 1.5 0 1 0 9 25A1.5 1.5 0 1 0 9 22Z'],
  },
  {
    shapeType: 'banner',
    label: 'Cinta / Banner',
    category: 'decorativas',
    defaultAspect: 2.1,
    previewSvgPaths: ['M4 9H28L25 16L28 23H4L7 16Z'],
  },
  {
    shapeType: 'tag-label',
    label: 'Etiqueta',
    category: 'decorativas',
    defaultAspect: 1.75,
    previewSvgPaths: ['M5 8H22L28 16L22 24H5Z'],
  },
  {
    shapeType: 'card-frame',
    label: 'Marco tarjeta',
    category: 'basicas',
    defaultAspect: 1.55,
    previewSvgPaths: ['M4 6H28V26H4Z', 'M7 9H25V23H7Z'],
  },
  {
    shapeType: 'callout-pill',
    label: 'Píldora / Insignia',
    category: 'basicas',
    defaultAspect: 2.3,
    previewSvgPaths: ['M10 9H22A7 7 0 0 1 22 23H10A7 7 0 0 1 10 9Z'],
  },
  {
    shapeType: 'cross-plus',
    label: 'Cruz / Más',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M12 5H20V12H27V20H20V27H12V20H5V12H12Z'],
  },
  {
    shapeType: 'cylinder',
    label: 'Cilindro / Base',
    category: 'diagramas',
    defaultAspect: 0.9,
    previewSvgPaths: ['M7 8A9 3.5 0 1 0 25 8A9 3.5 0 1 0 7 8V24A9 3.5 0 0 0 25 24V8'],
  },
  {
    shapeType: 'shield',
    label: 'Escudo',
    category: 'decorativas',
    defaultAspect: 0.88,
    previewSvgPaths: ['M16 4L26 8V16C26 22 21.5 26.2 16 28C10.5 26.2 6 22 6 16V8Z'],
  },
  {
    shapeType: 'seal',
    label: 'Sello / Medalla',
    category: 'decorativas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L18.7 6.8L22.5 6.2L23.5 10L27 11.8L25.8 15.5L27.5 19L24.4 21.2L24.5 25L20.8 25.8L18.8 29L16 27.2L13.2 29L11.2 25.8L7.5 25L7.6 21.2L4.5 19L6.2 15.5L5 11.8L8.5 10L9.5 6.2L13.3 6.8Z'],
  },
  {
    shapeType: 'ribbon',
    label: 'Listón',
    category: 'decorativas',
    defaultAspect: 2.2,
    previewSvgPaths: ['M4 10H28L25 16L28 22H4L7 16Z'],
  },
  {
    shapeType: 'heart-shape',
    label: 'Corazón',
    category: 'decorativas',
    defaultAspect: 1.05,
    previewSvgPaths: ['M16 26C16 26 6 19.5 6 12.2C6 8.6 8.8 6 12 6C14 6 15.3 7 16 8.4C16.7 7 18 6 20 6C23.2 6 26 8.6 26 12.2C26 19.5 16 26 16 26Z'],
  },
];

export function isLineLikeShape(shapeType: ShapeKind): boolean {
  return (
    shapeType === 'line' ||
    shapeType === 'dashed-line' ||
    shapeType === 'arrow-line' ||
    shapeType === 'double-line' ||
    shapeType === 'connector' ||
    shapeType === 'brace-left' ||
    shapeType === 'bracket-left'
  );
}

export function buildPolygonPoints(
  sides: number,
  rx: number,
  ry: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
    pts.push({
      x: Math.cos(angle) * rx,
      y: Math.sin(angle) * ry,
    });
  }
  return pts;
}

export function buildStarPoints(
  spikes: number,
  outerR: number,
  innerR: number
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    pts.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    });
  }
  return pts;
}

export function buildArrowPoints(
  w: number,
  h: number
): Array<{ x: number; y: number }> {
  const hw = w / 2;
  const hh = h / 2;
  const shaftH = hh * 0.42;
  const headX = hw * 0.25;
  return [
    { x: -hw, y: -shaftH },
    { x: headX, y: -shaftH },
    { x: headX, y: -hh },
    { x: hw, y: 0 },
    { x: headX, y: hh },
    { x: headX, y: shaftH },
    { x: -hw, y: shaftH },
  ];
}

export function normalizeCornerRadiiMm(
  source: {
    cornerRadiiMm?: CornerRadiiMm;
    cornerRadiusMm?: number;
    shapeType?: ShapeKind;
  },
  wMm: number,
  hMm: number
): CornerRadiiMm {
  const maxR = Math.max(0, Math.min(wMm, hMm) / 2);
  const clamp = (v: number) => Math.max(0, Math.min(maxR, v));
  if (source.cornerRadiiMm) {
    return {
      tl: clamp(source.cornerRadiiMm.tl || 0),
      tr: clamp(source.cornerRadiiMm.tr || 0),
      br: clamp(source.cornerRadiiMm.br || 0),
      bl: clamp(source.cornerRadiiMm.bl || 0),
    };
  }
  const base =
    source.cornerRadiusMm !== undefined
      ? source.cornerRadiusMm
      : source.shapeType === 'rounded-rect'
        ? Math.min(6, maxR)
        : 0;
  const r = clamp(base);
  return { tl: r, tr: r, br: r, bl: r };
}

export function drawRoundedRectIndividual(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radiiPx: CornerRadiiMm | number
) {
  const r: CornerRadiiMm =
    typeof radiiPx === 'number'
      ? { tl: radiiPx, tr: radiiPx, br: radiiPx, bl: radiiPx }
      : radiiPx;
  const maxR = Math.max(0, Math.min(w, h) / 2);
  const tl = Math.max(0, Math.min(maxR, r.tl));
  const tr = Math.max(0, Math.min(maxR, r.tr));
  const br = Math.max(0, Math.min(maxR, r.br));
  const bl = Math.max(0, Math.min(maxR, r.bl));

  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  else ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  else ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  else ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + tl);
  if (tl > 0) ctx.quadraticCurveTo(x, y, x + tl, y);
  else ctx.lineTo(x, y);
  ctx.closePath();
}

export function drawVectorNodesPathOnCtx(
  ctx: CanvasRenderingContext2D,
  nodes: VectorPathNode[],
  closed: boolean,
  centerXPx: number,
  centerYPx: number,
  pxPerMm: number
) {
  if (!nodes || nodes.length === 0) return;
  ctx.beginPath();
  const n0 = nodes[0];
  ctx.moveTo(centerXPx + n0.xMm * pxPerMm, centerYPx + n0.yMm * pxPerMm);

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const hasHandle =
      prev.outXMm !== undefined ||
      prev.outYMm !== undefined ||
      curr.inXMm !== undefined ||
      curr.inYMm !== undefined;
    if (hasHandle) {
      const cp1x = centerXPx + (prev.outXMm ?? prev.xMm) * pxPerMm;
      const cp1y = centerYPx + (prev.outYMm ?? prev.yMm) * pxPerMm;
      const cp2x = centerXPx + (curr.inXMm ?? curr.xMm) * pxPerMm;
      const cp2y = centerYPx + (curr.inYMm ?? curr.yMm) * pxPerMm;
      ctx.bezierCurveTo(
        cp1x,
        cp1y,
        cp2x,
        cp2y,
        centerXPx + curr.xMm * pxPerMm,
        centerYPx + curr.yMm * pxPerMm
      );
    } else {
      ctx.lineTo(centerXPx + curr.xMm * pxPerMm, centerYPx + curr.yMm * pxPerMm);
    }
  }

  if (closed && nodes.length > 2) {
    const last = nodes[nodes.length - 1];
    const first = nodes[0];
    const hasHandle =
      last.outXMm !== undefined ||
      last.outYMm !== undefined ||
      first.inXMm !== undefined ||
      first.inYMm !== undefined;
    if (hasHandle) {
      ctx.bezierCurveTo(
        centerXPx + (last.outXMm ?? last.xMm) * pxPerMm,
        centerYPx + (last.outYMm ?? last.yMm) * pxPerMm,
        centerXPx + (first.inXMm ?? first.xMm) * pxPerMm,
        centerYPx + (first.inYMm ?? first.yMm) * pxPerMm,
        centerXPx + first.xMm * pxPerMm,
        centerYPx + first.yMm * pxPerMm
      );
    }
    ctx.closePath();
  }
}

export function drawSpeechBubblePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radiusPx: number
) {
  const tailH = Math.min(h * 0.24, Math.max(8, h * 0.2));
  const bodyH = Math.max(8, h - tailH);
  const r = Math.max(0, Math.min(radiusPx, w / 2, bodyH / 2));
  const tailLeft = x + w * 0.22;
  const tailTipX = x + w * 0.14;
  const tailRight = x + w * 0.38;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + bodyH - r);
  ctx.quadraticCurveTo(x + w, y + bodyH, x + w - r, y + bodyH);
  ctx.lineTo(tailRight, y + bodyH);
  ctx.lineTo(tailTipX, y + h);
  ctx.lineTo(tailLeft, y + bodyH);
  ctx.lineTo(x + r, y + bodyH);
  ctx.quadraticCurveTo(x, y + bodyH, x, y + bodyH - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawShapePathOnCtx(
  ctx: CanvasRenderingContext2D,
  el: PageShapeElement,
  centerXPx: number,
  centerYPx: number,
  wPx: number,
  hPx: number,
  pxPerMm: number
) {
  const x = centerXPx - wPx / 2;
  const y = centerYPx - hPx / 2;

  switch (el.shapeType) {
    case 'rect':
    case 'rounded-rect':
    case 'square': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: radiiMm.tl * pxPerMm,
        tr: radiiMm.tr * pxPerMm,
        br: radiiMm.br * pxPerMm,
        bl: radiiMm.bl * pxPerMm,
      });
      break;
    }
    case 'circle':
    case 'ellipse': {
      ctx.beginPath();
      ctx.ellipse(centerXPx, centerYPx, Math.max(1, wPx / 2), Math.max(1, hPx / 2), 0, 0, Math.PI * 2);
      ctx.closePath();
      break;
    }
    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(centerXPx, y);
      ctx.lineTo(x + wPx, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.closePath();
      break;
    }
    case 'diamond':
    case 'flow-decision': {
      ctx.beginPath();
      ctx.moveTo(centerXPx, y);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.lineTo(centerXPx, y + hPx);
      ctx.lineTo(x, centerYPx);
      ctx.closePath();
      break;
    }
    case 'pentagon': {
      const pts = buildPolygonPoints(5, wPx / 2, hPx / 2);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'octagon': {
      const cutX = wPx * 0.28;
      const cutY = hPx * 0.28;
      ctx.beginPath();
      ctx.moveTo(x + cutX, y);
      ctx.lineTo(x + wPx - cutX, y);
      ctx.lineTo(x + wPx, y + cutY);
      ctx.lineTo(x + wPx, y + hPx - cutY);
      ctx.lineTo(x + wPx - cutX, y + hPx);
      ctx.lineTo(x + cutX, y + hPx);
      ctx.lineTo(x, y + hPx - cutY);
      ctx.lineTo(x, y + cutY);
      ctx.closePath();
      break;
    }
    case 'star': {
      const pts = buildStarPoints(5, Math.min(wPx, hPx) / 2, Math.min(wPx, hPx) * 0.22);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'arrow': {
      const pts = buildArrowPoints(wPx, hPx);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'polygon': {
      const pts = buildPolygonPoints(6, wPx / 2, hPx / 2);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'flow-process':
    case 'group-box': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: radiiMm.tl * pxPerMm,
        tr: radiiMm.tr * pxPerMm,
        br: radiiMm.br * pxPerMm,
        bl: radiiMm.bl * pxPerMm,
      });
      break;
    }
    case 'flow-document': {
      const waveAmp = Math.min(hPx * 0.14, 14);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx, y + hPx - waveAmp);
      ctx.quadraticCurveTo(x + wPx * 0.75, y + hPx - waveAmp * 2.2, centerXPx, y + hPx - waveAmp);
      ctx.quadraticCurveTo(x + wPx * 0.25, y + hPx + waveAmp * 0.4, x, y + hPx - waveAmp);
      ctx.closePath();
      break;
    }
    case 'banner': {
      const notch = Math.min(wPx * 0.14, hPx * 0.45);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx - notch, centerYPx);
      ctx.lineTo(x + wPx, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.lineTo(x + notch, centerYPx);
      ctx.closePath();
      break;
    }
    case 'tag-label': {
      const tipW = Math.min(wPx * 0.24, hPx * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + wPx - tipW, y);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.lineTo(x + wPx - tipW, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.closePath();
      break;
    }
    case 'speech-bubble': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      const avgR = ((radiiMm.tl + radiiMm.tr + radiiMm.br + radiiMm.bl) / 4 || 4) * pxPerMm;
      drawSpeechBubblePath(ctx, x, y, wPx, hPx, avgR);
      break;
    }
    case 'thought-bubble': {
      const bodyH = hPx * 0.8;
      const bodyR = Math.min(wPx * 0.22, bodyH * 0.42);
      drawRoundedRectIndividual(ctx, x + wPx * 0.06, y + bodyH * 0.08, wPx * 0.88, bodyH * 0.86, bodyR);
      break;
    }
    case 'arrow-line': {
      const head = Math.min(Math.max(8, hPx * 0.45), wPx * 0.35);
      ctx.beginPath();
      ctx.moveTo(x, centerYPx);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.moveTo(x + wPx - head, centerYPx - head * 0.72);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.lineTo(x + wPx - head, centerYPx + head * 0.72);
      break;
    }
    case 'double-line': {
      const offset = Math.max(2, hPx * 0.28);
      ctx.beginPath();
      ctx.moveTo(x, centerYPx - offset);
      ctx.lineTo(x + wPx, centerYPx - offset);
      ctx.moveTo(x, centerYPx + offset);
      ctx.lineTo(x + wPx, centerYPx + offset);
      break;
    }
    case 'connector': {
      const head = Math.min(8, wPx * 0.25, hPx * 0.35);
      ctx.beginPath();
      ctx.moveTo(x, y + hPx);
      ctx.lineTo(centerXPx, y + hPx);
      ctx.lineTo(centerXPx, y);
      ctx.lineTo(x + wPx, y);
      ctx.moveTo(x + wPx - head, y - head * 0.6);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx - head, y + head * 0.6);
      break;
    }
    case 'brace-left': {
      ctx.beginPath();
      ctx.moveTo(x + wPx, y);
      ctx.quadraticCurveTo(centerXPx, y, centerXPx, y + hPx * 0.24);
      ctx.lineTo(centerXPx, centerYPx - hPx * 0.08);
      ctx.quadraticCurveTo(centerXPx, centerYPx, x, centerYPx);
      ctx.quadraticCurveTo(centerXPx, centerYPx, centerXPx, centerYPx + hPx * 0.08);
      ctx.lineTo(centerXPx, y + hPx - hPx * 0.24);
      ctx.quadraticCurveTo(centerXPx, y + hPx, x + wPx, y + hPx);
      break;
    }
    case 'bracket-left': {
      ctx.beginPath();
      ctx.moveTo(x + wPx, y);
      ctx.lineTo(x + wPx * 0.25, y);
      ctx.lineTo(x + wPx * 0.25, y + hPx);
      ctx.lineTo(x + wPx, y + hPx);
      break;
    }
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(centerXPx, y);
      ctx.lineTo(x + wPx, y + hPx * 0.16);
      ctx.lineTo(x + wPx, y + hPx * 0.52);
      ctx.quadraticCurveTo(x + wPx, y + hPx * 0.84, centerXPx, y + hPx);
      ctx.quadraticCurveTo(x, y + hPx * 0.84, x, y + hPx * 0.52);
      ctx.lineTo(x, y + hPx * 0.16);
      ctx.closePath();
      break;
    }
    case 'seal': {
      const pts = buildStarPoints(12, Math.min(wPx, hPx) / 2, Math.min(wPx, hPx) * 0.41);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'ribbon': {
      const fold = Math.min(wPx * 0.14, hPx * 0.45);
      ctx.beginPath();
      ctx.moveTo(x, y + hPx * 0.14);
      ctx.lineTo(x + fold, y);
      ctx.lineTo(x + wPx - fold, y);
      ctx.lineTo(x + wPx, y + hPx * 0.14);
      ctx.lineTo(x + wPx - fold * 0.75, centerYPx);
      ctx.lineTo(x + wPx, y + hPx * 0.86);
      ctx.lineTo(x + wPx - fold, y + hPx);
      ctx.lineTo(x + fold, y + hPx);
      ctx.lineTo(x, y + hPx * 0.86);
      ctx.lineTo(x + fold * 0.75, centerYPx);
      ctx.closePath();
      break;
    }
    case 'card-frame': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: (radiiMm.tl || 2) * pxPerMm,
        tr: (radiiMm.tr || 2) * pxPerMm,
        br: (radiiMm.br || 2) * pxPerMm,
        bl: (radiiMm.bl || 2) * pxPerMm,
      });
      break;
    }
    case 'callout-pill': {
      const r = Math.min(wPx, hPx) / 2;
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, r);
      break;
    }
    case 'cylinder': {
      const ry = Math.min(hPx * 0.18, wPx * 0.25);
      ctx.beginPath();
      ctx.ellipse(centerXPx, y + ry, Math.max(1, wPx / 2), Math.max(1, ry), 0, Math.PI, 0, false);
      ctx.lineTo(x + wPx, y + hPx - ry);
      ctx.ellipse(centerXPx, y + hPx - ry, Math.max(1, wPx / 2), Math.max(1, ry), 0, 0, Math.PI, false);
      ctx.closePath();
      break;
    }
    case 'cross-plus': {
      const cx1 = x + wPx * 0.34;
      const cx2 = x + wPx * 0.66;
      const cy1 = y + hPx * 0.34;
      const cy2 = y + hPx * 0.66;
      ctx.beginPath();
      ctx.moveTo(cx1, y);
      ctx.lineTo(cx2, y);
      ctx.lineTo(cx2, cy1);
      ctx.lineTo(x + wPx, cy1);
      ctx.lineTo(x + wPx, cy2);
      ctx.lineTo(cx2, cy2);
      ctx.lineTo(cx2, y + hPx);
      ctx.lineTo(cx1, y + hPx);
      ctx.lineTo(cx1, cy2);
      ctx.lineTo(x, cy2);
      ctx.lineTo(x, cy1);
      ctx.lineTo(cx1, cy1);
      ctx.closePath();
      break;
    }
    case 'heart-shape': {
      const topY = y + hPx * 0.28;
      ctx.beginPath();
      ctx.moveTo(centerXPx, y + hPx);
      ctx.bezierCurveTo(
        x + wPx * 0.05,
        y + hPx * 0.68,
        x,
        y + hPx * 0.44,
        x,
        topY
      );
      ctx.bezierCurveTo(
        x,
        y + hPx * 0.06,
        x + wPx * 0.38,
        y,
        centerXPx,
        y + hPx * 0.22
      );
      ctx.bezierCurveTo(
        x + wPx * 0.62,
        y,
        x + wPx,
        y + hPx * 0.06,
        x + wPx,
        topY
      );
      ctx.bezierCurveTo(
        x + wPx,
        y + hPx * 0.44,
        x + wPx * 0.95,
        y + hPx * 0.68,
        centerXPx,
        y + hPx
      );
      ctx.closePath();
      break;
    }
    case 'custom-path': {
      if (el.customNodes && el.customNodes.length > 0) {
        drawVectorNodesPathOnCtx(
          ctx,
          el.customNodes,
          el.closed ?? true,
          centerXPx,
          centerYPx,
          pxPerMm
        );
      } else {
        drawRoundedRectIndividual(ctx, x, y, wPx, hPx, 0);
      }
      break;
    }
    case 'line':
    case 'dashed-line':
    default: {
      ctx.beginPath();
      ctx.moveTo(x, centerYPx);
      ctx.lineTo(x + wPx, centerYPx);
      break;
    }
  }
}

export function buildVectorNodesSvgPath(
  nodes: VectorPathNode[],
  closed: boolean,
  viewSize = 32,
  padding = 4
): string {
  if (!nodes || nodes.length === 0) return '';
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    if (n.xMm < minX) minX = n.xMm;
    if (n.xMm > maxX) maxX = n.xMm;
    if (n.yMm < minY) minY = n.yMm;
    if (n.yMm > maxY) maxY = n.yMm;
  }
  const spanX = Math.max(0.5, maxX - minX);
  const spanY = Math.max(0.5, maxY - minY);
  const avail = Math.max(4, viewSize - padding * 2);
  const scale = Math.min(avail / spanX, avail / spanY);
  const offsetX = padding + (avail - spanX * scale) / 2;
  const offsetY = padding + (avail - spanY * scale) / 2;
  const tx = (x: number) => ((x - minX) * scale + offsetX).toFixed(2);
  const ty = (y: number) => ((y - minY) * scale + offsetY).toFixed(2);

  const parts: string[] = [`M ${tx(nodes[0].xMm)} ${ty(nodes[0].yMm)}`];
  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    if (
      prev.outXMm !== undefined ||
      prev.outYMm !== undefined ||
      curr.inXMm !== undefined ||
      curr.inYMm !== undefined
    ) {
      parts.push(
        `C ${tx(prev.outXMm ?? prev.xMm)} ${ty(prev.outYMm ?? prev.yMm)}, ${tx(curr.inXMm ?? curr.xMm)} ${ty(curr.inYMm ?? curr.yMm)}, ${tx(curr.xMm)} ${ty(curr.yMm)}`
      );
    } else {
      parts.push(`L ${tx(curr.xMm)} ${ty(curr.yMm)}`);
    }
  }
  if (closed && nodes.length > 2) {
    const last = nodes[nodes.length - 1];
    const first = nodes[0];
    if (
      last.outXMm !== undefined ||
      last.outYMm !== undefined ||
      first.inXMm !== undefined ||
      first.inYMm !== undefined
    ) {
      parts.push(
        `C ${tx(last.outXMm ?? last.xMm)} ${ty(last.outYMm ?? last.yMm)}, ${tx(first.inXMm ?? first.xMm)} ${ty(first.inYMm ?? first.yMm)}, ${tx(first.xMm)} ${ty(first.yMm)}`
      );
    }
    parts.push('Z');
  }
  return parts.join(' ');
}

export function buildDrawingPointsSvgPath(
  points: Array<{ xMm: number; yMm: number }>,
  closed = false,
  viewSize = 32,
  padding = 4
): string {
  if (!points || points.length === 0) return '';
  return buildVectorNodesSvgPath(
    points.map((p) => ({ xMm: p.xMm, yMm: p.yMm })),
    closed,
    viewSize,
    padding
  );
}

export function resolveCanvasFill(
  ctx: CanvasRenderingContext2D,
  fill: FillStyle | undefined,
  x: number,
  y: number,
  w: number,
  h: number
): string | CanvasGradient | null {
  if (!fill || fill.type === 'none') return null;
  if (fill.type === 'solid') return fill.color || '#6D28D9';

  const stops =
    fill.stops && fill.stops.length >= 2
      ? [...fill.stops].sort((a, b) => a.offset - b.offset)
      : [
          { offset: 0, color: fill.color || '#6D28D9' },
          { offset: 1, color: fill.secondaryColor || '#C4B5FD' },
        ];

  if (fill.type === 'linear') {
    const rad = (((fill.angle ?? 90) - 90) * Math.PI) / 180;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const halfDiag = Math.hypot(w, h) / 2;
    const dx = Math.cos(rad) * halfDiag;
    const dy = Math.sin(rad) * halfDiag;
    const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    for (const s of stops) {
      grad.addColorStop(Math.max(0, Math.min(1, s.offset)), s.color);
    }
    return grad;
  }

  // Radial
  const rcx = x + w * (fill.radialCenterX ?? 0.5);
  const rcy = y + h * (fill.radialCenterY ?? 0.5);
  const rRadius = Math.max(1, Math.max(w, h) * 0.5 * (fill.radialRadius ?? 1));
  const grad = ctx.createRadialGradient(rcx, rcy, 0, rcx, rcy, rRadius);
  for (const s of stops) {
    grad.addColorStop(Math.max(0, Math.min(1, s.offset)), s.color);
  }
  return grad;
}
