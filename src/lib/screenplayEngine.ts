import type {
  ScreenplayBlock,
  ScreenplayCharacter,
  ScreenplayCoverPage,
  ScreenplayDocument,
  ScreenplayElementRule,
  ScreenplayElementType,
  ScreenplayFormatSettings,
  ScreenplayKeyboardFlowRule,
  ScreenplayPaperSize,
  ScreenplayProfileId,
} from '../types/print';

export const SCREENPLAY_ELEMENT_ORDER: ScreenplayElementType[] = [
  'scene',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'shot',
  'act',
  'note',
];

export const DEFAULT_ELEMENT_RULES: Record<ScreenplayElementType, ScreenplayElementRule> = {
  scene: {
    label: 'Encabezado de escena',
    shortLabel: 'Escena',
    shortcut: 'Ctrl+1',
    description: 'INT./EXT. LUGAR - MOMENTO DEL DÍA',
    leftInch: 1.5,
    rightInch: 1.0,
    spaceBeforeLines: 2,
    uppercase: true,
    bold: true,
    italic: false,
    align: 'left',
  },
  action: {
    label: 'Acción',
    shortLabel: 'Acción',
    shortcut: 'Ctrl+2',
    description: 'Descripción visual, movimiento y sonido en presente',
    leftInch: 1.5,
    rightInch: 1.0,
    spaceBeforeLines: 1,
    uppercase: false,
    bold: false,
    italic: false,
    align: 'left',
  },
  character: {
    label: 'Personaje',
    shortLabel: 'Personaje',
    shortcut: 'Ctrl+3',
    description: 'Nombre del personaje que habla',
    leftInch: 3.7,
    rightInch: 1.5,
    spaceBeforeLines: 1,
    uppercase: true,
    bold: false,
    italic: false,
    align: 'left',
  },
  dialogue: {
    label: 'Diálogo',
    shortLabel: 'Diálogo',
    shortcut: 'Ctrl+4',
    description: 'Parlamento hablado por el personaje',
    leftInch: 2.5,
    rightInch: 2.5,
    spaceBeforeLines: 0,
    uppercase: false,
    bold: false,
    italic: false,
    align: 'left',
  },
  parenthetical: {
    label: 'Acotación',
    shortLabel: 'Acotación',
    shortcut: 'Ctrl+5',
    description: 'Tono, gesto o dirección breve entre paréntesis',
    leftInch: 3.1,
    rightInch: 2.9,
    spaceBeforeLines: 0,
    uppercase: false,
    bold: false,
    italic: false,
    align: 'left',
  },
  transition: {
    label: 'Transición',
    shortLabel: 'Transición',
    shortcut: 'Ctrl+6',
    description: 'CORTE A:, FUNDIDO A NEGRO., DISOLVENCIA A:',
    leftInch: 6.0,
    rightInch: 1.0,
    spaceBeforeLines: 1,
    uppercase: true,
    bold: false,
    italic: false,
    align: 'right',
  },
  shot: {
    label: 'Plano / Toma',
    shortLabel: 'Plano',
    shortcut: 'Ctrl+7',
    description: 'PRIMER PLANO, INSERTO, POV, ÁNGULO DE CÁMARA',
    leftInch: 1.5,
    rightInch: 1.0,
    spaceBeforeLines: 1,
    uppercase: true,
    bold: true,
    italic: false,
    align: 'left',
  },
  act: {
    label: 'Acto / Sección',
    shortLabel: 'Acto',
    shortcut: 'Ctrl+8',
    description: 'Separador de acto, secuencia o bloque dramático',
    leftInch: 1.5,
    rightInch: 1.0,
    spaceBeforeLines: 2,
    uppercase: true,
    bold: true,
    italic: false,
    align: 'center',
  },
  note: {
    label: 'Nota del guionista',
    shortLabel: 'Nota',
    shortcut: 'Ctrl+9',
    description: 'Anotación de producción o guion (excluible al exportar)',
    leftInch: 1.5,
    rightInch: 1.0,
    spaceBeforeLines: 1,
    uppercase: false,
    bold: false,
    italic: true,
    align: 'left',
  },
};

export const DEFAULT_KEYBOARD_FLOW: Record<ScreenplayElementType, ScreenplayKeyboardFlowRule> = {
  scene: { enterNext: 'action', enterEmptyNext: 'action', tabNext: 'action' },
  action: { enterNext: 'action', enterEmptyNext: 'character', tabNext: 'character' },
  character: { enterNext: 'dialogue', enterEmptyNext: 'action', tabNext: 'parenthetical' },
  dialogue: { enterNext: 'action', enterEmptyNext: 'action', tabNext: 'parenthetical' },
  parenthetical: { enterNext: 'dialogue', enterEmptyNext: 'dialogue', tabNext: 'dialogue' },
  transition: { enterNext: 'scene', enterEmptyNext: 'scene', tabNext: 'scene' },
  shot: { enterNext: 'action', enterEmptyNext: 'action', tabNext: 'action' },
  act: { enterNext: 'scene', enterEmptyNext: 'scene', tabNext: 'scene' },
  note: { enterNext: 'action', enterEmptyNext: 'action', tabNext: 'scene' },
};

export const SCREENPLAY_PROFILE_PRESETS: Array<{
  id: ScreenplayProfileId;
  name: string;
  description: string;
  paperSize: ScreenplayPaperSize;
  showSceneNumbers: boolean;
  fontSizePt: number;
  lineHeightPt: number;
}> = [
  {
    id: 'cine',
    name: 'Cine estándar (EE. UU. / Internacional)',
    description: 'Courier Prime 12pt en Carta, márgenes clásicos de estudio y 1 pág ≈ 1 min.',
    paperSize: 'Letter',
    showSceneNumbers: false,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'television',
    name: 'Televisión / Serie',
    description: 'Numeración de escenas visible y marcas de acto para episodios de serie.',
    paperSize: 'Letter',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'cortometraje',
    name: 'Cortometraje',
    description: 'Formato A4 ágil con numeración de escenas lista para rodaje independiente.',
    paperSize: 'A4',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'animacion',
    name: 'Animación / Storyboard',
    description: 'Incluye numeración de escenas y énfasis en acotaciones visuales y planos.',
    paperSize: 'Letter',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'documental',
    name: 'Documental',
    description: 'Estructura pensada para testimonios, voz en off (V.O.) y secuencias reales.',
    paperSize: 'A4',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12.5,
  },
  {
    id: 'videojuego',
    name: 'Videojuego / Narrativa',
    description: 'Escenas ramificadas, barks, cinemáticas y notas técnicas de diseño.',
    paperSize: 'Letter',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'publicidad',
    name: 'Spot / Publicidad',
    description: 'Formato conciso de planos rápidos, locución y tiempos de emisión.',
    paperSize: 'A4',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
  {
    id: 'personalizado',
    name: 'Personalizado',
    description: 'Márgenes, sangrías y flujo de teclado configurados a medida.',
    paperSize: 'Letter',
    showSceneNumbers: true,
    fontSizePt: 12,
    lineHeightPt: 12,
  },
];

export function createScreenplayFormatSettings(
  profileId: ScreenplayProfileId = 'cine'
): ScreenplayFormatSettings {
  const preset =
    SCREENPLAY_PROFILE_PRESETS.find((p) => p.id === profileId) ?? SCREENPLAY_PROFILE_PRESETS[0];

  return {
    profileId: preset.id,
    profileName: preset.name,
    paperSize: preset.paperSize,
    marginsInch: {
      top: 1.0,
      bottom: 1.0,
      left: 1.5,
      right: 1.0,
    },
    fontFamily: "'Courier Prime', 'Courier New', Courier, monospace",
    fontSizePt: preset.fontSizePt,
    lineHeightPt: preset.lineHeightPt,
    showSceneNumbers: preset.showSceneNumbers,
    sceneNumberPosition: 'both',
    showPageNumbers: true,
    firstPageNumbered: false,
    headerText: '',
    footerText: '',
    continuationLabel: '(CONT\'D)',
    moreLabel: '(MÁS)',
    enableDialogueContinuation: true,
    includeNotesInExport: false,
    smartAutoDetect: true,
    autoUppercase: true,
    autocompleteEnabled: true,
    autocompleteCharacters: true,
    autocompleteLocations: true,
    autocompleteTimes: true,
    autocompleteTransitions: true,
    keyboardFlow: structuredClone(DEFAULT_KEYBOARD_FLOW),
    elements: structuredClone(DEFAULT_ELEMENT_RULES),
  };
}

export function createDefaultCoverPage(title = 'GUION SIN TÍTULO'): ScreenplayCoverPage {
  return {
    enabled: false,
    title,
    credit: 'Escrito por',
    author: 'Autor / Guionista',
    source: '',
    draftDate: new Date().toLocaleDateString('es-ES', {
      month: 'long',
      year: 'numeric',
    }),
    contact: '',
    copyright: '',
  };
}

export function createScreenplayBlock(
  type: ScreenplayElementType,
  text = '',
  extra?: Partial<ScreenplayBlock>
): ScreenplayBlock {
  return {
    id: crypto.randomUUID(),
    type,
    text,
    updatedAt: Date.now(),
    ...extra,
  };
}

export function createDefaultScreenplayDocument(
  title = 'GUION SIN TÍTULO',
  profileId: ScreenplayProfileId = 'cine'
): ScreenplayDocument {
  return {
    blocks: [
      createScreenplayBlock('scene', 'INT. ESTUDIO DE ESCRITURA - DÍA', { sceneNumber: '1' }),
      createScreenplayBlock(
        'action',
        'Una hoja en blanco espera sobre el escritorio. La luz entra por la ventana.'
      ),
    ],
    characters: [],
    sceneNotes: {},
    format: createScreenplayFormatSettings(profileId),
    coverPage: createDefaultCoverPage(title.toUpperCase()),
    viewMode: 'pages',
    revisionsLabel: 'Primer borrador',
    watermarkText: '',
  };
}

export interface ParsedSceneHeading {
  prefix: string;
  location: string;
  timeOfDay: string;
  raw: string;
  isValid: boolean;
}

const SCENE_PREFIX_RE = /^(INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.|INT\.|EXT\.|INT\/EXT|INT|EXT)\s*(.*)$/i;

export function parseSceneHeading(text: string): ParsedSceneHeading {
  const raw = text.trim();
  if (!raw) {
    return { prefix: '', location: '', timeOfDay: '', raw: '', isValid: false };
  }
  const m = raw.match(SCENE_PREFIX_RE);
  if (!m) {
    const dashIdx = raw.lastIndexOf(' - ');
    if (dashIdx > 0) {
      return {
        prefix: '',
        location: raw.slice(0, dashIdx).trim(),
        timeOfDay: raw.slice(dashIdx + 3).trim(),
        raw,
        isValid: false,
      };
    }
    return { prefix: '', location: raw, timeOfDay: '', raw, isValid: false };
  }
  let prefix = m[1].toUpperCase();
  if (prefix === 'INT') prefix = 'INT.';
  if (prefix === 'EXT') prefix = 'EXT.';
  if (prefix === 'INT/EXT') prefix = 'INT./EXT.';
  const rest = (m[2] || '').trim();
  const dashMatch = rest.match(/^(.*?)\s+[-–—]\s+([^–—-]+)$/);
  if (dashMatch) {
    const location = dashMatch[1].trim();
    const timeOfDay = dashMatch[2].trim();
    return {
      prefix,
      location,
      timeOfDay,
      raw,
      isValid: Boolean(prefix && location && timeOfDay),
    };
  }
  return {
    prefix,
    location: rest,
    timeOfDay: '',
    raw,
    isValid: false,
  };
}

export const COMMON_SCENE_PREFIXES = ['INT.', 'EXT.', 'INT./EXT.', 'EXT./INT.', 'I/E.'];

export const COMMON_TIMES_OF_DAY = [
  'DÍA',
  'NOCHE',
  'ATARDECER',
  'AMANECER',
  'MAÑANA',
  'TARDE',
  'CONTINUO',
  'MÁS TARDE',
  'MISMO MOMENTO',
  'FLASHBACK',
];

export const COMMON_TRANSITIONS = [
  'CORTE A:',
  'FUNDIDO A NEGRO.',
  'FUNDIDO DESDE NEGRO:',
  'DISOLVENCIA A:',
  'CORTE DIRECTO A:',
  'CORTE EN L A:',
  'CORTE EN J A:',
  'ENCADENADO A:',
  'BARRIDO A:',
  'FIN',
];

export function stripCharacterExtension(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

export function normalizeCharacterKey(name: string): string {
  return stripCharacterExtension(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9\s]/g, '')
    .trim();
}

export function detectBlockTypeOnInput(
  text: string,
  currentType: ScreenplayElementType,
  previousBlockType?: ScreenplayElementType
): ScreenplayElementType | null {
  const trimmed = text.trimStart();
  if (!trimmed) return null;

  // INT. / EXT. / I/E. at start of line inside action or scene
  if (
    (currentType === 'action' || currentType === 'scene') &&
    /^(INT\.|EXT\.|INT\/EXT\.|INT\.\/EXT\.|EXT\.\/INT\.|I\/E\.)\s+/i.test(trimmed)
  ) {
    return currentType !== 'scene' ? 'scene' : null;
  }

  // Opening parenthesis inside dialogue or immediately after character becomes parenthetical
  if (
    trimmed.startsWith('(') &&
    (currentType === 'dialogue' ||
      (currentType === 'action' && previousBlockType === 'character'))
  ) {
    return 'parenthetical';
  }

  // Known transition ending with ':' or FADE OUT / FUNDIDO A NEGRO
  if (
    currentType === 'action' &&
    (/^(CORTE A:|FUNDIDO A|DISOLVENCIA A:|CORTE DIRECTO A:|FADE OUT\.|CUT TO:|SMASH CUT TO:)/i.test(
      trimmed
    ) ||
      (/^[A-ZÁÉÍÓÚÑ\s]{3,28}:$/.test(trimmed) && !SCENE_PREFIX_RE.test(trimmed)))
  ) {
    return 'transition';
  }

  // Act / sequence divider
  if (
    currentType === 'action' &&
    /^(ACTO\s+(I|II|III|IV|V|\d+)|PRÓLOGO|EPÍLOGO|TEASER|FIN DEL ACTO)/i.test(trimmed)
  ) {
    return 'act';
  }

  return null;
}

export function formatBlockTextForRule(
  text: string,
  type: ScreenplayElementType,
  format: ScreenplayFormatSettings
): string {
  const rule = format.elements[type];
  let out = text;
  if (format.autoUppercase && rule?.uppercase) {
    out = out.toUpperCase();
  }
  if (type === 'parenthetical' && out.trim().length > 0) {
    const t = out.trim();
    if (!t.startsWith('(') && !t.endsWith(')')) {
      out = `(${t})`;
    }
  }
  return out;
}

export function getNextElementTypeOnEnter(
  currentType: ScreenplayElementType,
  isCurrentEmpty: boolean,
  format: ScreenplayFormatSettings
): ScreenplayElementType {
  const rule = format.keyboardFlow[currentType] ?? DEFAULT_KEYBOARD_FLOW[currentType];
  return isCurrentEmpty ? rule.enterEmptyNext : rule.enterNext;
}

export function cycleElementTypeOnTab(
  currentType: ScreenplayElementType,
  format: ScreenplayFormatSettings,
  reverse = false
): ScreenplayElementType {
  if (!reverse) {
    const rule = format.keyboardFlow[currentType] ?? DEFAULT_KEYBOARD_FLOW[currentType];
    return rule.tabNext;
  }
  const idx = SCREENPLAY_ELEMENT_ORDER.indexOf(currentType);
  const prevIdx = (idx - 1 + SCREENPLAY_ELEMENT_ORDER.length) % SCREENPLAY_ELEMENT_ORDER.length;
  return SCREENPLAY_ELEMENT_ORDER[prevIdx];
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j], dp[j - 1]) + 1;
      }
      prev = tmp;
    }
  }
  return dp[n];
}

export interface CharacterInconsistency {
  variantA: string;
  variantB: string;
  reason: 'diacritic-or-punctuation' | 'typo-similar';
  countA: number;
  countB: number;
}

export function syncCharactersFromBlocks(
  blocks: ScreenplayBlock[],
  existing: ScreenplayCharacter[]
): ScreenplayCharacter[] {
  const byDisplayName = new Map<string, ScreenplayCharacter>();
  for (const ch of existing) {
    const upper = stripCharacterExtension(ch.name);
    if (upper) {
      byDisplayName.set(upper, { ...ch, name: upper, normalizedName: normalizeCharacterKey(upper) });
    }
  }

  for (const b of blocks) {
    if (b.type !== 'character') continue;
    const baseName = stripCharacterExtension(b.text);
    if (!baseName) continue;
    if (!byDisplayName.has(baseName)) {
      byDisplayName.set(baseName, {
        id: crypto.randomUUID(),
        name: baseName,
        normalizedName: normalizeCharacterKey(baseName),
        alias: '',
        description: '',
        notes: '',
      });
    }
  }

  return Array.from(byDisplayName.values());
}

export function findInconsistentCharacterNames(
  blocks: ScreenplayBlock[]
): CharacterInconsistency[] {
  const counts = new Map<string, number>();
  for (const b of blocks) {
    if (b.type !== 'character') continue;
    const base = stripCharacterExtension(b.text);
    if (!base) continue;
    counts.set(base, (counts.get(base) ?? 0) + 1);
  }
  const names = Array.from(counts.keys());
  const issues: CharacterInconsistency[] = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      const normA = normalizeCharacterKey(a);
      const normB = normalizeCharacterKey(b);
      if (normA && normA === normB && a !== b) {
        issues.push({
          variantA: a,
          variantB: b,
          reason: 'diacritic-or-punctuation',
          countA: counts.get(a) ?? 0,
          countB: counts.get(b) ?? 0,
        });
      } else if (
        normA.length >= 3 &&
        normB.length >= 3 &&
        Math.abs(normA.length - normB.length) <= 1 &&
        levenshtein(normA, normB) === 1
      ) {
        issues.push({
          variantA: a,
          variantB: b,
          reason: 'typo-similar',
          countA: counts.get(a) ?? 0,
          countB: counts.get(b) ?? 0,
        });
      }
    }
  }
  return issues;
}

export function getScreenplayAutocompleteSuggestions(
  doc: ScreenplayDocument,
  blockType: ScreenplayElementType,
  query: string
): Array<{ value: string; label: string; category: string }> {
  if (!doc.format.autocompleteEnabled) return [];
  const q = query.trim().toUpperCase();
  const out: Array<{ value: string; label: string; category: string }> = [];

  if (blockType === 'character' && doc.format.autocompleteCharacters) {
    const freq = new Map<string, number>();
    for (const b of doc.blocks) {
      if (b.type === 'character') {
        const name = stripCharacterExtension(b.text);
        if (name) freq.set(name, (freq.get(name) ?? 0) + 1);
      }
    }
    const candidates = new Set<string>([
      ...doc.characters.map((c) => stripCharacterExtension(c.name)).filter(Boolean),
      ...Array.from(freq.keys()),
    ]);
    const sorted = Array.from(candidates)
      .filter((name) => !q || name.includes(q))
      .sort((a, b) => (freq.get(b) ?? 0) - (freq.get(a) ?? 0) || a.localeCompare(b));
    for (const name of sorted.slice(0, 8)) {
      out.push({
        value: name,
        label: name,
        category: freq.get(name) ? `${freq.get(name)} interv.` : 'Personaje',
      });
    }
    if (q && !q.includes('(') && q.length >= 2) {
      for (const ext of ['(V.O.)', '(O.S.)', '(CONT\'D)', '(O.C.)']) {
        out.push({ value: `${q} ${ext}`, label: `${q} ${ext}`, category: 'Extensión' });
      }
    }
    return out.slice(0, 8);
  }

  if (blockType === 'scene') {
    const upperRaw = query.toUpperCase();
    // 1. Prefix suggestions when line is short or has no prefix yet
    const parsed = parseSceneHeading(query);
    if (!parsed.prefix) {
      for (const pref of COMMON_SCENE_PREFIXES) {
        if (!q || pref.startsWith(q)) {
          out.push({ value: `${pref} `, label: `${pref} `, category: 'Encabezado' });
        }
      }
    } else if (upperRaw.includes(' - ') || upperRaw.endsWith('-')) {
      // 3. Time of day suggestions after " - "
      if (doc.format.autocompleteTimes) {
        const dashIdx = upperRaw.lastIndexOf('-');
        const beforeDash = upperRaw.slice(0, dashIdx).trim();
        const afterDash = upperRaw.slice(dashIdx + 1).trim();
        for (const tod of COMMON_TIMES_OF_DAY) {
          if (!afterDash || tod.startsWith(afterDash)) {
            out.push({
              value: `${beforeDash} - ${tod}`,
              label: tod,
              category: 'Momento',
            });
          }
        }
      }
    } else if (doc.format.autocompleteLocations) {
      // 2. Previously used locations
      const locs = new Map<string, number>();
      for (const b of doc.blocks) {
        if (b.type === 'scene') {
          const p = parseSceneHeading(b.text);
          if (p.location) locs.set(p.location.toUpperCase(), (locs.get(p.location.toUpperCase()) ?? 0) + 1);
        }
      }
      const typedLoc = parsed.location.toUpperCase();
      for (const [loc] of Array.from(locs.entries()).sort((a, b) => b[1] - a[1])) {
        if (!typedLoc || (loc.includes(typedLoc) && loc !== typedLoc)) {
          out.push({
            value: `${parsed.prefix} ${loc} - `,
            label: `${parsed.prefix} ${loc}`,
            category: 'Locación',
          });
        }
      }
      if (parsed.location.length >= 2) {
        for (const tod of COMMON_TIMES_OF_DAY.slice(0, 4)) {
          out.push({
            value: `${parsed.prefix} ${parsed.location.toUpperCase()} - ${tod}`,
            label: `... - ${tod}`,
            category: 'Momento',
          });
        }
      }
    }
    return out.slice(0, 8);
  }

  if (blockType === 'transition' && doc.format.autocompleteTransitions) {
    for (const tr of COMMON_TRANSITIONS) {
      if (!q || tr.includes(q)) {
        out.push({ value: tr, label: tr, category: 'Transición' });
      }
    }
    return out.slice(0, 8);
  }

  return out;
}

export function renumberScenesSequentially(blocks: ScreenplayBlock[]): ScreenplayBlock[] {
  let num = 1;
  return blocks.map((b) => {
    if (b.type !== 'scene') return b;
    const updated = { ...b, sceneNumber: String(num) };
    num += 1;
    return updated;
  });
}

export interface SceneGroupRange {
  sceneBlockId: string;
  sceneNumber: string;
  headingText: string;
  startIndex: number;
  endIndex: number; // exclusive
}

export function getSceneRanges(blocks: ScreenplayBlock[]): SceneGroupRange[] {
  const ranges: SceneGroupRange[] = [];
  let seq = 1;
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].type === 'scene') {
      if (ranges.length > 0) {
        ranges[ranges.length - 1].endIndex = i;
      }
      ranges.push({
        sceneBlockId: blocks[i].id,
        sceneNumber: blocks[i].sceneNumber || String(seq),
        headingText: blocks[i].text,
        startIndex: i,
        endIndex: blocks.length,
      });
      seq += 1;
    }
  }
  return ranges;
}

export function moveSceneInBlocks(
  blocks: ScreenplayBlock[],
  sceneBlockId: string,
  targetSceneIndex: number
): ScreenplayBlock[] {
  const ranges = getSceneRanges(blocks);
  const fromIdx = ranges.findIndex((r) => r.sceneBlockId === sceneBlockId);
  if (fromIdx < 0 || ranges.length < 2) return blocks;
  const clampedTarget = Math.max(0, Math.min(ranges.length - 1, targetSceneIndex));
  if (fromIdx === clampedTarget) return blocks;

  const preamble = blocks.slice(0, ranges[0].startIndex);
  const sceneSlices = ranges.map((r) => blocks.slice(r.startIndex, r.endIndex));
  const [moving] = sceneSlices.splice(fromIdx, 1);
  sceneSlices.splice(clampedTarget, 0, moving);

  const rebuilt = [...preamble, ...sceneSlices.flat()];
  return renumberScenesSequentially(rebuilt);
}

export function renameCharacterAcrossBlocks(
  doc: ScreenplayDocument,
  fromName: string,
  toName: string
): ScreenplayDocument {
  const fromNorm = normalizeCharacterKey(fromName);
  const nextUpper = stripCharacterExtension(toName);
  if (!fromNorm || !nextUpper) return doc;

  const nextBlocks = doc.blocks.map((b) => {
    if (b.type !== 'character') return b;
    if (normalizeCharacterKey(b.text) !== fromNorm) return b;
    const extMatch = b.text.match(/\s*(\([^)]*\))\s*$/);
    return {
      ...b,
      text: extMatch ? `${nextUpper} ${extMatch[1]}` : nextUpper,
      updatedAt: Date.now(),
    };
  });

  const nextChars = syncCharactersFromBlocks(
    nextBlocks,
    doc.characters.filter((c) => normalizeCharacterKey(c.name) !== fromNorm)
  );

  return {
    ...doc,
    blocks: nextBlocks,
    characters: nextChars,
  };
}
