import type { ScreenplayBlock, ScreenplayDocument, ScreenplayElementType } from '../types/print';
import { normalizeCharacterKey, stripCharacterExtension } from './screenplayEngine';

export type BlockDiffKind = 'unchanged' | 'added' | 'removed' | 'modified';

export interface BlockDiffEntry {
  id: string;
  kind: BlockDiffKind;
  blockId: string;
  baseType?: ScreenplayElementType;
  currentType?: ScreenplayElementType;
  baseText?: string;
  currentText?: string;
  sceneHeading?: string;
}

export interface SceneDiffSummary {
  sceneHeading: string;
  status: 'added' | 'removed' | 'modified' | 'unchanged';
  addedBlocks: number;
  removedBlocks: number;
  modifiedBlocks: number;
}

export interface CharacterDiffSummary {
  characterName: string;
  baseInterventions: number;
  currentInterventions: number;
  deltaInterventions: number;
}

export interface ScreenplayDiffReport {
  entries: BlockDiffEntry[];
  changedEntries: BlockDiffEntry[];
  addedCount: number;
  removedCount: number;
  modifiedCount: number;
  sceneSummaries: SceneDiffSummary[];
  characterSummaries: CharacterDiffSummary[];
}

function lcsDiffBlocks(
  baseBlocks: ScreenplayBlock[],
  currBlocks: ScreenplayBlock[]
): Array<{ kind: 'equal' | 'remove' | 'add'; baseIdx?: number; currIdx?: number }> {
  // Match primarily by block id when available, or normalized type+text signature
  const m = baseBlocks.length;
  const n = currBlocks.length;

  // Guard for very large scripts (>1200 blocks) with fast ID+position fallback
  if (m * n > 600000) {
    const baseById = new Map(baseBlocks.map((b, i) => [b.id, i]));
    const matchedBase = new Set<number>();
    const ops: Array<{ kind: 'equal' | 'remove' | 'add'; baseIdx?: number; currIdx?: number }> = [];
    for (let j = 0; j < n; j++) {
      const bi = baseById.get(currBlocks[j].id);
      if (bi !== undefined) {
        matchedBase.add(bi);
        ops.push({ kind: 'equal', baseIdx: bi, currIdx: j });
      } else {
        ops.push({ kind: 'add', currIdx: j });
      }
    }
    for (let i = 0; i < m; i++) {
      if (!matchedBase.has(i)) {
        ops.unshift({ kind: 'remove', baseIdx: i });
      }
    }
    return ops;
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const isSame = (a: ScreenplayBlock, b: ScreenplayBlock) =>
    a.id === b.id || (a.type === b.type && a.text.trim() === b.text.trim());

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (isSame(baseBlocks[i], currBlocks[j])) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: Array<{ kind: 'equal' | 'remove' | 'add'; baseIdx?: number; currIdx?: number }> = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (isSame(baseBlocks[i], currBlocks[j])) {
      result.push({ kind: 'equal', baseIdx: i, currIdx: j });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ kind: 'remove', baseIdx: i });
      i++;
    } else {
      result.push({ kind: 'add', currIdx: j });
      j++;
    }
  }
  while (i < m) {
    result.push({ kind: 'remove', baseIdx: i++ });
  }
  while (j < n) {
    result.push({ kind: 'add', currIdx: j++ });
  }
  return result;
}

export function compareScreenplayVersions(
  baseDoc: ScreenplayDocument,
  currentDoc: ScreenplayDocument
): ScreenplayDiffReport {
  const baseBlocks = baseDoc.blocks;
  const currBlocks = currentDoc.blocks;
  const ops = lcsDiffBlocks(baseBlocks, currBlocks);

  const entries: BlockDiffEntry[] = [];
  let activeSceneHeading = 'Inicio del guion';

  // Pair consecutive remove+add of same position when type/context matches closely as 'modified'
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    if (op.kind === 'equal' && op.baseIdx !== undefined && op.currIdx !== undefined) {
      const b = baseBlocks[op.baseIdx];
      const c = currBlocks[op.currIdx];
      if (c.type === 'scene') activeSceneHeading = c.text || 'Escena';
      const isModified = b.type !== c.type || b.text !== c.text;
      entries.push({
        id: `diff-${k}-${c.id}`,
        kind: isModified ? 'modified' : 'unchanged',
        blockId: c.id,
        baseType: b.type,
        currentType: c.type,
        baseText: b.text,
        currentText: c.text,
        sceneHeading: activeSceneHeading,
      });
    } else if (
      op.kind === 'remove' &&
      ops[k + 1]?.kind === 'add' &&
      op.baseIdx !== undefined &&
      ops[k + 1].currIdx !== undefined &&
      baseBlocks[op.baseIdx].type === currBlocks[ops[k + 1].currIdx!].type
    ) {
      const b = baseBlocks[op.baseIdx];
      const c = currBlocks[ops[k + 1].currIdx!];
      if (c.type === 'scene') activeSceneHeading = c.text || 'Escena';
      entries.push({
        id: `diff-${k}-${c.id}`,
        kind: 'modified',
        blockId: c.id,
        baseType: b.type,
        currentType: c.type,
        baseText: b.text,
        currentText: c.text,
        sceneHeading: activeSceneHeading,
      });
      k += 1;
    } else if (op.kind === 'remove' && op.baseIdx !== undefined) {
      const b = baseBlocks[op.baseIdx];
      if (b.type === 'scene') activeSceneHeading = b.text || 'Escena eliminada';
      entries.push({
        id: `diff-rem-${k}-${b.id}`,
        kind: 'removed',
        blockId: b.id,
        baseType: b.type,
        baseText: b.text,
        sceneHeading: activeSceneHeading,
      });
    } else if (op.kind === 'add' && op.currIdx !== undefined) {
      const c = currBlocks[op.currIdx];
      if (c.type === 'scene') activeSceneHeading = c.text || 'Escena nueva';
      entries.push({
        id: `diff-add-${k}-${c.id}`,
        kind: 'added',
        blockId: c.id,
        currentType: c.type,
        currentText: c.text,
        sceneHeading: activeSceneHeading,
      });
    }
  }

  const changedEntries = entries.filter((e) => e.kind !== 'unchanged');

  // Scene diff aggregation
  const sceneBuckets = new Map<
    string,
    { added: number; removed: number; modified: number; total: number }
  >();
  for (const e of entries) {
    const key = e.sceneHeading || 'Inicio del guion';
    const cur = sceneBuckets.get(key) ?? { added: 0, removed: 0, modified: 0, total: 0 };
    cur.total += 1;
    if (e.kind === 'added') cur.added += 1;
    if (e.kind === 'removed') cur.removed += 1;
    if (e.kind === 'modified') cur.modified += 1;
    sceneBuckets.set(key, cur);
  }
  const sceneSummaries: SceneDiffSummary[] = Array.from(sceneBuckets.entries()).map(
    ([sceneHeading, st]) => ({
      sceneHeading,
      status:
        st.added === st.total
          ? 'added'
          : st.removed === st.total
            ? 'removed'
            : st.added + st.removed + st.modified > 0
              ? 'modified'
              : 'unchanged',
      addedBlocks: st.added,
      removedBlocks: st.removed,
      modifiedBlocks: st.modified,
    })
  );

  // Character intervention delta
  const countChar = (blocks: ScreenplayBlock[]) => {
    const m = new Map<string, { name: string; count: number }>();
    for (const b of blocks) {
      if (b.type !== 'character') continue;
      const name = stripCharacterExtension(b.text);
      const key = normalizeCharacterKey(name);
      if (!key) continue;
      const cur = m.get(key);
      if (cur) cur.count += 1;
      else m.set(key, { name, count: 1 });
    }
    return m;
  };
  const baseChars = countChar(baseBlocks);
  const currChars = countChar(currBlocks);
  const allKeys = new Set([...baseChars.keys(), ...currChars.keys()]);
  const characterSummaries: CharacterDiffSummary[] = Array.from(allKeys)
    .map((key) => {
      const b = baseChars.get(key);
      const c = currChars.get(key);
      const baseInterventions = b?.count ?? 0;
      const currentInterventions = c?.count ?? 0;
      return {
        characterName: c?.name ?? b?.name ?? key,
        baseInterventions,
        currentInterventions,
        deltaInterventions: currentInterventions - baseInterventions,
      };
    })
    .filter((x) => x.deltaInterventions !== 0 || x.currentInterventions > 0)
    .sort((a, b) => Math.abs(b.deltaInterventions) - Math.abs(a.deltaInterventions));

  return {
    entries,
    changedEntries,
    addedCount: entries.filter((e) => e.kind === 'added').length,
    removedCount: entries.filter((e) => e.kind === 'removed').length,
    modifiedCount: entries.filter((e) => e.kind === 'modified').length,
    sceneSummaries,
    characterSummaries,
  };
}
