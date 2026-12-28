import type {
  CornerRadiiMm,
  FillStyle,
  PageShapeElement,
  ShapeCategory,
  ShapeImageFill,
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
  // +24 new crisp SVG icons
  {
    key: 'trophy',
    label: 'Trofeo',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z',
      'M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
    ],
  },
  {
    key: 'award-star',
    label: 'Medalla estrella',
    category: 'educacion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 3a6 6 0 1 0 0 12 6 6 0 1 0 0-12z',
      'M8.5 14L7 21l5-2.5L17 21l-1.5-7',
      'M12 6.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z',
    ],
  },
  {
    key: 'stamp-mark',
    label: 'Sello',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M5 20h14',
      'M7 16h10a2 2 0 0 1 2 2H5a2 2 0 0 1 2-2z',
      'M12 4a3 3 0 0 0-2 5.2L9 16h6l-1-6.8A3 3 0 0 0 12 4z',
    ],
  },
  {
    key: 'lock-closed',
    label: 'Candado',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M5 11h14v10H5z',
      'M8 11V7a4 4 0 0 1 8 0v4',
    ],
  },
  {
    key: 'key-security',
    label: 'Llave',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M7.5 15.5a4.5 4.5 0 1 1 3.8-6.9L21 8l-2 3-2-1-2 2-1.5-1.5',
    ],
  },
  {
    key: 'chart-bar',
    label: 'Gráfica barras',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M3 20h18', 'M6 20V11h3v9', 'M11 20V6h3v14', 'M16 20v-7h3v7'],
  },
  {
    key: 'pie-chart',
    label: 'Pastel',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M12 3a9 9 0 1 0 9 9h-9V3z', 'M15 3.5A9 9 0 0 1 20.5 9H15V3.5z'],
  },
  {
    key: 'target-goal',
    label: 'Objetivo',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z',
      'M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12z',
      'M12 10a2 2 0 1 0 0 4 2 2 0 1 0 0-4z',
    ],
  },
  {
    key: 'rocket-launch',
    label: 'Cohete',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2',
      'M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z',
    ],
  },
  {
    key: 'mic-audio',
    label: 'Micrófono',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z',
      'M19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8',
    ],
  },
  {
    key: 'headphones',
    label: 'Audífonos',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: [
      'M3 14v-2a9 9 0 0 1 18 0v2',
      'M3 14h3v6H4a1 1 0 0 1-1-1v-5zM18 14h3v5a1 1 0 0 1-1 1h-2v-6z',
    ],
  },
  {
    key: 'camera-video',
    label: 'Cámara video',
    category: 'redes',
    viewBox: '0 0 24 24',
    paths: ['M2 7h13v10H2z', 'M15 10l6-3v10l-6-3z'],
  },
  {
    key: 'wallet-pay',
    label: 'Cartera',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M3 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3V6z', 'M16 13h2'],
  },
  {
    key: 'credit-card',
    label: 'Tarjeta',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: ['M2 5h20v14H2z', 'M2 10h20', 'M6 15h4'],
  },
  {
    key: 'package-box',
    label: 'Paquete',
    category: 'papeleria',
    viewBox: '0 0 24 24',
    paths: [
      'M12 2l8.5 5v10L12 22l-8.5-5V7L12 2z',
      'M3.5 7L12 12l8.5-5M12 12v10',
    ],
  },
  {
    key: 'truck-delivery',
    label: 'Envío',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M2 6h12v10H2zM14 9h4l3 3v4h-7',
      'M6 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
      'M17 18m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    ],
  },
  {
    key: 'store-shop',
    label: 'Tienda',
    category: 'oficina',
    viewBox: '0 0 24 24',
    paths: [
      'M3 9l2-5h14l2 5',
      'M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0',
      'M5 12v9h14v-9',
    ],
  },
  {
    key: 'coffee-cup',
    label: 'Café',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: ['M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z', 'M17 10h2a2 2 0 0 1 0 4h-2', 'M3 20h15'],
  },
  {
    key: 'flag-pin',
    label: 'Bandera',
    category: 'basicos',
    viewBox: '0 0 24 24',
    paths: ['M5 21V4h13l-2.5 4.5L18 13H5'],
  },
  {
    key: 'layers-stack',
    label: 'Capas',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 12l10 5 10-5', 'M2 17l10 5 10-5'],
  },
  {
    key: 'palette-art',
    label: 'Paleta arte',
    category: 'decoracion',
    viewBox: '0 0 24 24',
    paths: [
      'M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.2A4.8 4.8 0 0 0 22 9.7C22 6 17.5 3 12 3z',
      'M7.5 11.5h.01M9.5 7.5h.01M14.5 7.5h.01',
    ],
  },
  {
    key: 'code-brackets',
    label: 'Código',
    category: 'tecnologia',
    viewBox: '0 0 24 24',
    paths: ['M8 6L2 12l6 6', 'M16 6l6 6-6 6', 'M14 4l-4 16'],
  },
  {
    key: 'compass-rose',
    label: 'Estrella norte',
    category: 'geometricos',
    viewBox: '0 0 24 24',
    paths: ['M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z'],
  },
  {
    key: 'fingerprint',
    label: 'Huella',
    category: 'simbolos',
    viewBox: '0 0 24 24',
    paths: [
      'M12 11v4',
      'M8 10a4 4 0 0 1 8 0v3',
      'M5 12a7 7 0 0 1 14 0',
      'M9 17a6 6 0 0 0 6 0',
    ],
  },
];

export const DECORATIVE_SYMBOLS_AND_EMOJIS: Array<{
  key: string;
  label: string;
  iconKind: 'emoji' | 'symbol';
}> = [
  // Símbolos tipográficos y editoriales
  { key: '★', label: 'Estrella llena', iconKind: 'symbol' },
  { key: '☆', label: 'Estrella contorno', iconKind: 'symbol' },
  { key: '✦', label: 'Destello 4p', iconKind: 'symbol' },
  { key: '✧', label: 'Destello fino', iconKind: 'symbol' },
  { key: '✓', label: 'Palomita', iconKind: 'symbol' },
  { key: '✔', label: 'Palomita gruesa', iconKind: 'symbol' },
  { key: '✕', label: 'Marca X', iconKind: 'symbol' },
  { key: '❖', label: 'Ornamento', iconKind: 'symbol' },
  { key: '◆', label: 'Diamante', iconKind: 'symbol' },
  { key: '●', label: 'Punto grande', iconKind: 'symbol' },
  { key: '▪', label: 'Cuadro pequeño', iconKind: 'symbol' },
  { key: '➜', label: 'Flecha derecha', iconKind: 'symbol' },
  { key: '➤', label: 'Punta flecha', iconKind: 'symbol' },
  { key: '↩', label: 'Retorno', iconKind: 'symbol' },
  { key: '✂', label: 'Tijeras corte', iconKind: 'symbol' },
  { key: '✉', label: 'Sobre', iconKind: 'symbol' },
  { key: '☎', label: 'Teléfono', iconKind: 'symbol' },
  { key: '♥', label: 'Corazón', iconKind: 'symbol' },
  { key: '♦', label: 'Rombo', iconKind: 'symbol' },
  { key: '♪', label: 'Nota musical', iconKind: 'symbol' },
  { key: '©', label: 'Copyright', iconKind: 'symbol' },
  { key: '®', label: 'Registrado', iconKind: 'symbol' },
  { key: '™', label: 'Marca', iconKind: 'symbol' },
  { key: '§', label: 'Sección', iconKind: 'symbol' },
  // Emojis curados para impresión, diplomas, eventos y tarjetas
  { key: '🎓', label: 'Graduación', iconKind: 'emoji' },
  { key: '🏆', label: 'Trofeo', iconKind: 'emoji' },
  { key: '🥇', label: 'Medalla oro', iconKind: 'emoji' },
  { key: '🎉', label: 'Celebración', iconKind: 'emoji' },
  { key: '🎈', label: 'Globo', iconKind: 'emoji' },
  { key: '🎁', label: 'Regalo', iconKind: 'emoji' },
  { key: '📸', label: 'Fotografía', iconKind: 'emoji' },
  { key: '🖼️', label: 'Cuadro', iconKind: 'emoji' },
  { key: '📄', label: 'Documento', iconKind: 'emoji' },
  { key: '📋', label: 'Portapapeles', iconKind: 'emoji' },
  { key: '🏷️', label: 'Etiqueta', iconKind: 'emoji' },
  { key: '📌', label: 'Chincheta', iconKind: 'emoji' },
  { key: '📍', label: 'Ubicación', iconKind: 'emoji' },
  { key: '📅', label: 'Calendario', iconKind: 'emoji' },
  { key: '⏰', label: 'Reloj', iconKind: 'emoji' },
  { key: '✅', label: 'Confirmado', iconKind: 'emoji' },
  { key: '⚠️', label: 'Aviso', iconKind: 'emoji' },
  { key: '💡', label: 'Idea', iconKind: 'emoji' },
  { key: '🔥', label: 'Destacado', iconKind: 'emoji' },
  { key: '🚀', label: 'Lanzamiento', iconKind: 'emoji' },
  { key: '💼', label: 'Negocio', iconKind: 'emoji' },
  { key: '🖊️', label: 'Firma / Pluma', iconKind: 'emoji' },
  { key: '📞', label: 'Contacto', iconKind: 'emoji' },
  { key: '📧', label: 'Correo', iconKind: 'emoji' },
  { key: '🌐', label: 'Sitio Web', iconKind: 'emoji' },
  { key: '❤️', label: 'Amor', iconKind: 'emoji' },
  { key: '🌸', label: 'Flor', iconKind: 'emoji' },
  { key: '🌿', label: 'Hoja', iconKind: 'emoji' },
  { key: '👑', label: 'Corona', iconKind: 'emoji' },
  { key: '💎', label: 'Diamante', iconKind: 'emoji' },
];

export const SHAPE_CATEGORIES: Array<{
  id: ShapeCategory;
  label: string;
}> = [
  { id: 'basicas', label: 'Formas básicas' },
  { id: 'lineas', label: 'Líneas' },
  { id: 'diagramas', label: 'Diagramas' },
  { id: 'decorativas', label: 'Decorativas' },
  { id: 'marcos', label: 'Marcos' },
  { id: 'cuadros', label: 'Cuadros' },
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

  // Marcos (contenedores decorativos de borde sin relleno opaco por defecto)
  {
    shapeType: 'marco-clasico',
    label: 'Marco clásico',
    category: 'marcos',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 6H28V26H4Z', 'M7.5 9.5H24.5V22.5H7.5Z'],
  },
  {
    shapeType: 'marco-doble',
    label: 'Marco doble',
    category: 'marcos',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 6H28V26H4Z', 'M6.8 8.8H25.2V23.2H6.8Z'],
  },
  {
    shapeType: 'marco-esquinas',
    label: 'Marco esquinas',
    category: 'marcos',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 11V6H10', 'M22 6H28V11', 'M28 21V26H22', 'M10 26H4V21'],
  },
  {
    shapeType: 'marco-polaroid',
    label: 'Marco Polaroid',
    category: 'marcos',
    defaultAspect: 0.82,
    previewSvgPaths: ['M6 4H26V28H6Z', 'M8.5 6.5H23.5V21H8.5Z'],
  },
  {
    shapeType: 'marco-sello',
    label: 'Marco sello',
    category: 'marcos',
    defaultAspect: 1.25,
    previewDashed: true,
    previewSvgPaths: ['M4 6H28V26H4Z', 'M7 9H25V23H7Z'],
  },
  {
    shapeType: 'marco-arco',
    label: 'Marco arco',
    category: 'marcos',
    defaultAspect: 0.85,
    previewSvgPaths: ['M6 27V14A10 10 0 0 1 26 14V27Z', 'M9 24.5V14.5A7 7 0 0 1 23 14.5V24.5Z'],
  },
  {
    shapeType: 'marco-punteado',
    label: 'Marco costura',
    category: 'marcos',
    defaultAspect: 1.35,
    previewDashed: true,
    previewSvgPaths: ['M7 6H25Q28 6 28 9V23Q28 26 25 26H7Q4 26 4 23V9Q4 6 7 6Z'],
  },

  // Cuadros (formas contenedor con imagen recortada dentro)
  {
    shapeType: 'cuadro-rect',
    label: 'Cuadro rect.',
    category: 'cuadros',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 6H28V26H4Z'],
  },
  {
    shapeType: 'cuadro-redondeado',
    label: 'Cuadro suave',
    category: 'cuadros',
    defaultAspect: 1.35,
    previewSvgPaths: ['M8 6H24Q28 6 28 10V22Q28 26 24 26H8Q4 26 4 22V10Q4 6 8 6Z'],
  },
  {
    shapeType: 'cuadro-circulo',
    label: 'Cuadro círculo',
    category: 'cuadros',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4A12 12 0 1 0 16 28A12 12 0 1 0 16 4Z'],
  },
  {
    shapeType: 'cuadro-arco',
    label: 'Cuadro arco',
    category: 'cuadros',
    defaultAspect: 0.85,
    previewSvgPaths: ['M6 27V14A10 10 0 0 1 26 14V27Z'],
  },
  {
    shapeType: 'cuadro-rombo',
    label: 'Cuadro rombo',
    category: 'cuadros',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L28 16L16 28L4 16Z'],
  },
  {
    shapeType: 'cuadro-hexagono',
    label: 'Cuadro hexágono',
    category: 'cuadros',
    defaultAspect: 1.08,
    previewSvgPaths: ['M16 4L26.5 10V22L16 28L5.5 22V10Z'],
  },
  {
    shapeType: 'cuadro-estrella',
    label: 'Cuadro estrella',
    category: 'cuadros',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4L19.5 11.4L27.6 12.5L21.7 18.2L23.2 26.2L16 22.3L8.8 26.2L10.3 18.2L4.4 12.5L12.5 11.4Z'],
  },
  {
    shapeType: 'cuadro-corazon',
    label: 'Cuadro corazón',
    category: 'cuadros',
    defaultAspect: 1.05,
    previewSvgPaths: ['M16 26C16 26 6 19.5 6 12.2C6 8.6 8.8 6 12 6C14 6 15.3 7 16 8.4C16.7 7 18 6 20 6C23.2 6 26 8.6 26 12.2C26 19.5 16 26 16 26Z'],
  },
  {
    shapeType: 'cuadro-escudo',
    label: 'Cuadro escudo',
    category: 'cuadros',
    defaultAspect: 0.88,
    previewSvgPaths: ['M16 4L26 8V16C26 22 21.5 26.2 16 28C10.5 26.2 6 22 6 16V8Z'],
  },
  {
    shapeType: 'cuadro-polaroid',
    label: 'Cuadro Polaroid',
    category: 'cuadros',
    defaultAspect: 0.82,
    previewSvgPaths: ['M6 4H26V28H6Z', 'M8.5 6.5H23.5V21H8.5Z'],
  },
  // 13 New Shapes, Marcos & Cuadros (v7.5.1)
  {
    shapeType: 'parallelogram',
    label: 'Paralelogramo',
    category: 'basicas',
    defaultAspect: 1.6,
    previewSvgPaths: ['M9 7H28L23 25H4Z'],
  },
  {
    shapeType: 'trapezoid',
    label: 'Trapecio',
    category: 'basicas',
    defaultAspect: 1.55,
    previewSvgPaths: ['M9 7H23L28 25H4Z'],
  },
  {
    shapeType: 'ring-donut',
    label: 'Anillo / Dona',
    category: 'basicas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4A12 12 0 1 0 16 28A12 12 0 1 0 16 4Z', 'M16 10A6 6 0 1 1 16 22A6 6 0 1 1 16 10Z'],
  },
  {
    shapeType: 'arrow-double',
    label: 'Flecha doble',
    category: 'diagramas',
    defaultAspect: 2.1,
    previewSvgPaths: ['M4 16L10 9V13H22V9L28 16L22 23V19H10V23Z'],
  },
  {
    shapeType: 'divider-ornament',
    label: 'Separador',
    category: 'lineas',
    isLineLike: true,
    defaultAspect: 5,
    previewSvgPaths: ['M3 16H12L16 11L20 16H29', 'M12 16L16 21L20 16'],
  },
  {
    shapeType: 'burst-12',
    label: 'Explosión 12p',
    category: 'decorativas',
    defaultAspect: 1,
    previewSvgPaths: ['M16 3L19 9L25.5 6.5L23.5 13L29.5 16L23.5 19L25.5 25.5L19 23L16 29L13 23L6.5 25.5L8.5 19L2.5 16L8.5 13L6.5 6.5L13 9Z'],
  },
  {
    shapeType: 'crescent',
    label: 'Luna creciente',
    category: 'decorativas',
    defaultAspect: 0.9,
    previewSvgPaths: ['M21 6A11 11 0 1 0 21 26A8.5 8.5 0 1 1 21 6Z'],
  },
  {
    shapeType: 'marco-moderno',
    label: 'Marco moderno',
    category: 'marcos',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 6H28V26H4Z', 'M8 10H24V22H8Z', 'M4 16H8M24 16H28M16 6V10M16 22V26'],
  },
  {
    shapeType: 'marco-circular',
    label: 'Marco circular',
    category: 'marcos',
    defaultAspect: 1,
    previewSvgPaths: ['M16 4A12 12 0 1 0 16 28A12 12 0 1 0 16 4Z', 'M16 7.5A8.5 8.5 0 1 0 16 24.5A8.5 8.5 0 1 0 16 7.5Z'],
  },
  {
    shapeType: 'cuadro-octagono',
    label: 'Cuadro octágono',
    category: 'cuadros',
    defaultAspect: 1,
    previewSvgPaths: ['M11 4H21L28 11V21L21 28H11L4 21V11Z'],
  },
  {
    shapeType: 'cuadro-burst',
    label: 'Cuadro destello',
    category: 'cuadros',
    defaultAspect: 1,
    previewSvgPaths: ['M16 3L19 9L25.5 6.5L23.5 13L29.5 16L23.5 19L25.5 25.5L19 23L16 29L13 23L6.5 25.5L8.5 19L2.5 16L8.5 13L6.5 6.5L13 9Z'],
  },
  {
    shapeType: 'cuadro-banderin',
    label: 'Cuadro banderín',
    category: 'cuadros',
    defaultAspect: 0.9,
    previewSvgPaths: ['M5 4H27V27L16 21L5 27Z'],
  },
  {
    shapeType: 'cuadro-nube',
    label: 'Cuadro nube',
    category: 'cuadros',
    defaultAspect: 1.35,
    previewSvgPaths: ['M8 23H24A4.5 4.5 0 0 0 24.5 14A6 6 0 0 0 13 10.5A5 5 0 0 0 5.5 15.5A4 4 0 0 0 8 23Z'],
  },
  // Nuevas formas y bordes v8.5.0
  {
    shapeType: 'borde-esquinas-doble',
    label: 'Esquinas dobles',
    category: 'marcos',
    defaultAspect: 1.35,
    previewSvgPaths: ['M4 12V5H11', 'M21 5H28V12', 'M28 20V27H21', 'M11 27H4V20', 'M8 9H24V23H8Z'],
  },
  {
    shapeType: 'borde-editorial',
    label: 'Borde editorial',
    category: 'marcos',
    defaultAspect: 1.4,
    previewSvgPaths: ['M4 6H28', 'M4 9H28', 'M4 23H28', 'M4 26H28'],
  },
  {
    shapeType: 'borde-tech',
    label: 'Marco HUD / Tech',
    category: 'marcos',
    defaultAspect: 1.4,
    previewSvgPaths: ['M8 5H28V23L24 27H4V9Z', 'M4 14H8M24 5V9'],
  },
  {
    shapeType: 'borde-organico',
    label: 'Marco cápsula doble',
    category: 'marcos',
    defaultAspect: 1.5,
    previewSvgPaths: ['M10 6H22A8 8 0 0 1 22 26H10A8 8 0 0 1 10 6Z', 'M11 9H21A5 5 0 0 1 21 23H11A5 5 0 0 1 11 9Z'],
  },
  {
    shapeType: 'ticket-corte',
    label: 'Ticket / Cupón',
    category: 'decorativas',
    defaultAspect: 1.9,
    previewSvgPaths: ['M4 8H28V13A3 3 0 0 0 28 19V24H4V19A3 3 0 0 0 4 13Z'],
  },
  {
    shapeType: 'insignia-heraldica',
    label: 'Insignia / Crest',
    category: 'decorativas',
    defaultAspect: 1.15,
    previewSvgPaths: ['M6 5H26V17C26 22 21 26 16 28C11 26 6 22 6 17Z', 'M10 9H22V16C22 19.5 19 22 16 23.5C13 22 10 19.5 10 16Z'],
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
    shapeType === 'bracket-left' ||
    shapeType === 'divider-ornament'
  );
}

export function isMarcoShape(shapeType: ShapeKind): boolean {
  return (
    shapeType === 'marco-clasico' ||
    shapeType === 'marco-doble' ||
    shapeType === 'marco-esquinas' ||
    shapeType === 'marco-polaroid' ||
    shapeType === 'marco-sello' ||
    shapeType === 'marco-arco' ||
    shapeType === 'marco-punteado' ||
    shapeType === 'marco-moderno' ||
    shapeType === 'marco-circular' ||
    shapeType === 'borde-esquinas-doble' ||
    shapeType === 'borde-editorial' ||
    shapeType === 'borde-tech' ||
    shapeType === 'borde-organico'
  );
}

export function isCuadroShape(shapeType: ShapeKind): boolean {
  return (
    shapeType === 'cuadro-rect' ||
    shapeType === 'cuadro-redondeado' ||
    shapeType === 'cuadro-circulo' ||
    shapeType === 'cuadro-arco' ||
    shapeType === 'cuadro-rombo' ||
    shapeType === 'cuadro-hexagono' ||
    shapeType === 'cuadro-octagono' ||
    shapeType === 'cuadro-estrella' ||
    shapeType === 'cuadro-burst' ||
    shapeType === 'cuadro-corazon' ||
    shapeType === 'cuadro-escudo' ||
    shapeType === 'cuadro-banderin' ||
    shapeType === 'cuadro-nube' ||
    shapeType === 'cuadro-polaroid'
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
  pxPerMmX: number,
  pxPerMmY: number = pxPerMmX
) {
  if (!nodes || nodes.length === 0) return;
  ctx.beginPath();
  const n0 = nodes[0];
  ctx.moveTo(centerXPx + n0.xMm * pxPerMmX, centerYPx + n0.yMm * pxPerMmY);

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    const hasHandle =
      prev.outXMm !== undefined ||
      prev.outYMm !== undefined ||
      curr.inXMm !== undefined ||
      curr.inYMm !== undefined;
    if (hasHandle) {
      const cp1x = centerXPx + (prev.outXMm ?? prev.xMm) * pxPerMmX;
      const cp1y = centerYPx + (prev.outYMm ?? prev.yMm) * pxPerMmY;
      const cp2x = centerXPx + (curr.inXMm ?? curr.xMm) * pxPerMmX;
      const cp2y = centerYPx + (curr.inYMm ?? curr.yMm) * pxPerMmY;
      ctx.bezierCurveTo(
        cp1x,
        cp1y,
        cp2x,
        cp2y,
        centerXPx + curr.xMm * pxPerMmX,
        centerYPx + curr.yMm * pxPerMmY
      );
    } else {
      ctx.lineTo(centerXPx + curr.xMm * pxPerMmX, centerYPx + curr.yMm * pxPerMmY);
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
        centerXPx + (last.outXMm ?? last.xMm) * pxPerMmX,
        centerYPx + (last.outYMm ?? last.yMm) * pxPerMmY,
        centerXPx + (first.inXMm ?? first.xMm) * pxPerMmX,
        centerYPx + (first.inYMm ?? first.yMm) * pxPerMmY,
        centerXPx + first.xMm * pxPerMmX,
        centerYPx + first.yMm * pxPerMmY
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

function drawRoundedPolygonPath(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  radiusPx: number
) {
  if (points.length < 3 || radiusPx <= 0.01) {
    ctx.beginPath();
    points.forEach((point, index) =>
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)
    );
    ctx.closePath();
    return;
  }

  const corners = points.map((point, index) => {
    const prev = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const prevLength = Math.hypot(prev.x - point.x, prev.y - point.y);
    const nextLength = Math.hypot(next.x - point.x, next.y - point.y);
    const cut = Math.min(radiusPx, prevLength * 0.45, nextLength * 0.45);
    const toPrev = { x: point.x + ((prev.x - point.x) / Math.max(0.001, prevLength)) * cut,
      y: point.y + ((prev.y - point.y) / Math.max(0.001, prevLength)) * cut };
    const toNext = { x: point.x + ((next.x - point.x) / Math.max(0.001, nextLength)) * cut,
      y: point.y + ((next.y - point.y) / Math.max(0.001, nextLength)) * cut };
    return { point, toPrev, toNext };
  });

  ctx.beginPath();
  const first = corners[0];
  ctx.moveTo(first.toPrev.x, first.toPrev.y);
  for (let step = 0; step < corners.length; step++) {
    const corner = corners[step];
    ctx.quadraticCurveTo(corner.point.x, corner.point.y, corner.toNext.x, corner.toNext.y);
    const next = corners[(step + 1) % corners.length];
    ctx.lineTo(next.toPrev.x, next.toPrev.y);
  }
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
      drawRoundedPolygonPath(ctx, [
        { x: centerXPx, y }, { x: x + wPx, y: y + hPx }, { x, y: y + hPx },
      ], (el.cornerRadiusMm ?? 0) * pxPerMm);
      break;
    }
    case 'diamond':
    case 'flow-decision': {
      drawRoundedPolygonPath(ctx, [
        { x: centerXPx, y }, { x: x + wPx, y: centerYPx },
        { x: centerXPx, y: y + hPx }, { x, y: centerYPx },
      ], (el.cornerRadiusMm ?? 0) * pxPerMm);
      break;
    }
    case 'pentagon': {
      const pts = buildPolygonPoints(5, wPx / 2, hPx / 2);
      drawRoundedPolygonPath(ctx, pts.map((p) => ({ x: centerXPx + p.x, y: centerYPx + p.y })), (el.cornerRadiusMm ?? 0) * pxPerMm);
      break;
    }
    case 'octagon': {
      const cutX = wPx * 0.28;
      const cutY = hPx * 0.28;
      drawRoundedPolygonPath(ctx, [
        { x: x + cutX, y }, { x: x + wPx - cutX, y }, { x: x + wPx, y: y + cutY },
        { x: x + wPx, y: y + hPx - cutY }, { x: x + wPx - cutX, y: y + hPx },
        { x: x + cutX, y: y + hPx }, { x, y: y + hPx - cutY }, { x, y: y + cutY },
      ], (el.cornerRadiusMm ?? 0) * pxPerMm);
      break;
    }
    case 'star': {
      const pts = buildStarPoints(5, Math.min(wPx, hPx) / 2, Math.min(wPx, hPx) * 0.22);
      drawRoundedPolygonPath(ctx, pts.map((p) => ({ x: centerXPx + p.x, y: centerYPx + p.y })), (el.cornerRadiusMm ?? 0) * pxPerMm);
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
      drawRoundedPolygonPath(ctx, [
        { x, y }, { x: x + wPx, y }, { x: x + wPx - notch, y: centerYPx },
        { x: x + wPx, y: y + hPx }, { x, y: y + hPx }, { x: x + notch, y: centerYPx },
      ], (el.cornerRadiusMm ?? 0) * pxPerMm);
      break;
    }
    case 'tag-label': {
      const tipW = Math.min(wPx * 0.24, hPx * 0.6);
      drawRoundedPolygonPath(ctx, [
        { x, y }, { x: x + wPx - tipW, y }, { x: x + wPx, y: centerYPx },
        { x: x + wPx - tipW, y: y + hPx }, { x, y: y + hPx },
      ], (el.cornerRadiusMm ?? 0) * pxPerMm);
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
    case 'marco-clasico':
    case 'marco-doble':
    case 'marco-esquinas':
    case 'marco-polaroid':
    case 'marco-punteado':
    case 'cuadro-rect':
    case 'cuadro-polaroid': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: radiiMm.tl * pxPerMm,
        tr: radiiMm.tr * pxPerMm,
        br: radiiMm.br * pxPerMm,
        bl: radiiMm.bl * pxPerMm,
      });
      break;
    }
    case 'marco-sello': {
      const step = Math.max(8, Math.min(wPx, hPx) * 0.11);
      const nx = Math.max(4, Math.round(wPx / step));
      const ny = Math.max(4, Math.round(hPx / step));
      const dx = wPx / nx;
      const dy = hPx / ny;
      const tooth = Math.min(dx, dy) * 0.28;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i < nx; i++) {
        ctx.quadraticCurveTo(x + (i + 0.5) * dx, y + tooth, x + (i + 1) * dx, y);
      }
      for (let j = 0; j < ny; j++) {
        ctx.quadraticCurveTo(x + wPx - tooth, y + (j + 0.5) * dy, x + wPx, y + (j + 1) * dy);
      }
      for (let i = nx - 1; i >= 0; i--) {
        ctx.quadraticCurveTo(x + (i + 0.5) * dx, y + hPx - tooth, x + i * dx, y + hPx);
      }
      for (let j = ny - 1; j >= 0; j--) {
        ctx.quadraticCurveTo(x + tooth, y + (j + 0.5) * dy, x, y + j * dy);
      }
      ctx.closePath();
      break;
    }
    case 'cuadro-redondeado': {
      const hasCustom =
        el.cornerRadiiMm || (el.cornerRadiusMm !== undefined && el.cornerRadiusMm > 0);
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      const defaultR = Math.min(wPx, hPx) * 0.18;
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, hasCustom
        ? {
            tl: radiiMm.tl * pxPerMm,
            tr: radiiMm.tr * pxPerMm,
            br: radiiMm.br * pxPerMm,
            bl: radiiMm.bl * pxPerMm,
          }
        : defaultR);
      break;
    }
    case 'cuadro-circulo': {
      ctx.beginPath();
      ctx.ellipse(
        centerXPx,
        centerYPx,
        Math.max(1, wPx / 2),
        Math.max(1, hPx / 2),
        0,
        0,
        Math.PI * 2
      );
      ctx.closePath();
      break;
    }
    case 'marco-arco':
    case 'cuadro-arco': {
      const archH = Math.min(hPx * 0.55, wPx * 0.5);
      ctx.beginPath();
      ctx.moveTo(x, y + hPx);
      ctx.lineTo(x, y + archH);
      ctx.ellipse(
        centerXPx,
        y + archH,
        Math.max(1, wPx / 2),
        Math.max(1, archH),
        0,
        Math.PI,
        0,
        false
      );
      ctx.lineTo(x + wPx, y + hPx);
      ctx.closePath();
      break;
    }
    case 'cuadro-rombo': {
      ctx.beginPath();
      ctx.moveTo(centerXPx, y);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.lineTo(centerXPx, y + hPx);
      ctx.lineTo(x, centerYPx);
      ctx.closePath();
      break;
    }
    case 'cuadro-hexagono': {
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
    case 'cuadro-estrella': {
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
    case 'cuadro-corazon': {
      const topY = y + hPx * 0.28;
      ctx.beginPath();
      ctx.moveTo(centerXPx, y + hPx);
      ctx.bezierCurveTo(x + wPx * 0.05, y + hPx * 0.68, x, y + hPx * 0.44, x, topY);
      ctx.bezierCurveTo(x, y + hPx * 0.06, x + wPx * 0.38, y, centerXPx, y + hPx * 0.22);
      ctx.bezierCurveTo(x + wPx * 0.62, y, x + wPx, y + hPx * 0.06, x + wPx, topY);
      ctx.bezierCurveTo(x + wPx, y + hPx * 0.44, x + wPx * 0.95, y + hPx * 0.68, centerXPx, y + hPx);
      ctx.closePath();
      break;
    }
    case 'cuadro-escudo': {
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
    case 'parallelogram': {
      const skew = wPx * 0.2;
      ctx.beginPath();
      ctx.moveTo(x + skew, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx - skew, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.closePath();
      break;
    }
    case 'trapezoid': {
      const inset = wPx * 0.18;
      ctx.beginPath();
      ctx.moveTo(x + inset, y);
      ctx.lineTo(x + wPx - inset, y);
      ctx.lineTo(x + wPx, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.closePath();
      break;
    }
    case 'ring-donut': {
      const rxOuter = Math.max(2, wPx / 2);
      const ryOuter = Math.max(2, hPx / 2);
      ctx.beginPath();
      ctx.ellipse(centerXPx, centerYPx, rxOuter, ryOuter, 0, 0, Math.PI * 2);
      ctx.moveTo(centerXPx + rxOuter * 0.52, centerYPx);
      ctx.ellipse(centerXPx, centerYPx, rxOuter * 0.52, ryOuter * 0.52, 0, 0, Math.PI * 2, true);
      ctx.closePath();
      break;
    }
    case 'arrow-double': {
      const hw = wPx / 2;
      const hh = hPx / 2;
      const headW = Math.min(wPx * 0.24, hPx * 0.65);
      const shaftH = hh * 0.42;
      ctx.beginPath();
      ctx.moveTo(centerXPx - hw, centerYPx);
      ctx.lineTo(centerXPx - hw + headW, centerYPx - hh);
      ctx.lineTo(centerXPx - hw + headW, centerYPx - shaftH);
      ctx.lineTo(centerXPx + hw - headW, centerYPx - shaftH);
      ctx.lineTo(centerXPx + hw - headW, centerYPx - hh);
      ctx.lineTo(centerXPx + hw, centerYPx);
      ctx.lineTo(centerXPx + hw - headW, centerYPx + hh);
      ctx.lineTo(centerXPx + hw - headW, centerYPx + shaftH);
      ctx.lineTo(centerXPx - hw + headW, centerYPx + shaftH);
      ctx.lineTo(centerXPx - hw + headW, centerYPx + hh);
      ctx.closePath();
      break;
    }
    case 'divider-ornament': {
      const diamond = Math.min(hPx * 0.42, wPx * 0.08, 12);
      ctx.beginPath();
      ctx.moveTo(x, centerYPx);
      ctx.lineTo(centerXPx - diamond * 1.4, centerYPx);
      ctx.moveTo(centerXPx + diamond * 1.4, centerYPx);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.moveTo(centerXPx, centerYPx - diamond);
      ctx.lineTo(centerXPx + diamond, centerYPx);
      ctx.lineTo(centerXPx, centerYPx + diamond);
      ctx.lineTo(centerXPx - diamond, centerYPx);
      ctx.closePath();
      break;
    }
    case 'burst-12':
    case 'cuadro-burst': {
      const outer = Math.min(wPx, hPx) / 2;
      const pts = buildStarPoints(12, outer, outer * 0.64);
      ctx.beginPath();
      pts.forEach((p, idx) =>
        idx === 0
          ? ctx.moveTo(centerXPx + p.x, centerYPx + p.y)
          : ctx.lineTo(centerXPx + p.x, centerYPx + p.y)
      );
      ctx.closePath();
      break;
    }
    case 'crescent': {
      const r = Math.min(wPx, hPx) / 2;
      ctx.beginPath();
      ctx.arc(centerXPx, centerYPx, r, Math.PI * 0.25, Math.PI * 1.75, false);
      ctx.quadraticCurveTo(centerXPx - r * 0.08, centerYPx, centerXPx + Math.cos(Math.PI * 0.25) * r, centerYPx + Math.sin(Math.PI * 0.25) * r);
      ctx.closePath();
      break;
    }
    case 'marco-moderno': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: radiiMm.tl * pxPerMm,
        tr: radiiMm.tr * pxPerMm,
        br: radiiMm.br * pxPerMm,
        bl: radiiMm.bl * pxPerMm,
      });
      break;
    }
    case 'marco-circular': {
      ctx.beginPath();
      ctx.ellipse(centerXPx, centerYPx, Math.max(1, wPx / 2), Math.max(1, hPx / 2), 0, 0, Math.PI * 2);
      ctx.closePath();
      break;
    }
    case 'cuadro-octagono': {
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
    case 'cuadro-banderin': {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx, y + hPx);
      ctx.lineTo(centerXPx, y + hPx * 0.74);
      ctx.lineTo(x, y + hPx);
      ctx.closePath();
      break;
    }
    case 'cuadro-nube': {
      ctx.beginPath();
      ctx.moveTo(x + wPx * 0.22, y + hPx * 0.84);
      ctx.bezierCurveTo(x, y + hPx * 0.84, x, y + hPx * 0.44, x + wPx * 0.2, y + hPx * 0.42);
      ctx.bezierCurveTo(x + wPx * 0.22, y + hPx * 0.14, x + wPx * 0.56, y + hPx * 0.08, x + wPx * 0.66, y + hPx * 0.28);
      ctx.bezierCurveTo(x + wPx * 0.88, y + hPx * 0.22, x + wPx * 1.02, y + hPx * 0.5, x + wPx * 0.88, y + hPx * 0.7);
      ctx.bezierCurveTo(x + wPx * 0.94, y + hPx * 0.86, x + wPx * 0.76, y + hPx * 0.84, x + wPx * 0.22, y + hPx * 0.84);
      ctx.closePath();
      break;
    }
    case 'borde-tech': {
      const cut = Math.max(6, Math.min(wPx, hPx) * 0.14);
      ctx.beginPath();
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx, y + hPx - cut);
      ctx.lineTo(x + wPx - cut, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.lineTo(x, y + cut);
      ctx.closePath();
      break;
    }
    case 'borde-esquinas-doble':
    case 'borde-editorial': {
      const radiiMm = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, {
        tl: radiiMm.tl * pxPerMm,
        tr: radiiMm.tr * pxPerMm,
        br: radiiMm.br * pxPerMm,
        bl: radiiMm.bl * pxPerMm,
      });
      break;
    }
    case 'borde-organico': {
      const r = Math.min(wPx, hPx) * 0.36;
      drawRoundedRectIndividual(ctx, x, y, wPx, hPx, r);
      break;
    }
    case 'ticket-corte': {
      const notch = Math.max(5, Math.min(hPx * 0.2, wPx * 0.08));
      const r = Math.min(6, hPx * 0.12);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + wPx - r, y);
      ctx.quadraticCurveTo(x + wPx, y, x + wPx, y + r);
      ctx.lineTo(x + wPx, centerYPx - notch);
      ctx.arc(x + wPx, centerYPx, notch, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(x + wPx, y + hPx - r);
      ctx.quadraticCurveTo(x + wPx, y + hPx, x + wPx - r, y + hPx);
      ctx.lineTo(x + r, y + hPx);
      ctx.quadraticCurveTo(x, y + hPx, x, y + hPx - r);
      ctx.lineTo(x, centerYPx + notch);
      ctx.arc(x, centerYPx, notch, Math.PI / 2, -Math.PI / 2, true);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      break;
    }
    case 'insignia-heraldica': {
      ctx.beginPath();
      ctx.moveTo(x + wPx * 0.1, y);
      ctx.lineTo(x + wPx * 0.9, y);
      ctx.lineTo(x + wPx * 0.9, y + hPx * 0.56);
      ctx.bezierCurveTo(x + wPx * 0.9, y + hPx * 0.82, x + wPx * 0.66, y + hPx * 0.94, centerXPx, y + hPx);
      ctx.bezierCurveTo(x + wPx * 0.34, y + hPx * 0.94, x + wPx * 0.1, y + hPx * 0.82, x + wPx * 0.1, y + hPx * 0.56);
      ctx.closePath();
      break;
    }
    case 'custom-path': {
      if (el.customNodes && el.customNodes.length > 0) {
        const pxPerMmX = wPx / Math.max(0.1, el.widthMm);
        const pxPerMmY = hPx / Math.max(0.1, el.heightMm);
        drawVectorNodesPathOnCtx(
          ctx,
          el.customNodes,
          el.closed ?? true,
          centerXPx,
          centerYPx,
          pxPerMmX,
          pxPerMmY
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

export function drawCuadroPlaceholderScene(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  wPx: number,
  hPx: number
) {
  const skyGrad = ctx.createLinearGradient(x, y, x, y + hPx);
  skyGrad.addColorStop(0, '#DDF2FF');
  skyGrad.addColorStop(0.58, '#EBF7FF');
  skyGrad.addColorStop(1, '#D6EFE3');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(x, y, wPx, hPx);

  // Cloud & sun accent
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(x + wPx * 0.28, y + hPx * 0.28, Math.min(wPx, hPx) * 0.11, 0, Math.PI * 2);
  ctx.arc(x + wPx * 0.37, y + hPx * 0.29, Math.min(wPx, hPx) * 0.085, 0, Math.PI * 2);
  ctx.arc(x + wPx * 0.21, y + hPx * 0.31, Math.min(wPx, hPx) * 0.075, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(x + wPx * 0.72, y + hPx * 0.27, Math.min(wPx, hPx) * 0.085, 0, Math.PI * 2);
  ctx.fill();

  // Back hill
  ctx.fillStyle = '#6EE7B7';
  ctx.beginPath();
  ctx.moveTo(x - 2, y + hPx + 2);
  ctx.lineTo(x - 2, y + hPx * 0.7);
  ctx.quadraticCurveTo(x + wPx * 0.3, y + hPx * 0.45, x + wPx * 0.62, y + hPx * 0.68);
  ctx.quadraticCurveTo(x + wPx * 0.85, y + hPx * 0.82, x + wPx + 2, y + hPx * 0.62);
  ctx.lineTo(x + wPx + 2, y + hPx + 2);
  ctx.closePath();
  ctx.fill();

  // Front hill
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(x - 2, y + hPx + 2);
  ctx.lineTo(x - 2, y + hPx * 0.82);
  ctx.quadraticCurveTo(x + wPx * 0.22, y + hPx * 0.68, x + wPx * 0.5, y + hPx * 0.8);
  ctx.quadraticCurveTo(x + wPx * 0.78, y + hPx * 0.92, x + wPx + 2, y + hPx * 0.66);
  ctx.lineTo(x + wPx + 2, y + hPx + 2);
  ctx.closePath();
  ctx.fill();
}

export type CanvasDrawableImage =
  | HTMLImageElement
  | HTMLCanvasElement
  | ImageBitmap;

function drawImageInsideBox(
  ctx: CanvasRenderingContext2D,
  img: CanvasDrawableImage,
  fillCfg: ShapeImageFill,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const natW =
    img instanceof HTMLImageElement
      ? img.naturalWidth || img.width
      : img.width;
  const natH =
    img instanceof HTMLImageElement
      ? img.naturalHeight || img.height
      : img.height;
  if (!natW || !natH || boxW <= 0 || boxH <= 0) return;

  const baseScale =
    fillCfg.fit === 'contain'
      ? Math.min(boxW / natW, boxH / natH)
      : Math.max(boxW / natW, boxH / natH);
  const zoom = Math.max(0.25, Math.min(5, fillCfg.zoom || 1));
  const drawW = natW * baseScale * zoom;
  const drawH = natH * baseScale * zoom;

  const shiftX = (fillCfg.offsetX || 0) * (boxW * 0.5);
  const shiftY = (fillCfg.offsetY || 0) * (boxH * 0.5);

  const cx = boxX + boxW / 2 + shiftX;
  const cy = boxY + boxH / 2 + shiftY;

  ctx.save();
  ctx.translate(cx, cy);
  if (fillCfg.rotationDeg) {
    ctx.rotate((fillCfg.rotationDeg * Math.PI) / 180);
  }
  if (fillCfg.flipX || fillCfg.flipY) {
    ctx.scale(fillCfg.flipX ? -1 : 1, fillCfg.flipY ? -1 : 1);
  }
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

export function renderCompleteShapeOnCtx(
  ctx: CanvasRenderingContext2D,
  el: PageShapeElement,
  centerXPx: number,
  centerYPx: number,
  wPx: number,
  hPx: number,
  pxPerMm: number,
  imageSource?: CanvasDrawableImage | null
) {
  const x = centerXPx - wPx / 2;
  const y = centerYPx - hPx / 2;
  const strokePx = el.stroke?.enabled ? (el.stroke.widthMm || 0.8) * pxPerMm : 0;

  ctx.lineCap = el.stroke?.lineCap ?? 'round';
  ctx.lineJoin = 'round';

  if (el.stroke?.style === 'dashed' || el.shapeType === 'dashed-line') {
    ctx.setLineDash([Math.max(4, strokePx * 3), Math.max(3, strokePx * 2)]);
  } else if (el.stroke?.style === 'dotted') {
    ctx.setLineDash([Math.max(1.5, strokePx), Math.max(2.5, strokePx * 1.8)]);
  }

  // 1. Line-like shapes
  if (isLineLikeShape(el.shapeType)) {
    drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
    ctx.lineWidth = Math.max(2, strokePx || 1.2 * pxPerMm);
    ctx.strokeStyle = el.stroke?.enabled
      ? el.stroke.color
      : el.fill?.color || '#1E293B';
    ctx.stroke();
    return;
  }

  // 2. Cuadros (or any shape carrying an imageFill)
  const hasImageRole = isCuadroShape(el.shapeType) || Boolean(el.imageFill?.assetId);
  if (hasImageRole) {
    if (el.shapeType === 'cuadro-polaroid') {
      // Polaroid card outer background
      drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
      const cardFill =
        el.fill && el.fill.type !== 'none'
          ? resolveCanvasFill(ctx, el.fill, x, y, wPx, hPx)
          : '#FFFFFF';
      if (cardFill) {
        ctx.fillStyle = cardFill;
        ctx.fill();
      }
      if (el.stroke?.enabled && strokePx > 0) {
        ctx.strokeStyle = el.stroke.color || '#CBD5E1';
        ctx.lineWidth = strokePx;
        ctx.stroke();
      }

      // Clipped photo aperture inside Polaroid
      const padSide = Math.max(4, wPx * 0.085);
      const padTop = Math.max(4, hPx * 0.075);
      const padBottom = Math.max(10, hPx * 0.24);
      const apX = x + padSide;
      const apY = y + padTop;
      const apW = Math.max(4, wPx - padSide * 2);
      const apH = Math.max(4, hPx - padTop - padBottom);

      ctx.save();
      ctx.beginPath();
      ctx.rect(apX, apY, apW, apH);
      ctx.clip();
      if (imageSource && el.imageFill) {
        drawImageInsideBox(ctx, imageSource, el.imageFill, apX, apY, apW, apH);
      } else {
        drawCuadroPlaceholderScene(ctx, apX, apY, apW, apH);
      }
      ctx.restore();

      ctx.save();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);
      ctx.strokeRect(apX, apY, apW, apH);
      ctx.restore();
      return;
    }

    drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);

    // Optional tinted fill behind transparent/contained images
    const fillStyle = resolveCanvasFill(ctx, el.fill, x, y, wPx, hPx);
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }

    ctx.save();
    drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
    ctx.clip();
    if (imageSource && el.imageFill) {
      drawImageInsideBox(ctx, imageSource, el.imageFill, x, y, wPx, hPx);
    } else {
      drawCuadroPlaceholderScene(ctx, x, y, wPx, hPx);
    }
    ctx.restore();

    if (el.stroke?.enabled && strokePx > 0) {
      ctx.save();
      drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
      ctx.strokeStyle = el.stroke.color || '#334155';
      ctx.lineWidth = strokePx;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // 3. Marcos (architectural & decorative vector frames)
  if (isMarcoShape(el.shapeType)) {
    const strokeCol = el.stroke?.enabled
      ? el.stroke.color || '#1E293B'
      : el.fill?.color || '#1E293B';
    const effStroke = Math.max(1.2, strokePx || 1.1 * pxPerMm);

    if (el.shapeType === 'marco-esquinas') {
      const fillVal = resolveCanvasFill(ctx, el.fill, x, y, wPx, hPx);
      if (fillVal) {
        drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
        ctx.fillStyle = fillVal;
        ctx.fill();
      }
      const legX = Math.max(8, Math.min(wPx * 0.28, hPx * 0.28));
      const legY = legX;
      ctx.save();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = effStroke * 1.35;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x, y + legY);
      ctx.lineTo(x, y);
      ctx.lineTo(x + legX, y);
      // Top-right
      ctx.moveTo(x + wPx - legX, y);
      ctx.lineTo(x + wPx, y);
      ctx.lineTo(x + wPx, y + legY);
      // Bottom-right
      ctx.moveTo(x + wPx, y + hPx - legY);
      ctx.lineTo(x + wPx, y + hPx);
      ctx.lineTo(x + wPx - legX, y + hPx);
      // Bottom-left
      ctx.moveTo(x + legX, y + hPx);
      ctx.lineTo(x, y + hPx);
      ctx.lineTo(x, y + hPx - legY);
      ctx.stroke();

      // Subtle inner hairline frame
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.08);
      ctx.lineWidth = Math.max(1, effStroke * 0.45);
      ctx.strokeRect(x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2));
      ctx.restore();
      return;
    }

    // Standard Marcos base path
    drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
    const fillVal = resolveCanvasFill(ctx, el.fill, x, y, wPx, hPx);
    if (fillVal) {
      ctx.fillStyle = fillVal;
      ctx.fill();
    }
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = effStroke;
    if (el.shapeType === 'marco-punteado') {
      ctx.setLineDash([Math.max(4, effStroke * 3), Math.max(3, effStroke * 2)]);
    }
    ctx.stroke();

    // Inner secondary frame rules adapting cleanly to wPx x hPx
    ctx.save();
    ctx.strokeStyle = strokeCol;
    if (el.shapeType === 'marco-clasico') {
      const inset = Math.max(5, Math.min(wPx, hPx) * 0.1);
      ctx.lineWidth = Math.max(1, effStroke * 0.55);
      ctx.strokeRect(x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2));
      // Corner accents
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + inset, y + inset);
      ctx.moveTo(x + wPx, y);
      ctx.lineTo(x + wPx - inset, y + inset);
      ctx.moveTo(x, y + hPx);
      ctx.lineTo(x + inset, y + hPx - inset);
      ctx.moveTo(x + wPx, y + hPx);
      ctx.lineTo(x + wPx - inset, y + hPx - inset);
      ctx.stroke();
    } else if (el.shapeType === 'marco-doble' || el.shapeType === 'marco-sello') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.09);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.65);
      ctx.strokeRect(x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2));
    } else if (el.shapeType === 'marco-polaroid') {
      const padSide = Math.max(4, wPx * 0.09);
      const padTop = Math.max(4, hPx * 0.08);
      const padBottom = Math.max(10, hPx * 0.24);
      ctx.lineWidth = Math.max(1, effStroke * 0.75);
      ctx.strokeRect(
        x + padSide,
        y + padTop,
        Math.max(2, wPx - padSide * 2),
        Math.max(2, hPx - padTop - padBottom)
      );
    } else if (el.shapeType === 'marco-arco') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.085);
      const iw = Math.max(2, wPx - inset * 2);
      const ih = Math.max(2, hPx - inset * 2);
      const archH = Math.min(ih * 0.55, iw * 0.5);
      ctx.lineWidth = Math.max(1, effStroke * 0.6);
      ctx.beginPath();
      ctx.moveTo(x + inset, y + inset + ih);
      ctx.lineTo(x + inset, y + inset + archH);
      ctx.ellipse(centerXPx, y + inset + archH, iw / 2, archH, 0, Math.PI, 0, false);
      ctx.lineTo(x + inset + iw, y + inset + ih);
      ctx.closePath();
      ctx.stroke();
    } else if (el.shapeType === 'marco-punteado') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.07);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.45);
      drawRoundedRectIndividual(
        ctx,
        x + inset,
        y + inset,
        Math.max(2, wPx - inset * 2),
        Math.max(2, hPx - inset * 2),
        Math.max(1, Math.min(wPx, hPx) * 0.05)
      );
      ctx.stroke();
    } else if (el.shapeType === 'marco-moderno') {
      const inset = Math.max(5, Math.min(wPx, hPx) * 0.12);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.65);
      ctx.strokeRect(x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2));
      ctx.beginPath();
      ctx.moveTo(x, centerYPx);
      ctx.lineTo(x + inset, centerYPx);
      ctx.moveTo(x + wPx - inset, centerYPx);
      ctx.lineTo(x + wPx, centerYPx);
      ctx.moveTo(centerXPx, y);
      ctx.lineTo(centerXPx, y + inset);
      ctx.moveTo(centerXPx, y + hPx - inset);
      ctx.lineTo(centerXPx, y + hPx);
      ctx.stroke();
    } else if (el.shapeType === 'marco-circular') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.11);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.65);
      ctx.beginPath();
      ctx.ellipse(
        centerXPx,
        centerYPx,
        Math.max(1, wPx / 2 - inset),
        Math.max(1, hPx / 2 - inset),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    } else if (el.shapeType === 'borde-esquinas-doble') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.08);
      const leg = Math.max(8, Math.min(wPx, hPx) * 0.22);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.55);
      ctx.strokeRect(x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2));
      ctx.lineWidth = effStroke * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y + leg); ctx.lineTo(x, y); ctx.lineTo(x + leg, y);
      ctx.moveTo(x + wPx - leg, y); ctx.lineTo(x + wPx, y); ctx.lineTo(x + wPx, y + leg);
      ctx.moveTo(x + wPx, y + hPx - leg); ctx.lineTo(x + wPx, y + hPx); ctx.lineTo(x + wPx - leg, y + hPx);
      ctx.moveTo(x + leg, y + hPx); ctx.lineTo(x, y + hPx); ctx.lineTo(x, y + hPx - leg);
      ctx.stroke();
    } else if (el.shapeType === 'borde-editorial') {
      const bandGap = Math.max(4, hPx * 0.06);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1.5, effStroke * 1.6);
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + wPx, y);
      ctx.moveTo(x, y + hPx); ctx.lineTo(x + wPx, y + hPx);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, effStroke * 0.55);
      ctx.beginPath();
      ctx.moveTo(x, y + bandGap); ctx.lineTo(x + wPx, y + bandGap);
      ctx.moveTo(x, y + hPx - bandGap); ctx.lineTo(x + wPx, y + hPx - bandGap);
      ctx.stroke();
    } else if (el.shapeType === 'borde-tech') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.06);
      const cut = Math.max(6, Math.min(wPx, hPx) * 0.14);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.65);
      ctx.beginPath();
      ctx.moveTo(x + inset + cut * 0.6, y + inset);
      ctx.lineTo(x + wPx - inset, y + inset);
      ctx.lineTo(x + wPx - inset, y + hPx - inset - cut * 0.6);
      ctx.lineTo(x + wPx - inset - cut * 0.6, y + hPx - inset);
      ctx.lineTo(x + inset, y + hPx - inset);
      ctx.lineTo(x + inset, y + inset + cut * 0.6);
      ctx.closePath();
      ctx.stroke();
      ctx.lineWidth = Math.max(1.5, effStroke * 1.8);
      ctx.beginPath();
      ctx.moveTo(x, y + cut); ctx.lineTo(x + cut, y);
      ctx.moveTo(x + wPx - cut, y + hPx); ctx.lineTo(x + wPx, y + hPx - cut);
      ctx.stroke();
    } else if (el.shapeType === 'borde-organico') {
      const inset = Math.max(4, Math.min(wPx, hPx) * 0.09);
      const rIn = Math.max(2, Math.min(wPx - inset * 2, hPx - inset * 2) * 0.34);
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(1, effStroke * 0.6);
      drawRoundedRectIndividual(ctx, x + inset, y + inset, Math.max(2, wPx - inset * 2), Math.max(2, hPx - inset * 2), rIn);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 4. Standard shapes
  drawShapePathOnCtx(ctx, el, centerXPx, centerYPx, wPx, hPx, pxPerMm);
  const fillVal = resolveCanvasFill(ctx, el.fill, x, y, wPx, hPx);
  if (fillVal && (el.shapeType !== 'custom-path' || el.closed !== false)) {
    ctx.fillStyle = fillVal;
    ctx.fill();
  }
  if (el.stroke?.enabled && strokePx > 0) {
    ctx.strokeStyle = el.stroke.color || '#1E293B';
    ctx.lineWidth = strokePx;
    ctx.stroke();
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
