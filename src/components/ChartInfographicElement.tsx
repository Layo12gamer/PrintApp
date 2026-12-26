import React from 'react';
import type {
  PageAudioElement,
  PageChartElement,
  PageInfographicElement,
  PageVideoElement,
} from '../types/print';
import { Play, Volume2 } from 'lucide-react';
import { interpolateChartForMorphData } from '../lib/motionEcosystemEngine';

const PALETTE = ['#1D4ED8', '#0F766E', '#D97706', '#BE123C', '#7C3AED', '#0284C7'];

export const ChartElementView: React.FC<{
  element: PageChartElement;
  progress?: number; // 0..1 progressive entry factor
  morphFromElement?: PageChartElement;
  morphProgress?: number; // 0..1 MorphData transition factor
  revealStage?: number; // 1..3 for FocusPoint progressive reveal during presentation
  onSegmentContextMenu?: (categoryIndex: number, label: string, e: React.MouseEvent) => void;
}> = ({
  element: rawElement,
  progress = 1,
  morphFromElement,
  morphProgress = 1,
  revealStage,
  onSegmentContextMenu,
}) => {
  const element = React.useMemo(() => {
    if (!morphFromElement || morphProgress >= 0.999) return rawElement;
    return interpolateChartForMorphData(
      morphFromElement,
      rawElement,
      morphProgress,
      rawElement.morphData?.mode ?? 'smooth'
    );
  }, [rawElement, morphFromElement, morphProgress]);

  const p = Math.max(0.02, Math.min(1, element.animateProgress === false ? 1 : progress));
  const series = element.series.length > 0 ? element.series : [{ id: 's0', name: 'Serie', color: element.accentColor || '#1D4ED8', values: [10, 20, 30] }];
  const labels = element.labels.length > 0 ? element.labels : series[0].values.map((_, i) => `C${i + 1}`);
  const allVals = series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allVals);
  const textCol = element.textColor || '#0F172A';
  const mutedCol = '#64748B';
  const bg = element.backgroundColor || '#FFFFFF';
  const borderCol = element.borderColor || 'transparent';
  const radius = element.cornerRadiusMm ? `${element.cornerRadiusMm * 3.78}px` : '8px';

  const fp = element.focusPoint?.enabled ? element.focusPoint : null;
  const activeFocusItems = React.useMemo(() => {
    if (!fp) return [];
    const capped = fp.items.slice(0, 3);
    if (fp.progressiveReveal && revealStage !== undefined) {
      return capped.filter((it, idx) => (it.revealOrder ?? idx + 1) <= revealStage);
    }
    return capped;
  }, [fp, revealStage]);

  const getFocus = (catIdx: number) =>
    activeFocusItems.find((it) => it.categoryIndex === catIdx) ?? null;

  const restOpacity = fp && activeFocusItems.length > 0 ? fp.restOpacity : 1;

  const handleSegContext = (catIdx: number, lbl: string, e: React.MouseEvent) => {
    if (!onSegmentContextMenu) return;
    e.preventDefault();
    e.stopPropagation();
    onSegmentContextMenu(catIdx, lbl, e);
  };

  const vbW = 420;
  const vbH = 220;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = vbW - padL - padR;
  const innerH = vbH - padT - padB;
  const glowFilterId = React.useId().replace(/:/g, '');

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden select-none"
      style={{
        backgroundColor: bg,
        border: borderCol !== 'transparent' ? `1px solid ${borderCol}` : undefined,
        borderRadius: radius,
        padding: '10px 12px 8px 12px',
        color: textCol,
      }}
    >
      {(element.title || element.subtitle) && (
        <div className="mb-1 shrink-0 flex items-start justify-between gap-2">
          <div className="min-w-0">
            {element.title && (
              <div className="text-[11px] font-bold leading-tight truncate" style={{ color: textCol }}>
                {element.title}
              </div>
            )}
            {element.subtitle && (
              <div className="text-[9px] truncate" style={{ color: mutedCol }}>
                {element.subtitle}
              </div>
            )}
          </div>
          {element.dataFlowBinding?.enabled && (
            <span className="shrink-0 text-[8px] font-mono font-semibold text-blue-600/80 dark:text-blue-400/80 uppercase tracking-wider">
              DataFlow
            </span>
          )}
        </div>
      )}

      <div className="flex-1 min-h-0 flex items-center justify-center relative">
        <svg viewBox={`0 0 ${vbW} ${vbH}`} className="w-full h-full overflow-visible" preserveAspectRatio="xMidYMid meet">
          <defs>
            <filter id={`fp-glow-${glowFilterId}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {element.chartKind === 'column' && (
            <>
              {element.showGrid !== false &&
                [0, 0.25, 0.5, 0.75, 1].map((g) => (
                  <line
                    key={g}
                    x1={padL}
                    x2={vbW - padR}
                    y1={padT + innerH * (1 - g)}
                    y2={padT + innerH * (1 - g)}
                    stroke={textCol}
                    strokeOpacity="0.1"
                    strokeDasharray="3 3"
                  />
                ))}
              {labels.map((lbl, i) => {
                const groupW = innerW / Math.max(1, labels.length);
                const barW = Math.min(44, (groupW * 0.68) / series.length);
                const gx = padL + i * groupW + (groupW - barW * series.length) / 2;
                const foc = getFocus(i);
                const isFocused = Boolean(foc);
                const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                const lift = foc ? -foc.separationPx * 0.45 : 0;
                const sc = foc ? foc.scale : 1;
                const cx = padL + i * groupW + groupW / 2;
                return (
                  <g
                    key={lbl + i}
                    opacity={op}
                    style={{
                      transform: isFocused ? `translate(0px, ${lift}px) scale(${sc})` : undefined,
                      transformOrigin: `${cx}px ${padT + innerH}px`,
                      transition: `all ${fp?.durationMs ?? 380}ms ease`,
                      cursor: onSegmentContextMenu ? 'context-menu' : undefined,
                    }}
                    filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                    onContextMenu={(e) => handleSegContext(i, lbl, e)}
                  >
                    {series.map((s, si) => {
                      const val = s.values[i] ?? 0;
                      const h = (val / maxVal) * innerH * p;
                      const bx = gx + si * barW;
                      const by = padT + innerH - h;
                      const fillCol = foc?.accentColor || s.color || PALETTE[si % PALETTE.length];
                      return (
                        <g key={s.id}>
                          <rect
                            x={bx + 1}
                            y={by}
                            width={Math.max(4, barW - 2)}
                            height={Math.max(1, h)}
                            rx="4"
                            fill={fillCol}
                            stroke={foc?.outlineColor || (isFocused ? textCol : undefined)}
                            strokeWidth={isFocused ? 1.5 : 0}
                          />
                          {(element.showValues || isFocused) && p > 0.7 && (
                            <text
                              x={bx + barW / 2}
                              y={Math.max(11, by - 4)}
                              textAnchor="middle"
                              fontSize={isFocused ? '11' : '10'}
                              fontWeight={isFocused ? '800' : '700'}
                              fill={foc?.accentColor || textCol}
                            >
                              {val}
                              {foc?.showPercent ? ` (${Math.round((val / Math.max(1, series[0].values.reduce((a, b) => a + b, 0))) * 100)}%)` : ''}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    <text
                      x={cx}
                      y={vbH - 12}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isFocused ? '700' : '400'}
                      fill={isFocused ? textCol : mutedCol}
                    >
                      {lbl}
                    </text>
                  </g>
                );
              })}
            </>
          )}

          {element.chartKind === 'bar' && (
            <>
              {labels.map((lbl, i) => {
                const rowH = innerH / Math.max(1, labels.length);
                const val = series[0].values[i] ?? 0;
                const w = (val / maxVal) * (innerW - 28) * p;
                const y = padT + i * rowH + rowH * 0.22;
                const foc = getFocus(i);
                const isFocused = Boolean(foc);
                const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                const tx = foc ? foc.separationPx * 0.5 : 0;
                return (
                  <g
                    key={lbl + i}
                    opacity={op}
                    style={{
                      transform: isFocused ? `translate(${tx}px, 0px)` : undefined,
                      transition: `all ${fp?.durationMs ?? 380}ms ease`,
                      cursor: onSegmentContextMenu ? 'context-menu' : undefined,
                    }}
                    filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                    onContextMenu={(e) => handleSegContext(i, lbl, e)}
                  >
                    <text
                      x={padL + 22}
                      y={y + rowH * 0.36}
                      textAnchor="end"
                      fontSize="10.5"
                      fontWeight={isFocused ? '700' : '400'}
                      fill={isFocused ? textCol : mutedCol}
                    >
                      {lbl}
                    </text>
                    <rect
                      x={padL + 30}
                      y={y}
                      width={Math.max(2, w)}
                      height={Math.max(8, rowH * 0.52)}
                      rx="4"
                      fill={foc?.accentColor || series[0].color || element.accentColor || PALETTE[i % PALETTE.length]}
                      stroke={foc?.outlineColor || (isFocused ? textCol : undefined)}
                      strokeWidth={isFocused ? 1.5 : 0}
                    />
                    {(element.showValues || isFocused) && (
                      <text x={padL + 36 + w} y={y + rowH * 0.36} fontSize={isFocused ? '11' : '10'} fontWeight="700" fill={textCol}>
                        {val}
                      </text>
                    )}
                  </g>
                );
              })}
            </>
          )}

          {(element.chartKind === 'line' || element.chartKind === 'area') && (
            <>
              {element.showGrid !== false &&
                [0, 0.25, 0.5, 0.75, 1].map((g) => (
                  <line
                    key={g}
                    x1={padL}
                    x2={vbW - padR}
                    y1={padT + innerH * (1 - g)}
                    y2={padT + innerH * (1 - g)}
                    stroke={textCol}
                    strokeOpacity="0.1"
                  />
                ))}
              {series.map((s, si) => {
                const pts = labels.map((_, i) => {
                  const x = padL + (i / Math.max(1, labels.length - 1)) * innerW;
                  const y = padT + innerH - ((s.values[i] ?? 0) / maxVal) * innerH * p;
                  return { x, y, v: s.values[i] ?? 0 };
                });
                const lineD = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
                const areaD = `${lineD} L ${pts[pts.length - 1].x} ${padT + innerH} L ${pts[0].x} ${padT + innerH} Z`;
                const col = s.color || PALETTE[si % PALETTE.length];
                return (
                  <g key={s.id}>
                    {element.chartKind === 'area' && <path d={areaD} fill={col} fillOpacity="0.18" />}
                    <path d={lineD} fill="none" stroke={col} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    {pts.map((pt, i) => {
                      const foc = getFocus(i);
                      const isFocused = Boolean(foc);
                      const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                      return (
                        <g
                          key={i}
                          opacity={op}
                          filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                          onContextMenu={(e) => handleSegContext(i, labels[i], e)}
                          style={{ cursor: onSegmentContextMenu ? 'context-menu' : undefined }}
                        >
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={isFocused ? 8 * foc!.scale : 4.5}
                            fill={isFocused ? foc?.accentColor || col : bg}
                            stroke={foc?.outlineColor || col}
                            strokeWidth={isFocused ? 2.5 : 2.5}
                          />
                          {(element.showValues || isFocused) && p > 0.7 && (
                            <text
                              x={pt.x}
                              y={pt.y - (isFocused ? 13 : 9)}
                              textAnchor="middle"
                              fontSize={isFocused ? '11' : '9.5'}
                              fontWeight="700"
                              fill={foc?.accentColor || textCol}
                            >
                              {pt.v}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              {labels.map((lbl, i) => (
                <text
                  key={lbl + i}
                  x={padL + (i / Math.max(1, labels.length - 1)) * innerW}
                  y={vbH - 12}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={getFocus(i) ? textCol : mutedCol}
                  fontWeight={getFocus(i) ? '700' : '400'}
                >
                  {lbl}
                </text>
              ))}
            </>
          )}

          {(element.chartKind === 'pie' || element.chartKind === 'donut') && (() => {
            const vals = series[0].values;
            const total = Math.max(1, vals.reduce((a, b) => a + b, 0));
            const cx = vbW * 0.36;
            const cy = vbH * 0.5;
            const r = Math.min(vbW * 0.27, vbH * 0.41);
            let angle = -Math.PI / 2;
            return (
              <>
                {vals.map((v, i) => {
                  const sweep = (v / total) * Math.PI * 2 * p;
                  const mid = angle + sweep / 2;
                  const foc = getFocus(i);
                  const isFocused = Boolean(foc);
                  const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                  const offset = foc ? foc.separationPx * 0.65 : 0;
                  const ox = Math.cos(mid) * offset;
                  const oy = Math.sin(mid) * offset;
                  const rad = isFocused ? r * Math.min(1.16, foc!.scale) : r;
                  const x1 = cx + ox + Math.cos(angle) * rad;
                  const y1 = cy + oy + Math.sin(angle) * rad;
                  const x2 = cx + ox + Math.cos(angle + sweep) * rad;
                  const y2 = cy + oy + Math.sin(angle + sweep) * rad;
                  const large = sweep > Math.PI ? 1 : 0;
                  const d = `M ${cx + ox} ${cy + oy} L ${x1} ${y1} A ${rad} ${rad} 0 ${large} 1 ${x2} ${y2} Z`;
                  angle += sweep;
                  return (
                    <path
                      key={i}
                      d={d}
                      fill={foc?.accentColor || PALETTE[i % PALETTE.length]}
                      stroke={foc?.outlineColor || bg}
                      strokeWidth={isFocused ? 2.5 : 2}
                      opacity={op}
                      filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                      onContextMenu={(e) => handleSegContext(i, labels[i] || `S${i + 1}`, e)}
                      style={{
                        transition: `all ${fp?.durationMs ?? 380}ms ease`,
                        cursor: onSegmentContextMenu ? 'context-menu' : undefined,
                      }}
                    />
                  );
                })}
                {element.chartKind === 'donut' && (
                  <>
                    <circle cx={cx} cy={cy} r={r * 0.56} fill={bg} />
                    <text x={cx} y={cy + 5} textAnchor="middle" fontSize="15" fontWeight="800" fill={textCol}>
                      {Math.round(total)}
                    </text>
                  </>
                )}
                {labels.map((lbl, i) => {
                  const foc = getFocus(i);
                  const isFocused = Boolean(foc);
                  const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                  return (
                    <g
                      key={lbl + i}
                      transform={`translate(${vbW * 0.66}, ${28 + i * 24})`}
                      opacity={op}
                      onContextMenu={(e) => handleSegContext(i, lbl, e)}
                      style={{ cursor: onSegmentContextMenu ? 'context-menu' : undefined }}
                    >
                      <rect width="10" height="10" rx="2.5" fill={foc?.accentColor || PALETTE[i % PALETTE.length]} />
                      <text x="16" y="9" fontSize="10.5" fontWeight={isFocused ? '700' : '400'} fill={textCol}>
                        {lbl} ({Math.round(((vals[i] ?? 0) / total) * 100)}%)
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}

          {element.chartKind === 'scatter' && (
            <>
              <line x1={padL} x2={vbW - padR} y1={padT + innerH} y2={padT + innerH} stroke={mutedCol} strokeOpacity="0.4" />
              <line x1={padL} x2={padL} y1={padT} y2={padT + innerH} stroke={mutedCol} strokeOpacity="0.4" />
              {series[0].values.map((v, i) => {
                const x = padL + ((i + 0.5) / Math.max(1, series[0].values.length)) * innerW;
                const y = padT + innerH - (v / maxVal) * innerH * p;
                const foc = getFocus(i);
                const isFocused = Boolean(foc);
                const op = activeFocusItems.length > 0 ? (isFocused ? 1 : restOpacity) : 1;
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={isFocused ? 10 : 7}
                    fill={foc?.accentColor || series[0].color || element.accentColor || '#1D4ED8'}
                    fillOpacity={op * 0.9}
                    stroke={foc?.outlineColor || (isFocused ? textCol : undefined)}
                    strokeWidth={isFocused ? 2 : 0}
                    filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                    onContextMenu={(e) => handleSegContext(i, labels[i] || `P${i + 1}`, e)}
                  />
                );
              })}
            </>
          )}

          {element.chartKind === 'radar' && (() => {
            const vals = series[0].values;
            const n = Math.max(3, labels.length);
            const cx = vbW / 2;
            const cy = vbH / 2 + 4;
            const R = Math.min(vbW, vbH) * 0.36;
            const pt = (idx: number, ratio: number) => {
              const a = -Math.PI / 2 + (idx / n) * Math.PI * 2;
              return { x: cx + Math.cos(a) * R * ratio, y: cy + Math.sin(a) * R * ratio };
            };
            const poly = vals.map((v, i) => {
              const c = pt(i, Math.min(1, (v / maxVal) * p));
              return `${c.x},${c.y}`;
            }).join(' ');
            const col = series[0].color || element.accentColor || '#1D4ED8';
            return (
              <>
                {[0.33, 0.66, 1].map((g) => (
                  <polygon
                    key={g}
                    points={Array.from({ length: n }).map((_, i) => `${pt(i, g).x},${pt(i, g).y}`).join(' ')}
                    fill="none"
                    stroke={textCol}
                    strokeOpacity="0.16"
                  />
                ))}
                <polygon points={poly} fill={col} fillOpacity="0.24" stroke={col} strokeWidth="2.5" />
                {vals.map((v, i) => {
                  const p0 = pt(i, Math.min(1, (v / maxVal) * p));
                  const foc = getFocus(i);
                  return (
                    <circle
                      key={i}
                      cx={p0.x}
                      cy={p0.y}
                      r={foc ? 7 : 3.5}
                      fill={foc?.accentColor || col}
                      filter={foc?.glow ? `url(#fp-glow-${glowFilterId})` : undefined}
                      onContextMenu={(e) => handleSegContext(i, labels[i], e)}
                    />
                  );
                })}
                {labels.map((lbl, i) => {
                  const lpt = pt(i, 1.22);
                  return (
                    <text
                      key={lbl + i}
                      x={lpt.x}
                      y={lpt.y + 3}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={getFocus(i) ? '800' : '600'}
                      fill={getFocus(i) ? textCol : mutedCol}
                    >
                      {lbl}
                    </text>
                  );
                })}
              </>
            );
          })()}
        </svg>

        {/* FocusPoint Explanatory Note Badge */}
        {activeFocusItems.some((it) => it.note?.trim()) && (
          <div className="absolute bottom-1 right-1 flex flex-col gap-1 max-w-[46%] pointer-events-none">
            {activeFocusItems
              .filter((it) => it.note?.trim())
              .map((it) => (
                <div
                  key={it.categoryIndex}
                  className="px-2 py-1 rounded-md text-[8.5px] font-medium border shadow-xs backdrop-blur-sm"
                  style={{
                    backgroundColor: `${bg}E8`,
                    borderColor: it.accentColor || element.accentColor || '#2563EB',
                    color: textCol,
                  }}
                >
                  <strong className="mr-1">{labels[it.categoryIndex] ?? `C${it.categoryIndex + 1}`}:</strong>
                  {it.note}
                </div>
              ))}
          </div>
        )}
      </div>

      {element.showLegend && series.length > 1 && (
        <div className="flex items-center justify-center gap-3 pt-1 text-[9px] shrink-0" style={{ color: mutedCol }}>
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs inline-block" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const InfographicElementView: React.FC<{
  element: PageInfographicElement;
  progress?: number;
}> = ({ element, progress = 1 }) => {
  const items = element.items.length > 0 ? element.items : [
    { id: '1', title: 'Paso 1', subtitle: 'Inicio', value: '01' },
    { id: '2', title: 'Paso 2', subtitle: 'Desarrollo', value: '02' },
    { id: '3', title: 'Paso 3', subtitle: 'Entrega', value: '03' },
  ];
  const bg = element.backgroundColor || '#FFFFFF';
  const textCol = element.textColor || '#0F172A';
  const radius = element.cornerRadiusMm ? `${element.cornerRadiusMm * 3.78}px` : '8px';

  return (
    <div
      className="w-full h-full flex flex-col justify-center overflow-hidden select-none p-3"
      style={{ backgroundColor: bg, borderRadius: radius, color: textCol, opacity: 0.2 + 0.8 * Math.min(1, progress) }}
    >
      {element.title && (
        <div className="text-[11px] font-bold mb-2 truncate" style={{ color: textCol }}>
          {element.title}
        </div>
      )}

      {(element.infographicKind === 'process' || element.infographicKind === 'timeline' || element.infographicKind === 'kpi-strip') && (
        <div className="relative flex-1 flex items-center gap-2.5">
          {element.infographicKind === 'timeline' && (
            <div
              className="absolute left-4 right-4 h-[2px]"
              style={{ top: '34%', backgroundColor: element.accentColor, opacity: 0.3 }}
            />
          )}
          {items.map((item, idx) => {
            const col = item.color || (idx % 2 === 0 ? element.accentColor : element.secondaryColor || '#0F172A');
            return (
              <div
                key={item.id}
                className="relative flex-1 h-full flex flex-col items-center justify-center text-center px-2 py-2 rounded-lg border"
                style={{ borderColor: `${col}33`, backgroundColor: `${col}0E` }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-extrabold text-white mb-1.5 shrink-0"
                  style={{ backgroundColor: col }}
                >
                  {item.value || `0${idx + 1}`}
                </div>
                <div className="text-[10.5px] font-bold leading-tight truncate w-full" style={{ color: textCol }}>
                  {item.title}
                </div>
                {item.subtitle && (
                  <div className="text-[9px] mt-0.5 opacity-70 truncate w-full" style={{ color: textCol }}>
                    {item.subtitle}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {(element.infographicKind === 'pyramid' || element.infographicKind === 'funnel') && (
        <div className="flex-1 flex flex-col items-center justify-center gap-1.5">
          {items.map((item, idx) => {
            const col = item.color || PALETTE[idx % PALETTE.length];
            const ratio =
              element.infographicKind === 'pyramid'
                ? 42 + ((idx + 1) / items.length) * 58
                : 100 - (idx / Math.max(1, items.length)) * 52;
            return (
              <div
                key={item.id}
                className="flex items-center justify-center px-3 py-1 rounded-md text-white font-semibold text-[10px] truncate"
                style={{ width: `${ratio}%`, backgroundColor: col, flex: 1 }}
              >
                <span className="truncate">{item.title} {item.value ? `· ${item.value}` : ''}</span>
              </div>
            );
          })}
        </div>
      )}

      {(element.infographicKind === 'comparison' || element.infographicKind === 'orgchart' || element.infographicKind === 'cycle') && (
        <div className="flex-1 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(4, items.length)}, minmax(0, 1fr))` }}>
          {items.map((item, idx) => {
            const col = item.color || (idx % 2 === 0 ? element.accentColor : element.secondaryColor || '#334155');
            return (
              <div
                key={item.id}
                className="rounded-lg p-2 flex flex-col justify-between border"
                style={{ borderColor: `${col}44` }}
              >
                <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: col }}>
                  {item.value || `N${idx + 1}`}
                </div>
                <div className="text-[11px] font-bold leading-tight">{item.title}</div>
                {item.subtitle && <div className="text-[9px] opacity-70">{item.subtitle}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const VideoElementView: React.FC<{
  element: PageVideoElement;
  isPresenting?: boolean;
}> = ({ element, isPresenting = false }) => {
  const radius = element.cornerRadiusMm ? `${element.cornerRadiusMm * 3.78}px` : '8px';
  if (isPresenting && element.src) {
    return (
      <video
        src={element.src}
        poster={element.posterDataUrl}
        autoPlay={Boolean(element.autoplay)}
        loop={Boolean(element.loop)}
        muted={Boolean(element.muted)}
        controls
        className="w-full h-full object-cover"
        style={{ borderRadius: radius }}
      />
    );
  }
  return (
    <div
      className="relative w-full h-full bg-slate-900 text-white flex flex-col items-center justify-center overflow-hidden select-none"
      style={{ borderRadius: radius }}
    >
      {element.posterDataUrl && (
        <img src={element.posterDataUrl} alt={element.title || 'Video'} className="absolute inset-0 w-full h-full object-cover opacity-55" />
      )}
      <div className="relative z-10 w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center">
        <Play className="w-5 h-5 text-white fill-white ml-0.5" />
      </div>
      <div className="relative z-10 mt-2 text-[10px] font-semibold truncate max-w-[90%]">
        {element.title || 'Clip de vídeo'}
      </div>
    </div>
  );
};

export const AudioElementView: React.FC<{ element: PageAudioElement }> = ({ element }) => {
  const col = element.accentColor || '#1D4ED8';
  return (
    <div className="w-full h-full rounded-xl bg-slate-900/95 text-white px-3 flex items-center gap-2.5 border border-white/15 select-none">
      <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: col }}>
        <Volume2 className="w-4 h-4 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-semibold truncate">{element.title || 'Pista de audio'}</div>
        <div className="flex items-end gap-[2px] h-3 mt-0.5">
          {[40, 75, 55, 90, 65, 85, 45, 70, 50, 80, 60, 40].map((h, i) => (
            <span key={i} className="w-[3px] rounded-full bg-white/60" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
};
