import React, { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { usePendulumPhysics } from '../lib/pendulumDrag';

interface PendulumPlaygroundProps {
  enabled: boolean;
  strength: number;
}

const DEMO_CHIPS = ['A4 · Forma', 'Cuadrado 40 mm', 'Carta · Título'];

export const PendulumPlayground: React.FC<PendulumPlaygroundProps> = ({
  enabled,
  strength,
}) => {
  const [droppedChip, setDroppedChip] = useState('A4 · Forma');
  const [dropKey, setDropKey] = useState(0);
  const [isOverZone, setIsOverZone] = useState(false);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);

  const [activeDrag, setActiveDrag] = useState<{
    label: string;
    x: number;
    y: number;
  } | null>(null);

  const { beginDrag, feedPointerMove, endDrag } = usePendulumPhysics({
    enabled,
    strength,
    maxAngle: 30,
    sensitivity: 0.68,
  });

  useEffect(() => {
    if (!activeDrag) return;

    const onMove = (e: PointerEvent) => {
      setActiveDrag((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      feedPointerMove(e.clientX);
      const rect = zoneRef.current?.getBoundingClientRect();
      if (rect) {
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        setIsOverZone(inside);
      }
    };

    const onUp = (e: PointerEvent) => {
      const rect = zoneRef.current?.getBoundingClientRect();
      const inside =
        rect &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (inside) {
        setDroppedChip(activeDrag.label);
        setDropKey((k) => k + 1);
      }
      setIsOverZone(false);
      setActiveDrag(null);
      endDrag();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [activeDrag, feedPointerMove, endDrag]);

  // Attach pendulum loop once the floating ghost mounts
  useEffect(() => {
    if (activeDrag && ghostRef.current) {
      beginDrag(ghostRef.current, activeDrag.x);
    }
  }, [Boolean(activeDrag), activeDrag?.label]);

  const startGrab = (label: string, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setActiveDrag({ label, x: e.clientX, y: e.clientY });
  };

  return (
    <div className="pt-3 border-t border-[var(--layco-border)] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
          Zona de prueba (agarra y mueve una ficha para sentir el balanceo)
        </span>
        <span className="text-[10.5px] text-slate-500 dark:text-zinc-400">
          Cuelga desde el cursor
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {DEMO_CHIPS.map((label) => (
            <button
              key={label}
              type="button"
              onPointerDown={(e) => startGrab(label, e)}
              onClick={() => {
                setDroppedChip(label);
                setDropKey((k) => k + 1);
              }}
              style={{ touchAction: 'none' }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-grab active:cursor-grabbing select-none"
            >
              <GripVertical className="w-3.5 h-3.5 opacity-75" />
              {label}
            </button>
          ))}
        </div>

        <div
          ref={zoneRef}
          className={`flex-1 min-w-[200px] h-16 rounded-xl border-2 border-dashed flex items-center justify-center text-xs font-semibold transition-all duration-150 ${
            isOverZone
              ? 'border-[var(--layco-accent)] bg-[var(--layco-accent-soft)] scale-[1.02]'
              : 'border-[var(--layco-neutral-border)] bg-black/[0.03] dark:bg-black/30'
          }`}
        >
          <span
            key={dropKey}
            className={`px-3.5 py-1.5 rounded-lg layco-pill-active ${
              dropKey > 0 ? 'layco-boing-drop' : ''
            }`}
          >
            {isOverZone ? 'Suelta aquí' : droppedChip}
          </span>
        </div>
      </div>

      {/* Hanging floating card tethered from top-center right under the cursor */}
      {activeDrag && (
        <div
          ref={ghostRef}
          style={{
            left: `${activeDrag.x}px`,
            top: `${activeDrag.y}px`,
            marginLeft: '-68px',
            marginTop: '-6px',
            width: '136px',
            transformOrigin: '50% 6px',
          }}
          className="fixed z-[220] pointer-events-none select-none will-change-transform"
        >
          <div className="flex flex-col items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-white border-2 border-[var(--layco-accent)] shadow-md -mb-1 z-10" />
            <div className="w-full px-3 py-2.5 rounded-xl layco-accent-btn text-xs font-semibold text-center shadow-[0_18px_36px_-8px_rgba(0,0,0,0.55)]">
              {activeDrag.label}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
