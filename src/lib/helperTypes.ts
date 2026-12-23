import type { PageElement } from '../types/print';

export type HelperChatMode = 'general' | 'edit' | 'fonts' | 'audio' | 'vision';

export interface HelperChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  planSummary?: string;
  chatMode?: HelperChatMode;
}

export interface HelperSelectionContext {
  mode: 'text-selection' | 'textbox' | 'document' | 'shape' | 'none';
  elementId?: string;
  elementName?: string;
  selectedText?: string;
  selectedHtml?: string;
  fullTargetHtml?: string;
}

export interface HelperStylePatch {
  backgroundColor?: string;
  borderColor?: string;
  borderWidthMm?: number;
  cornerRadiusMm?: number;
}

export interface HelperHeaderFooterPatch {
  enabled?: boolean;
  headerPresetId?: string;
  headerText?: string;
  footerText?: string;
  headerColor?: string;
  footerColor?: string;
  headerFontFamily?: string;
  showPageNumbers?: boolean;
  pageNumberFormat?: string;
  pageNumberPosition?: string;
  allowDualPageNumber?: boolean;
  secondaryPageNumberPosition?: string;
  differentFirstPage?: boolean;
  differentOddEven?: boolean;
}

export interface HelperPagePatch {
  backgroundFillCss?: string;
  backgroundColor?: string;
  skipPageNumbering?: boolean;
  customPageNumberOverride?: string;
  uniqueHeader?: boolean;
  customHeader?: string;
  uniqueFooter?: boolean;
  customFooter?: string;
  marginsMm?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
}

export interface HelperPendingEdit {
  id: string;
  pageId: string;
  targetKind: 'selection' | 'textbox' | 'document' | 'layers';
  selectionContainer?: 'document' | string;
  targetElementId?: string;
  originalDocumentHtml?: string;
  originalSelectedHtml?: string;
  originalTextBoxHtml?: string;
  originalElementSnapshot?: PageElement;
  originalElementsSnapshot?: PageElement[];
  targetHtml?: string;
  targetStylePatch?: HelperStylePatch;
  totalChars: number;
  revealedChars: number;
  addedLayers?: PageElement[];
  revealedLayersCount?: number;
  isAnimating: boolean;
  previousPlan: string;
  userPrompt: string;
  highlightBoundsMm: {
    leftMm: number;
    topMm: number;
    widthMm: number;
    heightMm: number;
  };
}

export interface HelperFontSummaryItem {
  fontFamily: string;
  sizesPt: number[];
  colors: string[];
  occurrences: number;
  sources: string[];
}

export interface HelperFontRecommendation {
  title: string;
  description: string;
  suggestedFontFamily?: string;
  suggestedSizePt?: number;
  suggestedColor?: string;
}

export interface HelperFontAuditResponse {
  summary: string;
  consistencyNote: string;
  recommendations: HelperFontRecommendation[];
}

export interface HelperVisionLayerDto {
  kind: 'shape' | 'text';
  name: string;
  shapeType?: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  fillColor?: string;
  strokeColor?: string;
  strokeWidthMm?: number;
  cornerRadiusMm?: number;
  opacity?: number;
  text?: string;
  fontFamily?: string;
  fontSizePt?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right' | 'justify';
  backgroundColor?: string;
}
