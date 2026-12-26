import type {
  ScreenplayBlock,
  ScreenplayDocument,
  ScreenplayProfileId,
} from '../types/print';
import {
  createDefaultCoverPage,
  createDefaultScreenplayDocument,
  createScreenplayBlock,
  createScreenplayFormatSettings,
  renumberScenesSequentially,
  syncCharactersFromBlocks,
} from './screenplayEngine';

export interface ScreenplayTemplateMeta {
  id: string;
  name: string;
  category:
    | 'cine'
    | 'series'
    | 'animacion'
    | 'documental'
    | 'interactivo'
    | 'publicidad';
  profileId: ScreenplayProfileId;
  badge: string;
  description: string;
  estimatedLength: string;
}

export const SCREENPLAY_CATEGORY_LABELS: Array<{
  id: ScreenplayTemplateMeta['category'];
  label: string;
}> = [
  { id: 'cine', label: 'Cine y Cortos' },
  { id: 'series', label: 'Series y Episodios' },
  { id: 'animacion', label: 'Animación' },
  { id: 'documental', label: 'Documental' },
  { id: 'interactivo', label: 'Videojuegos' },
  { id: 'publicidad', label: 'Publicidad' },
];

export const SCREENPLAY_TEMPLATES_META: ScreenplayTemplateMeta[] = [
  {
    id: 'sp-cine-largometraje',
    name: 'Guion cinematográfico',
    category: 'cine',
    profileId: 'cine',
    badge: 'Largometraje',
    description: 'Estructura clásica de cine en Carta 12pt Courier Prime con portada, escenas y diálogo dramático.',
    estimatedLength: '90–120 págs',
  },
  {
    id: 'sp-cortometraje',
    name: 'Cortometraje',
    category: 'cine',
    profileId: 'cortometraje',
    badge: 'Festival',
    description: 'Arranque directo de alto impacto con numeración de escenas y ritmo contenido para rodaje breve.',
    estimatedLength: '8–15 págs',
  },
  {
    id: 'sp-serie-tv',
    name: 'Serie de televisión',
    category: 'series',
    profileId: 'television',
    badge: 'TV / Streaming',
    description: 'Formato episódico con Teaser, Actos marcados y numeración lista para mesa de guionistas.',
    estimatedLength: '45–55 págs',
  },
  {
    id: 'sp-episodio',
    name: 'Episodio',
    category: 'series',
    profileId: 'television',
    badge: 'Capítulo',
    description: 'Plantilla de episodio individual con encabezado de temporada/capítulo, actos y cierre con cliffhanger.',
    estimatedLength: '30–50 págs',
  },
  {
    id: 'sp-piloto',
    name: 'Piloto de serie',
    category: 'series',
    profileId: 'television',
    badge: 'Piloto',
    description: 'Diseñada para presentar universo, tono y personajes protagonistas desde la primera secuencia.',
    estimatedLength: '50–60 págs',
  },
  {
    id: 'sp-animacion',
    name: 'Animación',
    category: 'animacion',
    profileId: 'animacion',
    badge: '2D / 3D',
    description: 'Énfasis en acción visual, gags físicos, acotaciones de cámara y voces (V.O. / O.S.).',
    estimatedLength: '11–22 págs',
  },
  {
    id: 'sp-documental',
    name: 'Documental',
    category: 'documental',
    profileId: 'documental',
    badge: 'No ficción',
    description: 'Combina secuencias de archivo, entrevistas a cámara, voz en off y notas de verificación.',
    estimatedLength: '25–75 págs',
  },
  {
    id: 'sp-videojuego',
    name: 'Videojuego',
    category: 'interactivo',
    profileId: 'videojuego',
    badge: 'Narrativa',
    description: 'Cinemáticas, ramas de decisión del jugador, líneas de diálogo contextuales y notas de diseño.',
    estimatedLength: 'Modular',
  },
  {
    id: 'sp-publicidad',
    name: 'Publicidad',
    category: 'publicidad',
    profileId: 'publicidad',
    badge: 'Spot 30"',
    description: 'Guion breve de alto ritmo con planos específicos, locución cronometrada y cierre de marca.',
    estimatedLength: '1–2 págs',
  },
  {
    id: 'sp-audiovisual-libre',
    name: 'Guion audiovisual libre',
    category: 'cine',
    profileId: 'personalizado',
    badge: 'Flexible',
    description: 'Base limpia y adaptable para videoclips, webseries, ensayos audiovisuales o piezas híbridas.',
    estimatedLength: 'Libre',
  },
];

function buildDocumentWithBlocks(
  templateId: string,
  title: string,
  profileId: ScreenplayProfileId,
  blocks: ScreenplayBlock[],
  coverCredits?: Partial<{ credit: string; source: string; enabled: boolean }>
): ScreenplayDocument {
  const numbered = renumberScenesSequentially(blocks);
  const cover = createDefaultCoverPage(title.toUpperCase());
  cover.enabled = coverCredits?.enabled ?? true;
  if (coverCredits?.credit) cover.credit = coverCredits.credit;
  if (coverCredits?.source) cover.source = coverCredits.source;

  return {
    blocks: numbered,
    characters: syncCharactersFromBlocks(numbered, []),
    sceneNotes: numbered[0]
      ? {
          [numbered[0].id]: {
            sceneBlockId: numbered[0].id,
            note: 'Establece el tono visual y el conflicto central de apertura.',
            status: 'borrador',
          },
        }
      : {},
    format: createScreenplayFormatSettings(profileId),
    coverPage: cover,
    viewMode: 'pages',
    revisionsLabel: 'Borrador 1',
    watermarkText: '',
    templateId,
  };
}

export function createBlankScreenplayDocument(title = 'GUION EN BLANCO'): ScreenplayDocument {
  return createDefaultScreenplayDocument(title, 'cine');
}

export function buildScreenplayFromTemplate(
  templateId: string,
  customTitle?: string
): ScreenplayDocument {
  const meta =
    SCREENPLAY_TEMPLATES_META.find((t) => t.id === templateId) ??
    SCREENPLAY_TEMPLATES_META[0];
  const title = (customTitle || meta.name).toUpperCase();

  switch (meta.id) {
    case 'sp-cine-largometraje':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('transition', 'FUNDIDO DESDE NEGRO:'),
        createScreenplayBlock('scene', 'INT. TALLER DE RELOJERÍA - NOCHE'),
        createScreenplayBlock(
          'action',
          'Lluvia fina contra el escaparate. MATEO (42), manos manchadas de aceite de precisión, ajusta con pinzas el volante de un reloj detenido a las 03:14.'
        ),
        createScreenplayBlock('character', 'ELENA (O.S.)'),
        createScreenplayBlock('dialogue', 'Llevas tres horas mirando la misma pieza.'),
        createScreenplayBlock('action', 'Mateo no levanta la vista. ELENA (38) entra quitándose un abrigo empapado y deja un sobre sellado sobre el banco.'),
        createScreenplayBlock('character', 'MATEO'),
        createScreenplayBlock('parenthetical', '(sin soltar las pinzas)'),
        createScreenplayBlock('dialogue', 'No está roto. Alguien lo detuvo a propósito.'),
        createScreenplayBlock('shot', 'INSERTO - RELOJ'),
        createScreenplayBlock('action', 'Una marca microscópica grabada dentro de la tapa trasera: un triángulo invertido.'),
        createScreenplayBlock('scene', 'EXT. PLAZA DEL PUERTO - AMANECER'),
        createScreenplayBlock('action', 'La niebla se disipa sobre los muelles vacíos. Elena camina deprisa con el reloj envuelto en un pañuelo.'),
        createScreenplayBlock('transition', 'CORTE A:'),
      ]);

    case 'sp-cortometraje':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('scene', 'INT. ASCENSOR - DÍA'),
        createScreenplayBlock(
          'action',
          'Un zumbido eléctrico. El indicador marca el piso 12 y se apaga. SOFÍA (26), con un pastel de cumpleaños en las manos, y BRUNO (60), traje impecable, quedan a oscuras.'
        ),
        createScreenplayBlock('character', 'SOFÍA'),
        createScreenplayBlock('dialogue', 'Dime por favor que esto pasa todos los martes.'),
        createScreenplayBlock('character', 'BRUNO'),
        createScreenplayBlock('parenthetical', '(observando las velas apagadas)'),
        createScreenplayBlock('dialogue', 'Solo cuando alguien cumple treinta años con prisa.'),
        createScreenplayBlock('action', 'Sofía saca un encendedor. La llama ilumina la etiqueta del pastel y un detalle inesperado en el maletín de Bruno.'),
        createScreenplayBlock('scene', 'INT. PASILLO PISO 12 - DÍA'),
        createScreenplayBlock('action', 'Las puertas se abren de golpe. El pasillo está completamente vacío, salvo por una silla en el centro.'),
      ]);

    case 'sp-serie-tv':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('act', 'TEASER'),
        createScreenplayBlock('scene', 'EXT. ESTACIÓN METEOROLÓGICA - NOCHE'),
        createScreenplayBlock(
          'action',
          'Viento polar sacudiendo las antenas. En la sala de control iluminada en rojo, CLARA (34) detecta una señal periódica cada siete segundos.'
        ),
        createScreenplayBlock('character', 'CLARA'),
        createScreenplayBlock('dialogue', 'Base Central, aquí Sur-4. No es estática. Alguien está transmitiendo desde abajo del hielo.'),
        createScreenplayBlock('transition', 'CORTE A:'),
        createScreenplayBlock('act', 'ACTO I'),
        createScreenplayBlock('scene', 'INT. SALA DE CRISIS - DÍA'),
        createScreenplayBlock(
          'action',
          'Pantallas con mapas térmicos. DIRECTOR VARGAS (55) recorre la mesa ovalada repartiendo carpetas clasificadas.'
        ),
        createScreenplayBlock('character', 'VARGAS'),
        createScreenplayBlock('dialogue', 'Tenemos cuarenta y ocho horas antes de que la prensa note el silencio en el sector sur.'),
      ]);

    case 'sp-episodio':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('act', 'TEMPORADA 1 - EPISODIO 04: "EL ÚLTIMO TURNO"'),
        createScreenplayBlock('scene', 'INT. CAFETERÍA DE CARRETERA - MADRUGADA'),
        createScreenplayBlock(
          'action',
          'Tubos fluorescentes parpadean. LUCAS (29) limpia la barra mientras NORA (31) revisa dos boletos de autobús arrugados.'
        ),
        createScreenplayBlock('character', 'NORA'),
        createScreenplayBlock('dialogue', 'Si subimos al de las cinco, nadie sabrá que estuvimos aquí.'),
        createScreenplayBlock('character', 'LUCAS'),
        createScreenplayBlock('parenthetical', '(dejando el trapo)'),
        createScreenplayBlock('dialogue', 'La radio dijo que cerraron el puente hace veinte minutos.'),
        createScreenplayBlock('act', 'ACTO I'),
        createScreenplayBlock('scene', 'EXT. ESTACIONAMIENTO - CONTINUO'),
        createScreenplayBlock('action', 'Faros lejanos cortan la lluvia en el horizonte de la autopista.'),
      ]);

    case 'sp-piloto':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('act', 'TEASER - PILOTO'),
        createScreenplayBlock('scene', 'INT. ARCHIVO MUNICIPAL - DÍA'),
        createScreenplayBlock(
          'action',
          'Estanterías interminables cubiertas de polvo. VALERIA (30), archivista obsesiva, descubre un expediente sellado con su propio apellido y una fecha de dentro de diez días.'
        ),
        createScreenplayBlock('character', 'VALERIA'),
        createScreenplayBlock('parenthetical', '(susurrando)'),
        createScreenplayBlock('dialogue', 'Esto debe ser una broma de becarios.'),
        createScreenplayBlock('scene', 'EXT. CALLEJÓN TRASERO - DÍA'),
        createScreenplayBlock(
          'action',
          'Dos hombres con impermeables idénticos esperan junto a un sedán oscuro. Uno consulta su reloj.'
        ),
        createScreenplayBlock('act', 'ACTO I'),
        createScreenplayBlock('scene', 'INT. APARTAMENTO DE VALERIA - NOCHE'),
        createScreenplayBlock('action', 'Valeria despliega planos antiguos sobre la mesa del comedor.'),
      ]);

    case 'sp-animacion':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('scene', 'EXT. CIUDAD DE NUBES - DÍA'),
        createScreenplayBlock(
          'action',
          'Un dirigible con forma de tetera gigantesca patina por encima de tejados de cobre. PIPO (un mapache con gafas de aviador) cuelga de una cuerda sosteniendo una brújula loca.'
        ),
        createScreenplayBlock('character', 'PIPO'),
        createScreenplayBlock('dialogue', '¡Izquierda! ¡No, la otra izquierda, la que no tiene dragones!'),
        createScreenplayBlock('character', 'CAPITANA LUNA (V.O.)'),
        createScreenplayBlock('parenthetical', '(por megáfono)'),
        createScreenplayBlock('dialogue', '¡Pipo, esa brújula apunta al sándwich de queso en mi bolsillo!'),
        createScreenplayBlock('shot', 'PLANO GENERAL - DIRIGIBLE'),
        createScreenplayBlock('action', 'El dirigible gira 180 grados haciendo malabares entre torres de viento.'),
      ]);

    case 'sp-documental':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('scene', 'EXT. OBSERVATORIO EN LOS ANDES - AMANECER'),
        createScreenplayBlock(
          'action',
          'IMAGEN DE ARCHIVO (1978) se funde con la cúpula moderna bañada por el primer sol de la mañana.'
        ),
        createScreenplayBlock('character', 'NARRADOR (V.O.)'),
        createScreenplayBlock('dialogue', 'Durante cuarenta inviernos, tres técnicos mantuvieron encendidos estos espejos sin saber si alguien volvería a mirar sus placas.'),
        createScreenplayBlock('scene', 'INT. SALA DE PLACAS - DÍA'),
        createScreenplayBlock('action', 'DRA. MARTA SOLÍS (68) desliza guantes de algodón blanco y sostiene una placa de vidrio a contraluz.'),
        createScreenplayBlock('character', 'MARTA'),
        createScreenplayBlock('dialogue', 'Cada punto blanco era una promesa de que el cielo todavía tenía secretos.'),
        createScreenplayBlock('note', 'Verificar permiso de archivo histórico nacional para secuencia 1.'),
      ]);

    case 'sp-videojuego':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('act', 'MISIÓN 01 - LA PUERTA SUMERGIDA'),
        createScreenplayBlock('scene', 'INT. CÁMARA DE TURBINAS - NOCHE'),
        createScreenplayBlock(
          'action',
          '[CINEMÁTICA DE ENTRADA] El agua cubre hasta los tobillos. KAI (protagonista) enciende su visor táctico. Las runas del muro parpadean.'
        ),
        createScreenplayBlock('character', 'ORÁCULO (RADIO)'),
        createScreenplayBlock('dialogue', 'Tu oxígeno durará seis minutos si decides drenar la compuerta norte.'),
        createScreenplayBlock('note', 'RAMA A: Si el jugador inspecciona el panel izquierdo, activa diálogo secreto con Dax.'),
        createScreenplayBlock('character', 'KAI'),
        createScreenplayBlock('dialogue', 'Dime qué había aquí antes de que se hundiera la ciudad.'),
        createScreenplayBlock('scene', 'EXT. PLATAFORMA CENTRAL - CONTINUO'),
        createScreenplayBlock('action', '[CONTROL DEL JUGADOR] Se habilita el gancho magnético hacia la pasarela superior.'),
      ]);

    case 'sp-publicidad':
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('act', 'SPOT 30 SEGUNDOS - CAFÉ ORIGEN'),
        createScreenplayBlock('scene', 'INT. COCINA LUMINOSA - MAÑANA'),
        createScreenplayBlock(
          'action',
          '[00:00 - 00:08] CÁMARA LENTA. Un grano tostado cae en un molinillo de latón. Vapor dorado se eleva junto a la ventana.'
        ),
        createScreenplayBlock('shot', 'PRIMER PLANO - TAZA'),
        createScreenplayBlock('action', '[00:08 - 00:18] El café se vierte dibujando crema espesa. MANOS sostienen la taza caliente.'),
        createScreenplayBlock('character', 'LOCUTOR (V.O.)'),
        createScreenplayBlock('dialogue', 'Hay mañanas que se apresuran. Y otras que merecen empezar de verdad.'),
        createScreenplayBlock('shot', 'PLANO PRODUCTO + CIERRE'),
        createScreenplayBlock('action', '[00:18 - 00:30] Logo en pantalla: "ORIGEN. Tueste artesanal".'),
      ]);

    case 'sp-audiovisual-libre':
    default:
      return buildDocumentWithBlocks(meta.id, title, meta.profileId, [
        createScreenplayBlock('scene', 'EXT. AZOTEA URBANA - ATARDECER'),
        createScreenplayBlock(
          'action',
          'Cables tendidos contra un cielo violeta. Dos micrófonos descansan sobre cajas de madera.'
        ),
        createScreenplayBlock('character', 'VOZ 1'),
        createScreenplayBlock('dialogue', '¿Grabamos desde el principio o dejamos que la ciudad marque el ritmo?'),
        createScreenplayBlock('note', 'Puedes reorganizar escenas o cambiar de perfil de formato en Configuración.'),
      ]);
  }
}
