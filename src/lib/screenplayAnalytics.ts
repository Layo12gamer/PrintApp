import type {
  ScreenplayBlock,
  ScreenplayDocument,
  ScreenplayElementType,
} from '../types/print';
import {
  findInconsistentCharacterNames,
  normalizeCharacterKey,
  parseSceneHeading,
  SCREENPLAY_ELEMENT_ORDER,
  stripCharacterExtension,
} from './screenplayEngine';
import {
  formatEighthsLabel,
  getCharsPerLineForElement,
  paginateScreenplay,
  type PaginatedScreenplayResult,
  wrapTextToLines,
} from './screenplayPagination';

export interface ScreenplayOverviewReport {
  totalPages: number;
  estimatedMinutes: number;
  totalScenes: number;
  totalBlocks: number;
  totalWords: number;
  totalLines: number;
  dialogueLines: number;
  dialogueWords: number;
  actionWords: number;
  dialogueToActionRatio: number; // %
  uniqueCharacters: number;
  uniqueLocations: number;
  elementBreakdown: Array<{
    type: ScreenplayElementType;
    label: string;
    blocks: number;
    lines: number;
    words: number;
    percentLines: number;
  }>;
}

export interface ScreenplaySceneReportItem {
  sceneBlockId: string;
  sceneNumber: string;
  heading: string;
  prefix: string;
  location: string;
  timeOfDay: string;
  startPage: number;
  lengthEighths: number;
  lengthLabel: string;
  characters: string[];
  dialogueWords: number;
  actionWords: number;
  totalWords: number;
  dialoguePercent: number;
  hasNote: boolean;
}

export interface ScreenplayCharacterReportItem {
  key: string;
  name: string;
  interventions: number;
  dialogueLines: number;
  spokenWords: number;
  dialogueSharePercent: number;
  firstPage: number;
  firstSceneNumber: string;
  scenes: string[];
  timelineDistribution: number[]; // per-decile bucket counts (10 buckets)
}

export interface ScreenplayLocationReportItem {
  location: string;
  sceneCount: number;
  intCount: number;
  extCount: number;
  sceneNumbers: string[];
  totalEighths: number;
  characters: string[];
}

export interface ScreenplayFullReport {
  overview: ScreenplayOverviewReport;
  scenes: ScreenplaySceneReportItem[];
  characters: ScreenplayCharacterReportItem[];
  locations: ScreenplayLocationReportItem[];
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function computeScreenplayReports(
  doc: ScreenplayDocument,
  paginatedInput?: PaginatedScreenplayResult
): ScreenplayFullReport {
  const paginated = paginatedInput ?? paginateScreenplay(doc);
  const blocks = doc.blocks;

  const typeStats = new Map<
    ScreenplayElementType,
    { blocks: number; lines: number; words: number }
  >();
  for (const t of SCREENPLAY_ELEMENT_ORDER) {
    typeStats.set(t, { blocks: 0, lines: 0, words: 0 });
  }

  let totalWords = 0;
  let totalLines = 0;
  let dialogueLines = 0;
  let dialogueWords = 0;
  let actionWords = 0;

  // Per-scene accumulator
  const scenes: ScreenplaySceneReportItem[] = [];
  let currentScene: {
    block: ScreenplayBlock;
    sceneNumber: string;
    chars: Set<string>;
    dialogueWords: number;
    actionWords: number;
    totalWords: number;
  } | null = null;
  let seq = 1;

  // Per-character accumulator
  const charStats = new Map<
    string,
    {
      displayName: string;
      interventions: number;
      dialogueLines: number;
      spokenWords: number;
      firstPage: number;
      firstSceneNumber: string;
      scenes: Set<string>;
      blockIndices: number[];
    }
  >();

  let activeCharKey: string | null = null;
  let currentSceneNumber = '—';

  const flushScene = () => {
    if (!currentScene) return;
    const parsed = parseSceneHeading(currentScene.block.text);
    const eighths = paginated.sceneLengthEighths[currentScene.block.id] ?? 1;
    const totalW = currentScene.totalWords;
    scenes.push({
      sceneBlockId: currentScene.block.id,
      sceneNumber: currentScene.sceneNumber,
      heading: currentScene.block.text || 'ESCENA SIN ENCABEZADO',
      prefix: parsed.prefix || '—',
      location: parsed.location || 'Sin locación',
      timeOfDay: parsed.timeOfDay || '—',
      startPage: paginated.blockToPage[currentScene.block.id] ?? 1,
      lengthEighths: eighths,
      lengthLabel: formatEighthsLabel(eighths),
      characters: Array.from(currentScene.chars),
      dialogueWords: currentScene.dialogueWords,
      actionWords: currentScene.actionWords,
      totalWords: totalW,
      dialoguePercent:
        currentScene.dialogueWords + currentScene.actionWords > 0
          ? Math.round(
              (currentScene.dialogueWords /
                (currentScene.dialogueWords + currentScene.actionWords)) *
                100
            )
          : 0,
      hasNote: Boolean(doc.sceneNotes[currentScene.block.id]?.note?.trim()),
    });
  };

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const words = countWords(b.text);
    const lines = wrapTextToLines(b.text, getCharsPerLineForElement(b.type, doc.format)).length;

    const bucket = typeStats.get(b.type)!;
    bucket.blocks += 1;
    bucket.lines += lines;
    bucket.words += words;

    totalWords += words;
    totalLines += lines;

    if (b.type === 'dialogue') {
      dialogueLines += lines;
      dialogueWords += words;
    } else if (b.type === 'action') {
      actionWords += words;
    }

    if (b.type === 'scene') {
      flushScene();
      const sNum = b.sceneNumber || String(seq);
      seq += 1;
      currentSceneNumber = sNum;
      activeCharKey = null;
      currentScene = {
        block: b,
        sceneNumber: sNum,
        chars: new Set<string>(),
        dialogueWords: 0,
        actionWords: 0,
        totalWords: words,
      };
    } else if (currentScene) {
      currentScene.totalWords += words;
      if (b.type === 'dialogue') currentScene.dialogueWords += words;
      if (b.type === 'action') currentScene.actionWords += words;
    }

    if (b.type === 'character') {
      const displayName = stripCharacterExtension(b.text);
      const key = normalizeCharacterKey(displayName);
      if (key) {
        activeCharKey = key;
        if (currentScene) currentScene.chars.add(displayName);
        const existing = charStats.get(key);
        const pageNum = paginated.blockToPage[b.id] ?? 1;
        if (existing) {
          existing.interventions += 1;
          existing.scenes.add(currentSceneNumber);
          existing.blockIndices.push(i);
        } else {
          charStats.set(key, {
            displayName,
            interventions: 1,
            dialogueLines: 0,
            spokenWords: 0,
            firstPage: pageNum,
            firstSceneNumber: currentSceneNumber,
            scenes: new Set([currentSceneNumber]),
            blockIndices: [i],
          });
        }
      }
    } else if (b.type === 'dialogue' && activeCharKey) {
      const ch = charStats.get(activeCharKey);
      if (ch) {
        ch.dialogueLines += lines;
        ch.spokenWords += words;
      }
    } else if (b.type !== 'parenthetical') {
      activeCharKey = null;
    }
  }
  flushScene();

  const totalBlocksSafe = Math.max(1, blocks.length);
  const characters: ScreenplayCharacterReportItem[] = Array.from(charStats.entries())
    .map(([key, c]) => {
      const buckets = new Array(10).fill(0);
      for (const idx of c.blockIndices) {
        const bIdx = Math.min(9, Math.floor((idx / totalBlocksSafe) * 10));
        buckets[bIdx] += 1;
      }
      return {
        key,
        name: c.displayName,
        interventions: c.interventions,
        dialogueLines: c.dialogueLines,
        spokenWords: c.spokenWords,
        dialogueSharePercent:
          dialogueWords > 0 ? Math.round((c.spokenWords / dialogueWords) * 100) : 0,
        firstPage: c.firstPage,
        firstSceneNumber: c.firstSceneNumber,
        scenes: Array.from(c.scenes),
        timelineDistribution: buckets,
      };
    })
    .sort((a, b) => b.spokenWords - a.spokenWords || b.interventions - a.interventions);

  // Location aggregation
  const locMap = new Map<
    string,
    {
      sceneCount: number;
      intCount: number;
      extCount: number;
      sceneNumbers: string[];
      totalEighths: number;
      chars: Set<string>;
    }
  >();

  for (const sc of scenes) {
    const locKey = sc.location.toUpperCase();
    const cur = locMap.get(locKey) ?? {
      sceneCount: 0,
      intCount: 0,
      extCount: 0,
      sceneNumbers: [],
      totalEighths: 0,
      chars: new Set<string>(),
    };
    cur.sceneCount += 1;
    if (sc.prefix.includes('INT')) cur.intCount += 1;
    if (sc.prefix.includes('EXT')) cur.extCount += 1;
    cur.sceneNumbers.push(sc.sceneNumber);
    cur.totalEighths += sc.lengthEighths;
    for (const ch of sc.characters) cur.chars.add(ch);
    locMap.set(locKey, cur);
  }

  const locations: ScreenplayLocationReportItem[] = Array.from(locMap.entries())
    .map(([location, info]) => ({
      location,
      sceneCount: info.sceneCount,
      intCount: info.intCount,
      extCount: info.extCount,
      sceneNumbers: info.sceneNumbers,
      totalEighths: info.totalEighths,
      characters: Array.from(info.chars),
    }))
    .sort((a, b) => b.sceneCount - a.sceneCount);

  const elementBreakdown = SCREENPLAY_ELEMENT_ORDER.map((type) => {
    const st = typeStats.get(type)!;
    return {
      type,
      label: doc.format.elements[type].shortLabel,
      blocks: st.blocks,
      lines: st.lines,
      words: st.words,
      percentLines: totalLines > 0 ? Math.round((st.lines / totalLines) * 100) : 0,
    };
  }).filter((e) => e.blocks > 0);

  return {
    overview: {
      totalPages: paginated.totalPages,
      estimatedMinutes: Math.max(1, paginated.totalPages),
      totalScenes: scenes.length,
      totalBlocks: blocks.length,
      totalWords,
      totalLines,
      dialogueLines,
      dialogueWords,
      actionWords,
      dialogueToActionRatio:
        dialogueWords + actionWords > 0
          ? Math.round((dialogueWords / (dialogueWords + actionWords)) * 100)
          : 0,
      uniqueCharacters: characters.length,
      uniqueLocations: locations.length,
      elementBreakdown,
    },
    scenes,
    characters,
    locations,
  };
}

export type ScriptIssueSeverity = 'error' | 'warning' | 'info';

export interface ScriptLintIssue {
  id: string;
  severity: ScriptIssueSeverity;
  code: string;
  title: string;
  detail: string;
  blockId: string;
  pageNumber: number;
}

export function auditScreenplay(
  doc: ScreenplayDocument,
  paginatedInput?: PaginatedScreenplayResult
): ScriptLintIssue[] {
  const paginated = paginatedInput ?? paginateScreenplay(doc);
  const issues: ScriptLintIssue[] = [];
  const blocks = doc.blocks;

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const prev = blocks[i - 1];
    const next = blocks[i + 1];
    const pageNumber = paginated.blockToPage[b.id] ?? 1;
    const trimmed = b.text.trim();

    if (!trimmed) {
      issues.push({
        id: `empty-${b.id}`,
        severity: 'info',
        code: 'BLOQUE_VACÍO',
        title: `Bloque de ${doc.format.elements[b.type].shortLabel} vacío`,
        detail: 'Hay un bloque sin contenido; puedes completarlo o eliminarlo para mantener limpio el guion.',
        blockId: b.id,
        pageNumber,
      });
      continue;
    }

    if (b.type === 'scene') {
      const parsed = parseSceneHeading(trimmed);
      if (!parsed.prefix) {
        issues.push({
          id: `scene-prefix-${b.id}`,
          severity: 'warning',
          code: 'ENCABEZADO_SIN_PREFIJO',
          title: 'Escena sin INT. / EXT.',
          detail: `"${trimmed}" no comienza con INT., EXT. o INT./EXT.`,
          blockId: b.id,
          pageNumber,
        });
      } else if (!parsed.location || !parsed.timeOfDay) {
        issues.push({
          id: `scene-incomplete-${b.id}`,
          severity: 'warning',
          code: 'ENCABEZADO_INCOMPLETO',
          title: 'Encabezado de escena incompleto',
          detail: !parsed.location
            ? 'Falta especificar la locación después de INT./EXT.'
            : 'Falta especificar el momento del día (ej. - DÍA o - NOCHE).',
          blockId: b.id,
          pageNumber,
        });
      }
    }

    if (b.type === 'character') {
      const hasDialogueAfter =
        next?.type === 'dialogue' ||
        (next?.type === 'parenthetical' && blocks[i + 2]?.type === 'dialogue');
      if (!hasDialogueAfter) {
        issues.push({
          id: `char-nodlg-${b.id}`,
          severity: 'error',
          code: 'PERSONAJE_SIN_DIÁLOGO',
          title: `Personaje "${trimmed}" sin diálogo`,
          detail: 'Todo elemento de Personaje debe ir seguido de un Diálogo o Acotación + Diálogo.',
          blockId: b.id,
          pageNumber,
        });
      }
    }

    if (b.type === 'dialogue') {
      const precededByChar =
        prev?.type === 'character' ||
        (prev?.type === 'parenthetical' && blocks[i - 2]?.type === 'character') ||
        prev?.type === 'dialogue';
      if (!precededByChar) {
        issues.push({
          id: `dlg-nochar-${b.id}`,
          severity: 'error',
          code: 'DIÁLOGO_HUÉRFANO',
          title: 'Diálogo sin personaje previo',
          detail: 'Este diálogo no está asociado a un elemento de Personaje inmediatamente anterior.',
          blockId: b.id,
          pageNumber,
        });
      }
    }

    if (b.type === 'parenthetical') {
      const inDialogueContext =
        prev?.type === 'character' ||
        prev?.type === 'dialogue' ||
        prev?.type === 'parenthetical';
      if (!inDialogueContext) {
        issues.push({
          id: `paren-misplaced-${b.id}`,
          severity: 'warning',
          code: 'ACOTACIÓN_FUERA_DE_LUGAR',
          title: 'Acotación fuera de bloque de diálogo',
          detail: 'Las acotaciones deben colocarse debajo de un Personaje o dentro de un Diálogo.',
          blockId: b.id,
          pageNumber,
        });
      }
      if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) {
        issues.push({
          id: `paren-parens-${b.id}`,
          severity: 'info',
          code: 'ACOTACIÓN_SIN_PARÉNTESIS',
          title: 'Acotación sin paréntesis completos',
          detail: 'Conviene encerrar la acotación entre paréntesis: (en voz baja).',
          blockId: b.id,
          pageNumber,
        });
      }
    }

    if (b.type === 'transition' && !trimmed.endsWith(':') && !trimmed.endsWith('.')) {
      issues.push({
        id: `trans-punct-${b.id}`,
        severity: 'info',
        code: 'TRANSICIÓN_FORMATO',
        title: 'Transición sin ":" o "." final',
        detail: `"${trimmed}" suele escribirse como "CORTE A:" o "FUNDIDO A NEGRO.".`,
        blockId: b.id,
        pageNumber,
      });
    }
  }

  // Character name inconsistencies
  const charInconsistencies = findInconsistentCharacterNames(blocks);
  for (const inc of charInconsistencies) {
    const firstBlock = blocks.find(
      (b) => b.type === 'character' && stripCharacterExtension(b.text) === inc.variantB
    );
    issues.push({
      id: `char-inc-${inc.variantA}-${inc.variantB}`,
      severity: 'warning',
      code: 'NOMBRE_INCONSISTENTE',
      title: `Posible nombre inconsistente: "${inc.variantA}" vs "${inc.variantB}"`,
      detail:
        inc.reason === 'diacritic-or-punctuation'
          ? `Difieren en acentos o signos (${inc.countA} vs ${inc.countB} apariciones).`
          : `Escritura muy similar (${inc.countA} vs ${inc.countB} apariciones). Verifica si es el mismo personaje.`,
      blockId: firstBlock?.id ?? blocks[0]?.id ?? '',
      pageNumber: firstBlock ? (paginated.blockToPage[firstBlock.id] ?? 1) : 1,
    });
  }

  return issues;
}
