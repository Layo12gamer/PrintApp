import type {
  ImageAsset,
  PageDocument,
  PageElement,
  PageImageElement,
  SavedTemplate,
  SmartTemplateConfig,
} from '../types/print';
import {
  fitElementToBoxContain,
  fitElementToBoxCoverCrop,
} from './imageUtils';
import { isImageElement } from '../types/print';

export const BUILT_IN_TEMPLATES: SavedTemplate[] = [
  {
    id: 'tpl-1',
    name: '1 imagen por página',
    description: 'Hoja completa centrada respetando proporciones.',
    category: 'fotos',
    createdAt: 1,
    isBuiltIn: true,
    config: {
      presetId: '1',
      name: '1 imagen por página',
      columns: 1,
      rows: 1,
      spacingMm: 5,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-2',
    name: '2 imágenes por página',
    description: 'Dos fotografías amplias (1×2).',
    category: 'fotos',
    createdAt: 2,
    isBuiltIn: true,
    config: {
      presetId: '2',
      name: '2 imágenes por página',
      columns: 1,
      rows: 2,
      spacingMm: 6,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-4',
    name: '4 imágenes por página',
    description: 'Cuadrícula clásica 2×2 para fotos o comprobantes.',
    category: 'fotos',
    createdAt: 3,
    isBuiltIn: true,
    config: {
      presetId: '4',
      name: '4 imágenes por página',
      columns: 2,
      rows: 2,
      spacingMm: 5,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-6',
    name: '6 imágenes por página',
    description: 'Lámina de 6 fotografías uniformes (2×3).',
    category: 'fotos',
    createdAt: 4,
    isBuiltIn: true,
    config: {
      presetId: '6',
      name: '6 imágenes por página',
      columns: 2,
      rows: 3,
      spacingMm: 5,
      fillCrop: false,
      autoRotateToMatchCell: true,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-9',
    name: '9 imágenes por página',
    description: 'Retícula de 9 fotos (3×3).',
    category: 'fotos',
    createdAt: 5,
    isBuiltIn: true,
    config: {
      presetId: '9',
      name: '9 imágenes por página',
      columns: 3,
      rows: 3,
      spacingMm: 4,
      fillCrop: false,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-12',
    name: '12 imágenes por página',
    description: 'Hoja compacta de 12 imágenes (3×4).',
    category: 'fotos',
    createdAt: 6,
    isBuiltIn: true,
    config: {
      presetId: '12',
      name: '12 imágenes por página',
      columns: 3,
      rows: 4,
      spacingMm: 4,
      fillCrop: false,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-id-photo',
    name: 'Fotos tamaño credencial / infantil',
    description: 'Celdas de 35×45 mm ajustables para identificaciones.',
    category: 'documentos',
    createdAt: 7,
    isBuiltIn: true,
    config: {
      presetId: 'id-photo',
      name: 'Fotos tamaño credencial / infantil',
      columns: 4,
      rows: 5,
      spacingMm: 5,
      fillCrop: true,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
      fixedCellWidthMm: 35,
      fixedCellHeightMm: 45,
    },
  },
  {
    id: 'tpl-labels',
    name: 'Hoja de etiquetas (3×7)',
    description: '21 etiquetas configurables por hoja para papelería.',
    category: 'etiquetas',
    createdAt: 8,
    isBuiltIn: true,
    config: {
      presetId: 'labels',
      name: 'Hoja de etiquetas (3×7)',
      columns: 3,
      rows: 7,
      spacingMm: 3,
      fillCrop: false,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
  {
    id: 'tpl-stickers',
    name: 'Hoja de pegatinas (4×5)',
    description: '20 pegatinas cuadradas o circulares por hoja.',
    category: 'etiquetas',
    createdAt: 9,
    isBuiltIn: true,
    config: {
      presetId: 'stickers',
      name: 'Hoja de pegatinas (4×5)',
      columns: 4,
      rows: 5,
      spacingMm: 4,
      fillCrop: false,
      autoRotateToMatchCell: false,
      distribution: 'horizontal',
      alignment: 'center',
      groupSyncEnabled: true,
    },
  },
];

export function computeTemplateCellRects(
  page: PageDocument,
  config: SmartTemplateConfig
): Array<{ xMm: number; yMm: number; wMm: number; hMm: number }> {
  const cols = Math.max(1, config.columns);
  const rows = Math.max(1, config.rows);
  const spacing = Math.max(0, config.spacingMm);

  const printableX = page.marginsMm.left;
  const printableY = page.marginsMm.top;
  const printableW = Math.max(
    10,
    page.widthMm - page.marginsMm.left - page.marginsMm.right
  );
  const printableH = Math.max(
    10,
    page.heightMm - page.marginsMm.top - page.marginsMm.bottom
  );

  const maxCellW = Math.max(5, (printableW - spacing * (cols - 1)) / cols);
  const maxCellH = Math.max(5, (printableH - spacing * (rows - 1)) / rows);

  const cellW = config.fixedCellWidthMm
    ? Math.min(maxCellW, Math.max(5, config.fixedCellWidthMm))
    : maxCellW;
  const cellH = config.fixedCellHeightMm
    ? Math.min(maxCellH, Math.max(5, config.fixedCellHeightMm))
    : maxCellH;

  const totalGridW = cols * cellW + (cols - 1) * spacing;
  let offsetX = printableX;
  if (config.alignment === 'center') {
    offsetX = printableX + Math.max(0, (printableW - totalGridW) / 2);
  } else if (config.alignment === 'right') {
    offsetX = printableX + Math.max(0, printableW - totalGridW);
  }

  const rects: Array<{ xMm: number; yMm: number; wMm: number; hMm: number }> = [];
  const totalSlots = cols * rows;

  for (let i = 0; i < totalSlots; i++) {
    const col =
      config.distribution === 'horizontal' ? i % cols : Math.floor(i / rows);
    const row =
      config.distribution === 'horizontal' ? Math.floor(i / cols) : i % rows;
    rects.push({
      xMm: offsetX + col * (cellW + spacing),
      yMm: printableY + row * (cellH + spacing),
      wMm: cellW,
      hMm: cellH,
    });
  }

  return rects;
}

export function applySmartTemplateToPage(
  page: PageDocument,
  config: SmartTemplateConfig,
  groupId = crypto.randomUUID()
): PageDocument {
  const rects = computeTemplateCellRects(page, config);
  const images = page.elements.filter(isImageElement);
  const others = page.elements.filter((el) => !isImageElement(el));

  const fittedImages: PageImageElement[] = images.map((img, index) => {
    const rect = rects[index % rects.length];
    const baseImg: PageImageElement = {
      ...img,
      templateGroupId: groupId,
    };
    if (config.fillCrop) {
      return {
        ...fitElementToBoxCoverCrop(baseImg, rect.xMm, rect.yMm, rect.wMm, rect.hMm),
        templateGroupId: groupId,
      };
    }
    return {
      ...fitElementToBoxContain(
        { ...baseImg, crop: undefined },
        rect.xMm,
        rect.yMm,
        rect.wMm,
        rect.hMm,
        config.autoRotateToMatchCell
      ),
      templateGroupId: groupId,
    };
  });

  return {
    ...page,
    spacingMm: config.spacingMm,
    templateConfig: { ...config },
    elements: [...others, ...fittedImages],
  };
}

/**
 * Automatically distributes imported images across existing empty slots and new pages
 * when a Smart Template is active on the project/page!
 */
export function distributeAssetsWithTemplate(
  pages: PageDocument[],
  activePageId: string,
  assets: ImageAsset[],
  config: SmartTemplateConfig
): { pages: PageDocument[]; createdPageIds: string[] } {
  if (assets.length === 0) return { pages, createdPageIds: [] };

  const capacity = Math.max(1, config.columns * config.rows);
  const groupId = crypto.randomUUID();
  const nextPages = pages.map((p) => ({ ...p, elements: [...p.elements] }));
  const createdPageIds: string[] = [];

  let activeIdx = nextPages.findIndex((p) => p.id === activePageId);
  if (activeIdx === -1) activeIdx = 0;

  let assetIdx = 0;
  let pageCursor = activeIdx;

  while (assetIdx < assets.length) {
    let targetPage = nextPages[pageCursor];
    if (!targetPage) {
      const templateBase = nextPages[activeIdx] ?? nextPages[0];
      targetPage = {
        ...templateBase,
        id: crypto.randomUUID(),
        title: `Página ${nextPages.length + 1}`,
        elements: [],
        thumbnailDataUrl: undefined,
        templateConfig: { ...config },
      };
      nextPages.push(targetPage);
      createdPageIds.push(targetPage.id);
    }

    const existingImages = targetPage.elements.filter(isImageElement);
    const rects = computeTemplateCellRects(targetPage, config);

    if (existingImages.length < capacity) {
      const availableSlots = capacity - existingImages.length;
      const batch = assets.slice(assetIdx, assetIdx + availableSlots);
      const startSlot = existingImages.length;

      const addedElements: PageImageElement[] = batch.map((asset, i) => {
        const rect = rects[startSlot + i];
        const raw: PageImageElement = {
          kind: 'image',
          id: crypto.randomUUID(),
          assetId: asset.id,
          name: asset.name,
          centerXMm: rect.xMm + rect.wMm / 2,
          centerYMm: rect.yMm + rect.hMm / 2,
          widthMm: rect.wMm,
          heightMm: rect.hMm,
          angle: 0,
          naturalWidthPx: asset.widthPx,
          naturalHeightPx: asset.heightPx,
          lockAspectRatio: true,
          opacity: 1,
          templateGroupId: groupId,
        };
        if (config.fillCrop) {
          return {
            ...fitElementToBoxCoverCrop(raw, rect.xMm, rect.yMm, rect.wMm, rect.hMm),
            templateGroupId: groupId,
          };
        }
        return {
          ...fitElementToBoxContain(
            raw,
            rect.xMm,
            rect.yMm,
            rect.wMm,
            rect.hMm,
            config.autoRotateToMatchCell
          ),
          templateGroupId: groupId,
        };
      });

      targetPage.templateConfig = { ...config };
      targetPage.spacingMm = config.spacingMm;
      targetPage.elements = [...targetPage.elements, ...addedElements];
      assetIdx += batch.length;
    }

    pageCursor++;
  }

  return { pages: nextPages, createdPageIds };
}

export function duplicateElementInGridCopies(
  element: PageElement,
  page: PageDocument,
  config: SmartTemplateConfig
): PageElement[] {
  const rects = computeTemplateCellRects(page, config);
  const groupId = crypto.randomUUID();

  return rects.map((rect) => {
    if (isImageElement(element)) {
      const cloned: PageImageElement = {
        ...element,
        id: crypto.randomUUID(),
        templateGroupId: groupId,
      };
      return config.fillCrop
        ? {
            ...fitElementToBoxCoverCrop(cloned, rect.xMm, rect.yMm, rect.wMm, rect.hMm),
            templateGroupId: groupId,
          }
        : {
            ...fitElementToBoxContain(
              cloned,
              rect.xMm,
              rect.yMm,
              rect.wMm,
              rect.hMm,
              config.autoRotateToMatchCell
            ),
            templateGroupId: groupId,
          };
    }

    return {
      ...element,
      id: crypto.randomUUID(),
      centerXMm: Number((rect.xMm + rect.wMm / 2).toFixed(2)),
      centerYMm: Number((rect.yMm + rect.hMm / 2).toFixed(2)),
      widthMm: Number(rect.wMm.toFixed(2)),
      heightMm: Number(rect.hMm.toFixed(2)),
      templateGroupId: groupId,
    };
  });
}
