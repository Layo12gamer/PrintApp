import type {
  DrawingTool,
  PageShapeElement,
  ShapeKind,
} from '../types/print';

export interface StudioDragPayload {
  kind:
    | 'asset-image'
    | 'custom-asset'
    | 'shape'
    | 'icon'
    | 'text-preset'
    | 'text-box'
    | 'tool'
    | 'doc-mode';
  assetId?: string;
  customAssetId?: string;
  shapeType?: ShapeKind;
  iconKind?: 'svg' | 'emoji' | 'symbol';
  iconKey?: string;
  label?: string;
  presetId?: string;
  tool?: DrawingTool;
}

export interface StudioDragVisual {
  label: string;
  subtitle?: string;
  thumbUrl?: string;
  shapeType?: ShapeKind;
  iconKind?: 'svg' | 'emoji' | 'symbol';
  iconKey?: string;
  presetId?: string;
  widthMm?: number;
  heightMm?: number;
  previewSvgPath?: string;
  previewViewBox?: string;
  fillColor?: string;
  strokeColor?: string;
}

export interface StudioSheetHit {
  pageId: string;
  xMm: number;
  yMm: number;
  zoomScale: number;
  matchedCuadro: PageShapeElement | null;
  sheetLeftPx: number;
  sheetTopPx: number;
}

export interface ActiveStudioDrag {
  id: string;
  payload: StudioDragPayload;
  visual: StudioDragVisual;
  startX: number;
  startY: number;
  clientX: number;
  clientY: number;
  sheetHit: StudioSheetHit | null;
}
