import React, { useEffect, useState } from 'react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { extractWrapObstaclesForPage, getElementWrapMode } from '../lib/richTextRenderer';
import {
  normalizeCornerRadiiMm,
  VECTOR_ICONS,
} from '../lib/vectorLibrary';
import {
  getHeaderFooterBandRectMm,
  resolvePageHeaderFooter,
} from '../lib/headerFooterUtils';
import { evaluateElementAtTime } from '../lib/motionEngine';
import {
  resolveDataFlowForSlide,
  type DataFlowEvaluationResult,
} from '../lib/dataFlowEngine';
import { evaluateDataMotion } from '../lib/motionEcosystemEngine';
import { SmartCalloutLayer } from './EcosystemRenderers';
import {
  buildPageBackgroundCss,
  CANONICAL_PT_TO_PX,
  CANONICAL_PX_PER_MM,
  CroppedImageVisual,
  DrawingCanvasVisual,
  ShapeCanvasVisual,
  SlideElementVisual,
} from './SlideElementVisual';
import {
  isAudioElement,
  isChartElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isVideoElement,
  type PageDocument,
  type PrintProject,
} from '../types/print';

export {
  buildPageBackgroundCss,
  CroppedImageVisual,
  DrawingCanvasVisual,
  ShapeCanvasVisual,
};

interface PageSheetRendererProps {
  project?: PrintProject;
  pageIndex?: number;
  page: PageDocument;
  widthPx: number;
  heightPx: number;
  showMarginGuides?: boolean;
  grayscale?: boolean;
  assetUrlsOverride?: Record<string, string>;
  className?: string;
  onClick?: () => void;
  /** Optional deterministic timeline evaluation time (ms) for scrubbing / playback. */
  playbackTimeMs?: number | null;
  /** Enable real video/audio controls during Presentation Mode. */
  isPresenting?: boolean;
  /** Render static final animation state (used by print/PDF export). */
  isFinalStatic?: boolean;
  /** Optional pre-resolved DataFlow variables for this slide. */
  resolvedDataFlow?: DataFlowEvaluationResult;
  /** Optional previous slide for MorphData chart interpolation. */
  morphFromSlide?: PageDocument | null;
  /** Optional MorphData progress (0..1). */
  morphProgress?: number;
  /** Optional FocusPoint progressive reveal step (1..3). */
  focusRevealStage?: number;
}


const PageSheetRendererBase: React.FC<PageSheetRendererProps> = ({
  project,
  pageIndex = 0,
  page,
  widthPx,
  heightPx,
  showMarginGuides = false,
  grayscale = false,
  assetUrlsOverride,
  className = '',
  onClick,
  playbackTimeMs = null,
  isPresenting = false,
  isFinalStatic = false,
  resolvedDataFlow,
  morphFromSlide = null,
  morphProgress = 1,
  focusRevealStage,
}) => {
  const effectiveDataFlow = React.useMemo(
    () => resolvedDataFlow ?? resolveDataFlowForSlide(project?.presentationSettings?.dataFlow, page.id),
    [resolvedDataFlow, project?.presentationSettings?.dataFlow, page.id]
  );
  const [localUrls, setLocalUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (assetUrlsOverride) return;
    let mounted = true;
    const load = async () => {
      const neededIds = new Set<string>();
      for (const el of page.elements) {
        if (isImageElement(el) && el.assetId) neededIds.add(el.assetId);
        else if (isShapeElement(el) && el.imageFill?.assetId) {
          neededIds.add(el.imageFill.assetId);
        }
      }
      const next: Record<string, string> = {};
      await Promise.all(
        Array.from(neededIds).map(async (assetId) => {
          const url = await getAssetObjectUrl(assetId);
          if (url) next[assetId] = url;
        })
      );
      if (mounted) setLocalUrls(next);
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [page.elements, assetUrlsOverride]);

  const assetUrls = assetUrlsOverride ?? localUrls;
  const BASE_PX_PER_MM = CANONICAL_PX_PER_MM;
  const baseWidthPx = Math.max(1, page.widthMm * BASE_PX_PER_MM);
  const baseHeightPx = Math.max(1, page.heightMm * BASE_PX_PER_MM);
  const scaleX = widthPx / baseWidthPx;
  const scaleY = heightPx / baseHeightPx;
  const pxPerMm = BASE_PX_PER_MM;
  const ptToPx = CANONICAL_PT_TO_PX;

  return (
    <div
      onClick={onClick}
      className={`relative text-slate-900 overflow-hidden select-none ${className}`}
      style={{
        width: `${widthPx}px`,
        height: `${heightPx}px`,
        minWidth: `${widthPx}px`,
        minHeight: `${heightPx}px`,
        background: buildPageBackgroundCss(page.backgroundFill),
        filter: grayscale ? 'grayscale(100%)' : undefined,
      }}
    >
      <div
        className="relative"
        style={{
          width: `${baseWidthPx}px`,
          height: `${baseHeightPx}px`,
          transform: `scale(${scaleX}, ${scaleY})`,
          transformOrigin: 'top left',
        }}
      >
        {showMarginGuides && (
          <div
            className="absolute pointer-events-none border border-dashed border-violet-300/90"
            style={{
              top: `${page.marginsMm.top * pxPerMm}px`,
              left: `${page.marginsMm.left * pxPerMm}px`,
              right: `${page.marginsMm.right * pxPerMm}px`,
              bottom: `${page.marginsMm.bottom * pxPerMm}px`,
            }}
          />
        )}

        {/* Elements behind document text (wrapMode === 'behind') */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          {page.elements
            .filter((el) => el.visible !== false && getElementWrapMode(el) === 'behind')
            .map((el) => {
              const leftPx = (el.centerXMm - el.widthMm / 2) * pxPerMm;
              const topPx = (el.centerYMm - el.heightMm / 2) * pxPerMm;
              const wPx = el.widthMm * pxPerMm;
              const hPx = el.heightMm * pxPerMm;
              if (isImageElement(el)) {
                const src = assetUrls[el.assetId];
                const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
                return (
                  <div
                    key={el.id}
                    className="absolute overflow-hidden"
                    style={{
                      left: `${leftPx}px`,
                      top: `${topPx}px`,
                      width: `${wPx}px`,
                      height: `${hPx}px`,
                      transform: `rotate(${el.angle ?? 0}deg)`,
                      opacity: el.opacity ?? 1,
                      borderRadius: `${radii.tl * pxPerMm}px ${radii.tr * pxPerMm}px ${radii.br * pxPerMm}px ${radii.bl * pxPerMm}px`,
                    }}
                  >
                    {src ? <CroppedImageVisual element={el} src={src} /> : null}
                  </div>
                );
              }
              if (isShapeElement(el)) {
                return (
                  <div
                    key={el.id}
                    className="absolute"
                    style={{
                      left: `${leftPx}px`,
                      top: `${topPx}px`,
                      width: `${wPx}px`,
                      height: `${hPx}px`,
                      transform: `rotate(${el.angle ?? 0}deg)`,
                      opacity: el.opacity ?? 1,
                    }}
                  >
                    <ShapeCanvasVisual
                      element={el}
                      pxPerMm={pxPerMm}
                      assetUrl={el.imageFill?.assetId ? assetUrls[el.imageFill.assetId] : undefined}
                    />
                  </div>
                );
              }
              if (isIconElement(el)) {
                const def =
                  el.iconKind === 'svg'
                    ? VECTOR_ICONS.find((i) => i.key === el.iconKey)
                    : null;
                return (
                  <div
                    key={el.id}
                    className="absolute flex items-center justify-center"
                    style={{
                      left: `${leftPx}px`,
                      top: `${topPx}px`,
                      width: `${wPx}px`,
                      height: `${hPx}px`,
                      transform: `rotate(${el.angle ?? 0}deg)`,
                      opacity: el.opacity ?? 1,
                      color: el.fill?.color || el.color,
                    }}
                  >
                    {el.iconKind === 'svg' && def ? (
                      <svg
                        viewBox={def.viewBox ?? '0 0 24 24'}
                        className="w-full h-full"
                        fill="none"
                        stroke={el.fill?.color || el.color || '#6D28D9'}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {def.paths.map((d, i) => (
                          <path key={i} d={d} />
                        ))}
                      </svg>
                    ) : (
                      <span style={{ fontSize: `${Math.max(8, Math.min(wPx, hPx) * 0.78)}px` }}>
                        {el.iconKey}
                      </span>
                    )}
                  </div>
                );
              }
              return null;
            })}
        </div>

        {/* Header & Footer (synchronized 1:1 with Editor and PDF Engine) */}
        {(() => {
          const resolvedHf = resolvePageHeaderFooter(
            project,
            page,
            pageIndex,
            project?.pages
          );
          const renderBand = (
            bandKey: 'header' | 'footer',
            bandState: typeof resolvedHf.header
          ) => {
            if (!bandState.visible) return null;
            const rect = getHeaderFooterBandRectMm(page, bandKey);
            const { style } = bandState;
            const hasFill = Boolean(style.fillColor && style.fillColor !== 'transparent');
            return (
              <div
                key={bandKey}
                className="absolute z-[4] flex items-center justify-between gap-2 pointer-events-none select-none px-1.5"
                style={{
                  left: `${rect.xMm * pxPerMm}px`,
                  top: `${rect.yMm * pxPerMm}px`,
                  width: `${rect.widthMm * pxPerMm}px`,
                  height: `${rect.heightMm * pxPerMm}px`,
                  color: style.color || '#000000',
                  fontFamily: style.fontFamily || 'Arial, Helvetica, sans-serif',
                  fontWeight: style.bold ? 700 : 500,
                  fontStyle: style.italic ? 'italic' : 'normal',
                  fontSize: `${(style.fontSizePt ?? 9) * ptToPx}px`,
                  backgroundColor: hasFill ? style.fillColor : 'transparent',
                  border:
                    style.borderEnabled && !style.bottomBorderOnly
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderBottom:
                    style.borderEnabled && style.bottomBorderOnly && bandKey === 'header'
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderTop:
                    style.borderEnabled && style.bottomBorderOnly && bandKey === 'footer'
                      ? `${Math.max(1, 0.35 * pxPerMm)}px solid ${style.borderColor || '#000000'}`
                      : undefined,
                  borderRadius: style.cornerRadiusMm
                    ? `${style.cornerRadiusMm * pxPerMm}px`
                    : undefined,
                  boxShadow: style.shadowEnabled
                    ? `0 ${0.7 * pxPerMm}px ${1.8 * pxPerMm}px rgba(15,23,42,0.16)`
                    : undefined,
                }}
              >
                <span className="truncate flex-1 text-left">{bandState.leftText}</span>
                {bandState.centerText && (
                  <span className="truncate flex-1 text-center">{bandState.centerText}</span>
                )}
                <span className="truncate flex-1 text-right">{bandState.rightText}</span>
              </div>
            );
          };
          return (
            <>
              {renderBand('header', resolvedHf.header)}
              {renderBand('footer', resolvedHf.footer)}
            </>
          );
        })()}

        {/* Document Rich Text Body with CSS wrap spacer floats */}
        {page.documentContent?.enabled && page.documentContent.html.trim() && (
          <div
            className="layco-richtext-content absolute z-[5] overflow-hidden pointer-events-none"
            style={{
              top: `${page.marginsMm.top * pxPerMm}px`,
              left: `${page.marginsMm.left * pxPerMm}px`,
              right: `${page.marginsMm.right * pxPerMm}px`,
              bottom: `${page.marginsMm.bottom * pxPerMm}px`,
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontSize: `${11 * ptToPx}px`,
              lineHeight: 1.35,
            }}
          >
            {extractWrapObstaclesForPage(page).map((obs, idx) => {
              const printableW = Math.max(10, page.widthMm - page.marginsMm.left - page.marginsMm.right);
              const isLeft = obs.xMm + obs.widthMm / 2 < printableW / 2;
              const floatDir = obs.wrapMode === 'top-bottom' ? 'none' : isLeft ? 'left' : 'right';
              return (
                <div
                  key={`wrap-${idx}`}
                  style={{
                    float: floatDir,
                    clear: obs.wrapMode === 'top-bottom' ? 'both' : undefined,
                    width: obs.wrapMode === 'top-bottom' ? '100%' : `${Math.max(4, obs.widthMm * pxPerMm)}px`,
                    height: `${Math.max(2, obs.heightMm * pxPerMm)}px`,
                    marginTop: `${Math.max(0, obs.yMm * pxPerMm)}px`,
                    marginLeft: floatDir === 'right' ? `${3 * pxPerMm}px` : undefined,
                    marginRight: floatDir === 'left' ? `${3 * pxPerMm}px` : undefined,
                  }}
                />
              );
            })}
            <div dangerouslySetInnerHTML={{ __html: page.documentContent.html }} />
          </div>
        )}

        {/* Foreground Elements */}
        <div className="absolute inset-0 z-10 pointer-events-none">
          {page.elements.map((el) => {
            if (el.visible === false) return null;
            if (getElementWrapMode(el) === 'behind') return null;

            const animState = evaluateElementAtTime(el, playbackTimeMs, { isFinalStatic });
            if (playbackTimeMs != null && !isFinalStatic && !animState.visible) return null;
            const dm = evaluateDataMotion(el.dataMotion, effectiveDataFlow);

            const leftPx = (el.centerXMm - el.widthMm / 2 + animState.txMm + dm.txMm) * pxPerMm;
            const topPx = (el.centerYMm - el.heightMm / 2 + animState.tyMm + dm.tyMm) * pxPerMm;
            const wPx = el.widthMm * pxPerMm;
            const hPx = el.heightMm * pxPerMm;
            const totalAngle = (el.angle ?? 0) + animState.rotationDeg + dm.rotationDeg;
            const transformStr = `rotate(${totalAngle}deg) scale(${animState.scaleX * dm.scale}, ${animState.scaleY * dm.scale})`;
            const totalBlur = animState.blurPx + (dm.blurPx ?? 0);
            const extraFilter = [
              totalBlur > 0.1 ? `blur(${totalBlur.toFixed(1)}px)` : '',
              animState.glowPx > 0.5 && el.visualEffects?.glowColor
                ? `drop-shadow(0 0 ${animState.glowPx.toFixed(1)}px ${el.visualEffects.glowColor})`
                : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined;
            const commonAnimStyle: React.CSSProperties = {
              clipPath: animState.clipPath,
              filter: extraFilter,
              mixBlendMode: el.visualEffects?.blendMode && el.visualEffects.blendMode !== 'normal'
                ? el.visualEffects.blendMode
                : undefined,
            };
            const effectiveOpacity = dm.opacity !== undefined ? dm.opacity : animState.opacity;

            if (isAudioElement(el) && isPresenting) return null;

            const morphFromEl =
              isChartElement(el) && morphFromSlide
                ? (morphFromSlide.elements.find(
                    (cand) =>
                      isChartElement(cand) &&
                      ((el.motionKey && cand.motionKey === el.motionKey) ||
                        (el.morphData?.stableKey && cand.morphData?.stableKey === el.morphData.stableKey) ||
                        cand.name === el.name)
                  ) as typeof el | undefined)
                : undefined;

            return (
              <div
                key={el.id}
                className="absolute"
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${wPx}px`,
                  height: `${hPx}px`,
                  transform: transformStr,
                  opacity: effectiveOpacity,
                  pointerEvents: isVideoElement(el) && isPresenting ? 'auto' : 'none',
                  ...commonAnimStyle,
                }}
              >
                <SlideElementVisual
                  element={el}
                  project={project}
                  pageId={page.id}
                  pxPerMm={pxPerMm}
                  ptToPx={ptToPx}
                  assetUrls={assetUrls}
                  resolvedDataFlow={effectiveDataFlow}
                  playbackTimeMs={playbackTimeMs}
                  animProgress={animState.progress}
                  progressOverride={dm.progressOverride}
                  isPresenting={isPresenting}
                  morphFromElement={morphFromEl}
                  morphProgress={morphProgress}
                  focusRevealStage={focusRevealStage}
                />
              </div>
            );
          })}
          {!isFinalStatic && (
            <SmartCalloutLayer
              slide={page}
              pxPerMm={pxPerMm}
              resolvedDataFlow={effectiveDataFlow}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export const PageSheetRenderer = React.memo(PageSheetRendererBase);
