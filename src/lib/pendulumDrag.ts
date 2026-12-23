import { useCallback, useEffect, useRef, useState } from 'react';

export interface PendulumState {
  dragging: boolean;
  angle: number; // degrees, pivoting around the top grab point
}

/**
 * Spring-damper pendulum simulation driven by pointer horizontal velocity.
 * Makes dragged cards/widgets feel genuinely grabbed at the top and swinging
 * underneath the cursor like a hanging tag tied to a string.
 */
export function usePendulumPhysics(options?: {
  enabled?: boolean;
  strength?: number;
  maxAngle?: number;
  sensitivity?: number;
}) {
  const enabled = options?.enabled ?? true;
  const strength = Math.max(0.2, Math.min(2, options?.strength ?? 1));
  const maxAngle = (options?.maxAngle ?? 26) * Math.min(1.35, strength);
  const sensitivity = (options?.sensitivity ?? 0.58) * strength;

  const angleRef = useRef(0);
  const angVelRef = useRef(0);
  const targetRef = useRef(0);
  const lastXRef = useRef<number | null>(null);
  const lastTRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const elementRef = useRef<HTMLElement | null>(null);

  const [dragging, setDragging] = useState(false);

  const applyTransform = useCallback((el: HTMLElement | null, angle: number, liftScale: number) => {
    if (!el) return;
    const rounded = Math.abs(angle) < 0.05 ? 0 : Number(angle.toFixed(2));
    el.style.setProperty('--layco-pendulum-deg', `${rounded}deg`);
    el.style.transform = `rotate(${rounded}deg) scale(${liftScale})`;
  }, []);

  const step = useCallback(() => {
    const stiffness = isDraggingRef.current ? 0.16 : 0.14;
    const damping = isDraggingRef.current ? 0.78 : 0.80;

    // Gentle decay of velocity-induced target back toward vertical rest (0 deg)
    targetRef.current *= isDraggingRef.current ? 0.86 : 0.6;

    const force = (targetRef.current - angleRef.current) * stiffness;
    angVelRef.current = (angVelRef.current + force) * damping;
    angleRef.current += angVelRef.current;

    const el = elementRef.current;
    const scale = isDraggingRef.current ? 1.03 : 1;
    applyTransform(el, angleRef.current, scale);

    const settled =
      !isDraggingRef.current &&
      Math.abs(angleRef.current) < 0.08 &&
      Math.abs(angVelRef.current) < 0.06;

    if (settled) {
      angleRef.current = 0;
      angVelRef.current = 0;
      targetRef.current = 0;
      if (el) {
        el.style.transform = '';
      }
      rafRef.current = null;
      return;
    }
    rafRef.current = requestAnimationFrame(step);
  }, [applyTransform]);

  const ensureLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(step);
    }
  }, [step]);

  const beginDrag = useCallback(
    (el: HTMLElement | null, clientX: number, grabOffsetX?: number) => {
      elementRef.current = el;
      isDraggingRef.current = true;
      setDragging(true);
      lastXRef.current = clientX;
      lastTRef.current = performance.now();
      if (el) {
        if (typeof grabOffsetX === 'number') {
          const rect = el.getBoundingClientRect();
          const pctX = rect.width > 0 ? Math.max(10, Math.min(90, (grabOffsetX / rect.width) * 100)) : 50;
          el.style.transformOrigin = `${pctX.toFixed(1)}% 10%`;
        } else {
          el.style.transformOrigin = '50% 8%';
        }
      }
      if (enabled) {
        ensureLoop();
      }
    },
    [enabled, ensureLoop]
  );

  const feedPointerMove = useCallback(
    (clientX: number) => {
      if (!enabled || !isDraggingRef.current) return;
      const now = performance.now();
      const prevX = lastXRef.current ?? clientX;
      const dt = Math.max(8, now - lastTRef.current);
      const dx = clientX - prevX;
      lastXRef.current = clientX;
      lastTRef.current = now;

      // Velocity in px/frame-equivalent; negative sign makes the bottom trail behind the hand
      const vx = (dx / dt) * 16.67;
      const impulse = Math.max(-maxAngle, Math.min(maxAngle, -vx * sensitivity));
      targetRef.current = impulse;
      angVelRef.current += (impulse - angleRef.current) * 0.14;
      ensureLoop();
    },
    [enabled, maxAngle, sensitivity, ensureLoop]
  );

  const endDrag = useCallback(() => {
    isDraggingRef.current = false;
    setDragging(false);
    lastXRef.current = null;
    if (enabled) {
      ensureLoop();
    } else if (elementRef.current) {
      elementRef.current.style.transform = '';
    }
  }, [enabled, ensureLoop]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    dragging,
    beginDrag,
    feedPointerMove,
    endDrag,
  };
}
