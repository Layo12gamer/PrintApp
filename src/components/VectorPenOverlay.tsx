import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lock, Trash2, Unlock, X } from 'lucide-react';
import { CURSOR_URI } from '../lib/cursors';
import { SCENE_PX_PER_MM } from '../lib/paperFormats';
import {
  isDrawingElement,
  isShapeElement,
  type PageDrawingElement,
  type PageElement,
  type PageShapeElement,
  type VectorPathNode,
} from '../types/print';

interface VectorPenOverlayProps {
  active: boolean;
  mode: 'create' | 'edit';
  pageWidthMm: number;
  pageHeightMm: number;
  zoom: number;
  strokeColor: string;
  strokeWidthMm: number;
  editingElement: PageDrawingElement | PageShapeElement | null;
  onCreateVectorPath: (
    nodes: VectorPathNode[],
    closed: boolean,
    bounds: {
      centerXMm: number;
      centerYMm: number;
      widthMm: number;
      heightMm: number;
    }
  ) => void;
  onUpdateVectorElement: (
    elementId: string,
    nextNodes: VectorPathNode[],
    nextClosed: boolean,
    boundsPatch: {
      centerXMm: number;
      centerYMm: number;
      widthMm: number;
      heightMm: number;
    }
  ) => void;
  onConvertToShape?: (elementId: string) => void;
  onExit: () => void;
}

interface SheetNode {
  x: number;
  y: number;
  inX?: number;
  inY?: number;
  outX?: number;
  outY?: number;
}

function localToSheet(
  lx: number,
  ly: number,
  el: PageElement
): { x: number; y: number } {
  const fx = el.flipX ? -lx : lx;
  const fy = el.flipY ? -ly : ly;
  const rad = ((el.angle || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: el.centerXMm + fx * cos - fy * sin,
    y: el.centerYMm + fx * sin + fy * cos,
  };
}

function sheetToLocal(
  sx: number,
  sy: number,
  el: PageElement
): { x: number; y: number } {
  const dx = sx - el.centerXMm;
  const dy = sy - el.centerYMm;
  const rad = (-(el.angle || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  return {
    x: el.flipX ? -rx : rx,
    y: el.flipY ? -ry : ry,
  };
}

function computeNodesBoundingBox(nodes: SheetNode[]) {
  if (nodes.length === 0) {
    return { cx: 0, cy: 0, w: 10, h: 10 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const expand = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (const n of nodes) {
    expand(n.x, n.y);
    if (n.inX !== undefined && n.inY !== undefined) expand(n.inX, n.inY);
    if (n.outX !== undefined && n.outY !== undefined) expand(n.outX, n.outY);
  }

  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: Math.max(4, maxX - minX),
    h: Math.max(4, maxY - minY),
  };
}

function computeDualHandlesForNode(
  nodes: SheetNode[],
  idx: number,
  closed: boolean
): { inX: number; inY: number; outX: number; outY: number } {
  const n = nodes[idx];
  const prev =
    idx > 0 ? nodes[idx - 1] : closed && nodes.length > 2 ? nodes[nodes.length - 1] : null;
  const next =
    idx + 1 < nodes.length ? nodes[idx + 1] : closed && nodes.length > 2 ? nodes[0] : null;

  let dx = 1;
  let dy = 0;
  let len = 8;

  if (prev && next) {
    dx = next.x - prev.x;
    dy = next.y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      dx /= dist;
      dy /= dist;
      len = Math.max(6, Math.min(18, dist * 0.2));
    }
  } else if (next) {
    dx = next.x - n.x;
    dy = next.y - n.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      dx /= dist;
      dy /= dist;
      len = Math.max(6, Math.min(16, dist * 0.28));
    }
  } else if (prev) {
    dx = n.x - prev.x;
    dy = n.y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      dx /= dist;
      dy /= dist;
      len = Math.max(6, Math.min(16, dist * 0.28));
    }
  }

  return {
    inX: n.inX ?? n.x - dx * len,
    inY: n.inY ?? n.y - dy * len,
    outX: n.outX ?? n.x + dx * len,
    outY: n.outY ?? n.y + dy * len,
  };
}

function buildSvgPathD(
  nodes: SheetNode[],
  closed: boolean,
  scalePx: number,
  cursorPt?: { x: number; y: number } | null
): string {
  if (nodes.length === 0) return '';
  const parts: string[] = [
    `M ${(nodes[0].x * scalePx).toFixed(2)} ${(nodes[0].y * scalePx).toFixed(2)}`,
  ];

  for (let i = 1; i < nodes.length; i++) {
    const prev = nodes[i - 1];
    const curr = nodes[i];
    if (
      prev.outX !== undefined ||
      curr.inX !== undefined
    ) {
      const c1x = ((prev.outX ?? prev.x) * scalePx).toFixed(2);
      const c1y = ((prev.outY ?? prev.y) * scalePx).toFixed(2);
      const c2x = ((curr.inX ?? curr.x) * scalePx).toFixed(2);
      const c2y = ((curr.inY ?? curr.y) * scalePx).toFixed(2);
      parts.push(
        `C ${c1x} ${c1y}, ${c2x} ${c2y}, ${(curr.x * scalePx).toFixed(2)} ${(curr.y * scalePx).toFixed(2)}`
      );
    } else {
      parts.push(
        `L ${(curr.x * scalePx).toFixed(2)} ${(curr.y * scalePx).toFixed(2)}`
      );
    }
  }

  if (closed && nodes.length > 2) {
    const last = nodes[nodes.length - 1];
    const first = nodes[0];
    if (last.outX !== undefined || first.inX !== undefined) {
      parts.push(
        `C ${((last.outX ?? last.x) * scalePx).toFixed(2)} ${((last.outY ?? last.y) * scalePx).toFixed(2)}, ${((first.inX ?? first.x) * scalePx).toFixed(2)} ${((first.inY ?? first.y) * scalePx).toFixed(2)}, ${(first.x * scalePx).toFixed(2)} ${(first.y * scalePx).toFixed(2)}`
      );
    }
    parts.push('Z');
  } else if (cursorPt && nodes.length >= 1) {
    const last = nodes[nodes.length - 1];
    if (last.outX !== undefined && last.outY !== undefined) {
      parts.push(
        `C ${(last.outX * scalePx).toFixed(2)} ${(last.outY * scalePx).toFixed(2)}, ${(cursorPt.x * scalePx).toFixed(2)} ${(cursorPt.y * scalePx).toFixed(2)}, ${(cursorPt.x * scalePx).toFixed(2)} ${(cursorPt.y * scalePx).toFixed(2)}`
      );
    } else {
      parts.push(
        `L ${(cursorPt.x * scalePx).toFixed(2)} ${(cursorPt.y * scalePx).toFixed(2)}`
      );
    }
  }

  return parts.join(' ');
}

export const VectorPenOverlay: React.FC<VectorPenOverlayProps> = ({
  active,
  mode,
  pageWidthMm,
  pageHeightMm,
  zoom,
  strokeColor,
  strokeWidthMm,
  editingElement,
  onCreateVectorPath,
  onUpdateVectorElement,
  onConvertToShape,
  onExit,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const scalePx = SCENE_PX_PER_MM * zoom;
  const widthPx = Math.round(pageWidthMm * scalePx);
  const heightPx = Math.round(pageHeightMm * scalePx);

  // Creation state
  const [draftNodes, setDraftNodes] = useState<SheetNode[]>([]);
  const [cursorMm, setCursorMm] = useState<{ x: number; y: number } | null>(null);
  const [hoverStartNode, setHoverStartNode] = useState(false);
  const isPullingHandleRef = useRef(false);

  // Edit state
  const [editNodes, setEditNodes] = useState<SheetNode[]>([]);
  const [editClosed, setEditClosed] = useState<boolean>(false);
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number | null>(null);
  const dragRef = useRef<{
    type: 'node' | 'in' | 'out';
    index: number;
  } | null>(null);

  // Sync editNodes when editingElement changes
  useEffect(() => {
    if (mode !== 'edit' || !editingElement) {
      setEditNodes([]);
      setSelectedNodeIdx(null);
      return;
    }
    const rawNodes: VectorPathNode[] = isDrawingElement(editingElement)
      ? editingElement.vectorNodes ?? []
      : isShapeElement(editingElement)
        ? editingElement.customNodes ?? []
        : [];
    const closed = Boolean(editingElement.closed);
    setEditClosed(closed);
    setEditNodes(
      rawNodes.map((n) => {
        const anchor = localToSheet(n.xMm, n.yMm, editingElement);
        const inp =
          n.inXMm !== undefined && n.inYMm !== undefined
            ? localToSheet(n.inXMm, n.inYMm, editingElement)
            : null;
        const outp =
          n.outXMm !== undefined && n.outYMm !== undefined
            ? localToSheet(n.outXMm, n.outYMm, editingElement)
            : null;
        return {
          x: anchor.x,
          y: anchor.y,
          inX: inp?.x,
          inY: inp?.y,
          outX: outp?.x,
          outY: outp?.y,
        };
      })
    );
  }, [mode, editingElement]);

  // Reset draft when toggling out of create mode
  useEffect(() => {
    if (!active || mode !== 'create') {
      setDraftNodes([]);
      setCursorMm(null);
      setHoverStartNode(false);
      isPullingHandleRef.current = false;
    }
  }, [active, mode]);

  const toSheetMm = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(pageWidthMm, (clientX - rect.left) / scalePx)),
        y: Math.max(0, Math.min(pageHeightMm, (clientY - rect.top) / scalePx)),
      };
    },
    [pageHeightMm, pageWidthMm, scalePx]
  );

  const commitDraft = useCallback(
    (nodesToCommit: SheetNode[], closed: boolean) => {
      if (nodesToCommit.length < 2) {
        setDraftNodes([]);
        return;
      }
      const box = computeNodesBoundingBox(nodesToCommit);
      const localNodes: VectorPathNode[] = nodesToCommit.map((n) => ({
        xMm: Number((n.x - box.cx).toFixed(2)),
        yMm: Number((n.y - box.cy).toFixed(2)),
        inXMm:
          n.inX !== undefined ? Number((n.inX - box.cx).toFixed(2)) : undefined,
        inYMm:
          n.inY !== undefined ? Number((n.inY - box.cy).toFixed(2)) : undefined,
        outXMm:
          n.outX !== undefined ? Number((n.outX - box.cx).toFixed(2)) : undefined,
        outYMm:
          n.outY !== undefined ? Number((n.outY - box.cy).toFixed(2)) : undefined,
      }));
      setDraftNodes([]);
      setCursorMm(null);
      setHoverStartNode(false);
      onCreateVectorPath(localNodes, closed, {
        centerXMm: Number(box.cx.toFixed(2)),
        centerYMm: Number(box.cy.toFixed(2)),
        widthMm: Number(box.w.toFixed(2)),
        heightMm: Number(box.h.toFixed(2)),
      });
    },
    [onCreateVectorPath]
  );

  const commitEditedNodes = useCallback(
    (nodesToCommit: SheetNode[], closed: boolean) => {
      if (!editingElement || nodesToCommit.length < 2) return;
      // Compute center/width in sheet coords, convert each node back relative to element's angle/flip
      const box = computeNodesBoundingBox(nodesToCommit);
      const tempEl: PageElement = {
        ...editingElement,
        centerXMm: box.cx,
        centerYMm: box.cy,
        widthMm: box.w,
        heightMm: box.h,
      };
      const nextLocalNodes: VectorPathNode[] = nodesToCommit.map((n) => {
        const anchor = sheetToLocal(n.x, n.y, tempEl);
        const inp =
          n.inX !== undefined && n.inY !== undefined
            ? sheetToLocal(n.inX, n.inY, tempEl)
            : null;
        const outp =
          n.outX !== undefined && n.outY !== undefined
            ? sheetToLocal(n.outX, n.outY, tempEl)
            : null;
        return {
          xMm: Number(anchor.x.toFixed(2)),
          yMm: Number(anchor.y.toFixed(2)),
          inXMm: inp ? Number(inp.x.toFixed(2)) : undefined,
          inYMm: inp ? Number(inp.y.toFixed(2)) : undefined,
          outXMm: outp ? Number(outp.x.toFixed(2)) : undefined,
          outYMm: outp ? Number(outp.y.toFixed(2)) : undefined,
        };
      });
      onUpdateVectorElement(editingElement.id, nextLocalNodes, closed, {
        centerXMm: Number(box.cx.toFixed(2)),
        centerYMm: Number(box.cy.toFixed(2)),
        widthMm: Number(box.w.toFixed(2)),
        heightMm: Number(box.h.toFixed(2)),
      });
    },
    [editingElement, onUpdateVectorElement]
  );

  // Keyboard shortcuts while Pen / Node Edit overlay is open
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && mode === 'create' && draftNodes.length >= 2) {
        e.preventDefault();
        commitDraft(draftNodes, false);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (mode === 'create' && draftNodes.length >= 2) {
          commitDraft(draftNodes, false);
        } else {
          setDraftNodes([]);
          onExit();
        }
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        mode === 'edit' &&
        selectedNodeIdx !== null &&
        editNodes.length > 2
      ) {
        e.preventDefault();
        const next = editNodes.filter((_, i) => i !== selectedNodeIdx);
        setEditNodes(next);
        setSelectedNodeIdx(null);
        commitEditedNodes(next, editClosed);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    active,
    mode,
    draftNodes,
    editNodes,
    editClosed,
    selectedNodeIdx,
    commitDraft,
    commitEditedNodes,
    onExit,
  ]);

  const activePathD = useMemo(() => {
    if (mode === 'create') {
      return buildSvgPathD(
        draftNodes,
        false,
        scalePx,
        hoverStartNode && draftNodes.length >= 3 ? draftNodes[0] : cursorMm
      );
    }
    return buildSvgPathD(editNodes, editClosed, scalePx, null);
  }, [mode, draftNodes, cursorMm, hoverStartNode, editNodes, editClosed, scalePx]);

  if (!active) return null;

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    const pt = toSheetMm(e.clientX, e.clientY);

    if (mode === 'create') {
      e.stopPropagation();
      (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);

      // Check close loop on first node
      if (draftNodes.length >= 3) {
        const first = draftNodes[0];
        const distPx = Math.hypot(
          (pt.x - first.x) * scalePx,
          (pt.y - first.y) * scalePx
        );
        if (distPx <= 12) {
          commitDraft(draftNodes, true);
          return;
        }
      }

      isPullingHandleRef.current = true;
      setDraftNodes((prev) => [...prev, { x: pt.x, y: pt.y }]);
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toSheetMm(e.clientX, e.clientY);

    if (mode === 'create') {
      setCursorMm(pt);
      if (draftNodes.length >= 3) {
        const first = draftNodes[0];
        const distPx = Math.hypot(
          (pt.x - first.x) * scalePx,
          (pt.y - first.y) * scalePx
        );
        setHoverStartNode(distPx <= 12);
      } else {
        setHoverStartNode(false);
      }

      if (isPullingHandleRef.current && draftNodes.length > 0) {
        setDraftNodes((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          const distPx = Math.hypot(
            (pt.x - last.x) * scalePx,
            (pt.y - last.y) * scalePx
          );
          if (distPx > 3) {
            const dx = pt.x - last.x;
            const dy = pt.y - last.y;
            copy[copy.length - 1] = {
              ...last,
              outX: pt.x,
              outY: pt.y,
              inX: e.altKey ? last.inX : last.x - dx,
              inY: e.altKey ? last.inY : last.y - dy,
            };
          }
          return copy;
        });
      }
      return;
    }

    if (mode === 'edit' && dragRef.current) {
      const { type, index } = dragRef.current;
      setEditNodes((prev) =>
        prev.map((n, idx) => {
          if (idx !== index) return n;
          if (type === 'node') {
            const dx = pt.x - n.x;
            const dy = pt.y - n.y;
            return {
              x: pt.x,
              y: pt.y,
              inX: n.inX !== undefined ? n.inX + dx : undefined,
              inY: n.inY !== undefined ? n.inY + dy : undefined,
              outX: n.outX !== undefined ? n.outX + dx : undefined,
              outY: n.outY !== undefined ? n.outY + dy : undefined,
            };
          }
          if (type === 'in') {
            const dx = pt.x - n.x;
            const dy = pt.y - n.y;
            return {
              ...n,
              inX: pt.x,
              inY: pt.y,
              outX: !e.altKey ? n.x - dx : n.outX,
              outY: !e.altKey ? n.y - dy : n.outY,
            };
          }
          const dx = pt.x - n.x;
          const dy = pt.y - n.y;
          return {
            ...n,
            outX: pt.x,
            outY: pt.y,
            inX: !e.altKey ? n.x - dx : n.inX,
            inY: !e.altKey ? n.y - dy : n.inY,
          };
        })
      );
    }
  };

  const handleSvgPointerUp = () => {
    if (mode === 'create') {
      isPullingHandleRef.current = false;
      return;
    }
    if (mode === 'edit' && dragRef.current) {
      dragRef.current = null;
      commitEditedNodes(editNodes, editClosed);
    }
  };

  const nodesToRender = mode === 'create' ? draftNodes : editNodes;

  return (
    <div
      style={{ position: 'absolute', inset: 0, zIndex: 28 }}
      className="pointer-events-auto"
    >
      {/* Floating Pen / Vector Node Bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-[#DDD6FE] dark:border-slate-700 shadow-lg text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap"
      >
        {mode === 'create' ? (
          <>
            <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
              Pluma vectorial
            </span>
            <span className="text-[11px] text-slate-400">
              {draftNodes.length === 0
                ? 'Haz clic para añadir nodos o arrastra para curvas'
                : `${draftNodes.length} nodos`}
            </span>
            {draftNodes.length >= 3 && (
              <button
                type="button"
                onClick={() => commitDraft(draftNodes, true)}
                className="h-6 px-2.5 rounded-lg bg-[#6D28D9] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>Cerrar trazado</span>
              </button>
            )}
            {draftNodes.length >= 2 && (
              <button
                type="button"
                onClick={() => commitDraft(draftNodes, false)}
                className="h-6 px-2.5 rounded-lg bg-[#EDE9FE] text-[#6D28D9] text-[11px] font-medium cursor-pointer"
              >
                Finalizar (Enter)
              </button>
            )}
            {draftNodes.length > 0 && (
              <button
                type="button"
                onClick={() => setDraftNodes((p) => p.slice(0, -1))}
                className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-50 cursor-pointer"
              >
                Deshacer nodo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setDraftNodes([]);
                onExit();
              }}
              className="h-6 px-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>Salir</span>
            </button>
          </>
        ) : (
          <>
            <span className="font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
              Editando nodos ({editNodes.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const smoothed = editNodes.map((n, idx, arr) => {
                  const prev = arr[idx === 0 ? arr.length - 1 : idx - 1];
                  const next = arr[idx === arr.length - 1 ? 0 : idx + 1];
                  const dx = next.x - prev.x;
                  const dy = next.y - prev.y;
                  const len = Math.hypot(dx, dy) * 0.25;
                  const angle = Math.atan2(dy, dx);
                  return {
                    ...n,
                    inX: n.x - Math.cos(angle) * len,
                    inY: n.y - Math.sin(angle) * len,
                    outX: n.x + Math.cos(angle) * len,
                    outY: n.y + Math.sin(angle) * len,
                  };
                });
                setEditNodes(smoothed);
                commitEditedNodes(smoothed, editClosed);
              }}
              className="h-6 px-2 rounded-lg border border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9] text-[11px] font-medium cursor-pointer"
              title="Suavizar todos los nodos del trazado"
            >
              Suavizar nodos
            </button>
            {selectedNodeIdx !== null && editNodes.length > 2 && (
              <button
                type="button"
                onClick={() => {
                  const next = editNodes.filter((_, i) => i !== selectedNodeIdx);
                  setEditNodes(next);
                  setSelectedNodeIdx(null);
                  commitEditedNodes(next, editClosed);
                }}
                className="h-6 px-2 rounded-lg border border-red-200 text-red-600 text-[11px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Eliminar nodo</span>
              </button>
            )}
            {editingElement &&
              isDrawingElement(editingElement) &&
              onConvertToShape && (
                <button
                  type="button"
                  onClick={() => onConvertToShape(editingElement.id)}
                  className="h-6 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-50 cursor-pointer"
                >
                  Convertir a forma
                </button>
              )}
            <button
              type="button"
              onClick={onExit}
              className="h-6 px-2.5 rounded-lg bg-[#6D28D9] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" />
              <span>Listo</span>
            </button>
          </>
        )}
      </div>

      {/* Interactive SVG Canvas */}
      <svg
        ref={svgRef}
        width={widthPx}
        height={heightPx}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onDoubleClick={() => {
          if (mode === 'create' && draftNodes.length >= 2) {
            commitDraft(draftNodes, false);
          }
        }}
        className="block w-full h-full"
        style={{ cursor: mode === 'create' ? CURSOR_URI.pen : CURSOR_URI.default }}
      >
        {/* Active Path Preview */}
        {activePathD && (
          <path
            d={activePathD}
            fill={
              mode === 'edit' && editClosed
                ? 'rgba(109, 40, 217, 0.08)'
                : 'none'
            }
            stroke={mode === 'create' ? strokeColor : '#6D28D9'}
            strokeWidth={Math.max(1.5, strokeWidthMm * scalePx)}
            strokeDasharray={mode === 'edit' ? '4 3' : undefined}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Segment midpoint insertion dots in Edit mode */}
        {mode === 'edit' &&
          editNodes.map((n, idx) => {
            const nextIdx =
              idx + 1 < editNodes.length ? idx + 1 : editClosed ? 0 : -1;
            if (nextIdx === -1) return null;
            const next = editNodes[nextIdx];
            const midX = ((n.x + next.x) / 2) * scalePx;
            const midY = ((n.y + next.y) / 2) * scalePx;
            return (
              <circle
                key={`mid-${idx}`}
                cx={midX}
                cy={midY}
                r={4}
                fill="#FFFFFF"
                stroke="#A78BFA"
                strokeWidth={1.5}
                className="cursor-copy"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const inserted: SheetNode = {
                    x: (n.x + next.x) / 2,
                    y: (n.y + next.y) / 2,
                  };
                  const copy = [...editNodes];
                  copy.splice(idx + 1, 0, inserted);
                  setEditNodes(copy);
                  setSelectedNodeIdx(idx + 1);
                  commitEditedNodes(copy, editClosed);
                }}
              />
            );
          })}

        {/* Bézier Handles + Anchor Points */}
        {nodesToRender.map((n, idx) => {
          const ax = n.x * scalePx;
          const ay = n.y * scalePx;
          const isFirst = idx === 0;
          const isSelected = mode === 'edit' && selectedNodeIdx === idx;
          const dual = isSelected
            ? computeDualHandlesForNode(editNodes, idx, editClosed)
            : null;
          const showIn =
            (n.inX !== undefined && n.inY !== undefined) || Boolean(dual);
          const showOut =
            (n.outX !== undefined && n.outY !== undefined) || Boolean(dual);
          const inX = n.inX ?? dual?.inX ?? n.x;
          const inY = n.inY ?? dual?.inY ?? n.y;
          const outX = n.outX ?? dual?.outX ?? n.x;
          const outY = n.outY ?? dual?.outY ?? n.y;

          const materializeHandlesAndStartDrag = (
            e: React.PointerEvent<SVGCircleElement>,
            handleType: 'in' | 'out'
          ) => {
            if (mode !== 'edit') return;
            e.stopPropagation();
            svgRef.current?.setPointerCapture(e.pointerId);
            setSelectedNodeIdx(idx);
            setEditNodes((prev) =>
              prev.map((node, i) => {
                if (i !== idx) return node;
                const h = computeDualHandlesForNode(prev, idx, editClosed);
                return {
                  ...node,
                  inX: node.inX ?? h.inX,
                  inY: node.inY ?? h.inY,
                  outX: node.outX ?? h.outX,
                  outY: node.outY ?? h.outY,
                };
              })
            );
            dragRef.current = { type: handleType, index: idx };
          };

          return (
            <g key={idx}>
              {showIn && (
                <>
                  <line
                    x1={ax}
                    y1={ay}
                    x2={inX * scalePx}
                    y2={inY * scalePx}
                    stroke="#A78BFA"
                    strokeWidth={1.25}
                  />
                  <circle
                    cx={inX * scalePx}
                    cy={inY * scalePx}
                    r={4.5}
                    fill="#DDD6FE"
                    stroke="#6D28D9"
                    strokeWidth={1.6}
                    className={mode === 'edit' ? 'cursor-grab' : ''}
                    onPointerDown={(e) => materializeHandlesAndStartDrag(e, 'in')}
                  />
                </>
              )}

              {showOut && (
                <>
                  <line
                    x1={ax}
                    y1={ay}
                    x2={outX * scalePx}
                    y2={outY * scalePx}
                    stroke="#A78BFA"
                    strokeWidth={1.25}
                  />
                  <circle
                    cx={outX * scalePx}
                    cy={outY * scalePx}
                    r={4.5}
                    fill="#DDD6FE"
                    stroke="#6D28D9"
                    strokeWidth={1.6}
                    className={mode === 'edit' ? 'cursor-grab' : ''}
                    onPointerDown={(e) => materializeHandlesAndStartDrag(e, 'out')}
                  />
                </>
              )}

              {/* Main Anchor Point */}
              <rect
                x={ax - (isSelected || (isFirst && hoverStartNode) ? 5.5 : 4.5)}
                y={ay - (isSelected || (isFirst && hoverStartNode) ? 5.5 : 4.5)}
                width={isSelected || (isFirst && hoverStartNode) ? 11 : 9}
                height={isSelected || (isFirst && hoverStartNode) ? 11 : 9}
                rx={2.5}
                fill={
                  isFirst && hoverStartNode
                    ? '#7C3AED'
                    : isSelected
                      ? '#6D28D9'
                      : '#FFFFFF'
                }
                stroke="#6D28D9"
                strokeWidth={2}
                className={mode === 'edit' ? 'cursor-move' : 'cursor-pointer'}
                onPointerDown={(e) => {
                  if (mode === 'edit') {
                    e.stopPropagation();
                    svgRef.current?.setPointerCapture(e.pointerId);
                    setSelectedNodeIdx(idx);
                    dragRef.current = { type: 'node', index: idx };
                  }
                }}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
