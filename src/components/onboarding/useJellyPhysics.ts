import { useCallback, useEffect, useRef, useState } from 'react';
import type { OnboardingItem } from '../../data/onboardingItems';

export interface BodyRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PhysicsBody {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  vsx: number;
  vsy: number;
  angle: number;
  vAngle: number;
  mass: number;
  zIndex: number;
  isNewSpawn?: boolean;
}

interface DragContext {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  pointerX: number;
  pointerY: number;
  isDragging: boolean;
}

interface UseJellyPhysicsOptions {
  items: OnboardingItem[];
  stageRef: React.RefObject<HTMLDivElement | null>;
  onSingleClick: (id: string) => void;
  onDoubleClick: (id: string, rect: BodyRect) => void;
}

const VIRTUAL_W = 1220;
const VIRTUAL_H = 650;
const STAGE_PADDING = 20;
const COLLISION_GAP = 14;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

export function useJellyPhysics({
  items,
  stageRef,
  onSingleClick,
  onDoubleClick,
}: UseJellyPhysicsOptions) {
  const bodiesRef = useRef<Map<string, PhysicsBody>>(new Map());
  const domRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<DragContext | null>(null);
  const topZRef = useRef<number>(20);
  const tidyUntilRef = useRef<number>(0);
  const stageSizeRef = useRef<{ w: number; h: number }>({ w: 1220, h: 650 });
  const lastClickRef = useRef<{ id: string; time: number } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const onSingleClickRef = useRef(onSingleClick);
  const onDoubleClickRef = useRef(onDoubleClick);
  onSingleClickRef.current = onSingleClick;
  onDoubleClickRef.current = onDoubleClick;

  // Compute responsive coordinates & size for current stage bounds
  const computeScaledLayout = useCallback(
    (item: OnboardingItem, stageW: number, stageH: number) => {
      const availW = Math.max(640, stageW - STAGE_PADDING * 2);
      const availH = Math.max(460, stageH - STAGE_PADDING * 2);
      const scale = Math.min(1, availW / VIRTUAL_W, availH / VIRTUAL_H);

      const w = Math.round(item.w * Math.max(0.76, scale));
      const h = Math.round(item.h * Math.max(0.78, scale));
      const homeX = clamp(
        Math.round(STAGE_PADDING + item.homeX * scale),
        STAGE_PADDING,
        Math.max(STAGE_PADDING, stageW - w - STAGE_PADDING)
      );
      const homeY = clamp(
        Math.round(STAGE_PADDING + item.homeY * scale),
        STAGE_PADDING,
        Math.max(STAGE_PADDING, stageH - h - STAGE_PADDING)
      );
      return { homeX, homeY, w, h };
    },
    []
  );

  // Sync items array with physics bodies
  useEffect(() => {
    const stageEl = stageRef.current;
    const stageW = stageEl?.clientWidth || 1220;
    const stageH = stageEl?.clientHeight || 650;
    stageSizeRef.current = { w: stageW, h: stageH };

    const existing = bodiesRef.current;
    const nextIds = new Set(items.map((i) => i.id));

    for (const id of existing.keys()) {
      if (!nextIds.has(id)) {
        existing.delete(id);
      }
    }

    items.forEach((item) => {
      const layout = computeScaledLayout(item, stageW, stageH);
      const prev = existing.get(item.id);
      if (prev) {
        prev.homeX = layout.homeX;
        prev.homeY = layout.homeY;
        prev.w = layout.w;
        prev.h = layout.h;
        prev.mass = item.mass;
      } else {
        const isSparkSpawn = item.id.startsWith('spark-live-');
        const isPdfFragSpawn = item.id.startsWith('pdf-frag-');
        existing.set(item.id, {
          id: item.id,
          x: isSparkSpawn
            ? clamp(stageW - layout.w - 190, STAGE_PADDING, stageW - layout.w - STAGE_PADDING)
            : layout.homeX,
          y: isSparkSpawn
            ? clamp(stageH - layout.h - 90, STAGE_PADDING, stageH - layout.h - STAGE_PADDING)
            : layout.homeY,
          w: layout.w,
          h: layout.h,
          homeX: layout.homeX,
          homeY: layout.homeY,
          vx: isSparkSpawn ? -9.5 + (Math.random() - 0.5) * 4 : isPdfFragSpawn ? (Math.random() - 0.5) * 2.5 : 0,
          vy: isSparkSpawn ? -11.5 : isPdfFragSpawn ? -3.5 : 0,
          sx: isSparkSpawn ? 0.84 : isPdfFragSpawn ? 0.9 : 1,
          sy: isSparkSpawn ? 1.18 : isPdfFragSpawn ? 1.12 : 1,
          vsx: isSparkSpawn || isPdfFragSpawn ? 0.05 : 0,
          vsy: isSparkSpawn || isPdfFragSpawn ? -0.05 : 0,
          angle: isSparkSpawn ? -3.5 : isPdfFragSpawn ? (Math.random() - 0.5) * 3 : 0,
          vAngle: 0,
          mass: item.mass,
          zIndex: isSparkSpawn || isPdfFragSpawn ? ++topZRef.current : 10,
        });
      }
    });
  }, [items, stageRef, computeScaledLayout]);

  // Observe stage resize
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width < 100 || height < 100) continue;
        stageSizeRef.current = { w: width, h: height };
        items.forEach((item) => {
          const body = bodiesRef.current.get(item.id);
          if (!body) return;
          const layout = computeScaledLayout(item, width, height);
          body.homeX = layout.homeX;
          body.homeY = layout.homeY;
          body.w = layout.w;
          body.h = layout.h;
          body.x = clamp(body.x, STAGE_PADDING, Math.max(STAGE_PADDING, width - body.w - STAGE_PADDING));
          body.y = clamp(body.y, STAGE_PADDING, Math.max(STAGE_PADDING, height - body.h - STAGE_PADDING));
        });
      }
    });

    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [items, stageRef, computeScaledLayout]);

  // Main 60fps Soft-Body Jelly Physics Loop
  useEffect(() => {
    let rafId = 0;

    const step = (now: number) => {
      const bodies = Array.from(bodiesRef.current.values());
      const { w: stageW, h: stageH } = stageSizeRef.current;
      const drag = dragRef.current;
      const isTidying = now < tidyUntilRef.current;

      // 1. Update drag & integration
      for (const b of bodies) {
        if (drag && drag.isDragging && drag.id === b.id) {
          const targetX = clamp(
            drag.pointerX - drag.offsetX,
            STAGE_PADDING - 10,
            Math.max(STAGE_PADDING, stageW - b.w - STAGE_PADDING + 10)
          );
          const targetY = clamp(
            drag.pointerY - drag.offsetY,
            STAGE_PADDING - 10,
            Math.max(STAGE_PADDING, stageH - b.h - STAGE_PADDING + 10)
          );
          const nextVx = (targetX - b.x) * 0.44;
          const nextVy = (targetY - b.y) * 0.44;
          b.vx = nextVx;
          b.vy = nextVy;
          b.x += nextVx;
          b.y += nextVy;
        } else {
          if (isTidying) {
            b.vx += (b.homeX - b.x) * 0.14;
            b.vy += (b.homeY - b.y) * 0.14;
            b.vx *= 0.72;
            b.vy *= 0.72;
          } else {
            b.vx *= 0.87;
            b.vy *= 0.87;
          }
          if (Math.abs(b.vx) < 0.02) b.vx = 0;
          if (Math.abs(b.vy) < 0.02) b.vy = 0;
          b.x += b.vx;
          b.y += b.vy;
        }
      }

      // 2. Soft-body AABB repulsion & jelly squash-and-stretch (2 solver passes)
      for (let iter = 0; iter < 2; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];

            const cxA = a.x + a.w / 2;
            const cyA = a.y + a.h / 2;
            const cxB = b.x + b.w / 2;
            const cyB = b.y + b.h / 2;

            const hx = (a.w + b.w) / 2 + COLLISION_GAP;
            const hy = (a.h + b.h) / 2 + COLLISION_GAP;

            const dx = cxB - cxA;
            const dy = cyB - cyA;

            const overlapX = hx - Math.abs(dx);
            const overlapY = hy - Math.abs(dy);

            if (overlapX > 0 && overlapY > 0) {
              const aDragged = drag?.isDragging && drag.id === a.id;
              const bDragged = drag?.isDragging && drag.id === b.id;

              const invMassA = aDragged ? 0.15 : 1 / a.mass;
              const invMassB = bDragged ? 0.15 : 1 / b.mass;
              const totalInv = invMassA + invMassB;
              const ratioA = invMassA / totalInv;
              const ratioB = invMassB / totalInv;

              const compliance = 0.46;

              if (overlapX < overlapY) {
                const sign = dx >= 0 ? 1 : -1;
                const push = overlapX * compliance;
                a.x -= sign * push * ratioA;
                b.x += sign * push * ratioB;

                if (iter === 0) {
                  const relVx = (a.vx - b.vx) * sign;
                  if (relVx > 0.35 || overlapX > 3.5) {
                    const impulse = Math.max(relVx * 0.48, overlapX * 0.12);
                    a.vx -= sign * impulse * ratioA * 0.65;
                    b.vx += sign * impulse * ratioB * 1.1;

                    const squash = clamp(impulse * 0.013, 0.008, 0.075);
                    if (!aDragged) {
                      a.vsx -= squash * ratioA;
                      a.vsy += squash * ratioA * 0.88;
                    }
                    if (!bDragged) {
                      b.vsx -= squash * ratioB;
                      b.vsy += squash * ratioB * 0.88;
                    } else {
                      a.vsx -= squash * 0.7;
                      a.vsy += squash * 0.6;
                    }
                  }
                }
              } else {
                const sign = dy >= 0 ? 1 : -1;
                const push = overlapY * compliance;
                a.y -= sign * push * ratioA;
                b.y += sign * push * ratioB;

                if (iter === 0) {
                  const relVy = (a.vy - b.vy) * sign;
                  if (relVy > 0.35 || overlapY > 3.5) {
                    const impulse = Math.max(relVy * 0.48, overlapY * 0.12);
                    a.vy -= sign * impulse * ratioA * 0.65;
                    b.vy += sign * impulse * ratioB * 1.1;

                    const squash = clamp(impulse * 0.013, 0.008, 0.075);
                    if (!aDragged) {
                      a.vsy -= squash * ratioA;
                      a.vsx += squash * ratioA * 0.88;
                    }
                    if (!bDragged) {
                      b.vsy -= squash * ratioB;
                      b.vsx += squash * ratioB * 0.88;
                    } else {
                      a.vsy -= squash * 0.7;
                      a.vsx += squash * 0.6;
                    }
                  }
                }
              }
            }
          }
        }
      }

      // 3. Soft boundary bounce & jelly spring recovery + DOM apply
      for (const b of bodies) {
        const minX = STAGE_PADDING;
        const maxX = Math.max(STAGE_PADDING, stageW - b.w - STAGE_PADDING);
        const minY = STAGE_PADDING;
        const maxY = Math.max(STAGE_PADDING, stageH - b.h - STAGE_PADDING);

        const isThisDragged = drag?.isDragging && drag.id === b.id;

        if (!isThisDragged) {
          if (b.x < minX) {
            const impact = minX - b.x;
            b.x = minX;
            if (b.vx < -0.8) {
              b.vsx -= clamp(Math.abs(b.vx) * 0.012, 0.01, 0.06);
              b.vsy += clamp(Math.abs(b.vx) * 0.01, 0.008, 0.05);
            }
            b.vx = Math.abs(b.vx) * 0.45 + impact * 0.15;
          } else if (b.x > maxX) {
            const impact = b.x - maxX;
            b.x = maxX;
            if (b.vx > 0.8) {
              b.vsx -= clamp(Math.abs(b.vx) * 0.012, 0.01, 0.06);
              b.vsy += clamp(Math.abs(b.vx) * 0.01, 0.008, 0.05);
            }
            b.vx = -Math.abs(b.vx) * 0.45 - impact * 0.15;
          }

          if (b.y < minY) {
            const impact = minY - b.y;
            b.y = minY;
            if (b.vy < -0.8) {
              b.vsy -= clamp(Math.abs(b.vy) * 0.012, 0.01, 0.06);
              b.vsx += clamp(Math.abs(b.vy) * 0.01, 0.008, 0.05);
            }
            b.vy = Math.abs(b.vy) * 0.45 + impact * 0.15;
          } else if (b.y > maxY) {
            const impact = b.y - maxY;
            b.y = maxY;
            if (b.vy > 0.8) {
              b.vsy -= clamp(Math.abs(b.vy) * 0.012, 0.01, 0.06);
              b.vsx += clamp(Math.abs(b.vy) * 0.01, 0.008, 0.05);
            }
            b.vy = -Math.abs(b.vy) * 0.45 - impact * 0.15;
          }
        }

        // Underdamped spring recovery for jelly squash-and-stretch
        const targetS = isThisDragged ? 1.03 : 1.0;
        b.vsx += (targetS - b.sx) * 0.24;
        b.vsx *= 0.74;
        b.sx = clamp(b.sx + b.vsx, 0.86, 1.16);

        b.vsy += (targetS - b.sy) * 0.24;
        b.vsy *= 0.74;
        b.sy = clamp(b.sy + b.vsy, 0.86, 1.16);

        // Tilt follows horizontal momentum softly
        const targetAngle = isThisDragged
          ? clamp(b.vx * 0.34, -3.8, 3.8)
          : clamp(b.vx * 0.14, -2.0, 2.0);
        b.vAngle += (targetAngle - b.angle) * 0.22;
        b.vAngle *= 0.74;
        b.angle += b.vAngle;

        const el = domRefs.current.get(b.id);
        if (el) {
          el.style.width = `${b.w}px`;
          el.style.height = `${b.h}px`;
          el.style.zIndex = String(b.zIndex);
          el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg) scale(${b.sx.toFixed(4)}, ${b.sy.toFixed(4)})`;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const registerCardRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      domRefs.current.set(id, el);
      const b = bodiesRef.current.get(id);
      if (b) {
        el.style.width = `${b.w}px`;
        el.style.height = `${b.h}px`;
        el.style.zIndex = String(b.zIndex);
        el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) scale(${b.sx}, ${b.sy})`;
      }
    } else {
      domRefs.current.delete(id);
    }
  }, []);

  const handlePointerDown = useCallback(
    (id: string, e: React.PointerEvent<HTMLDivElement>) => {
      // Allow interactive buttons inside card (e.g. folder file links) to handle clicks directly
      if ((e.target as HTMLElement).closest('button, a, input')) {
        return;
      }
      if (e.button !== 0) return;

      const stageEl = stageRef.current;
      const body = bodiesRef.current.get(id);
      if (!stageEl || !body) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      const stageRect = stageEl.getBoundingClientRect();
      const px = e.clientX - stageRect.left;
      const py = e.clientY - stageRect.top;

      dragRef.current = {
        id,
        pointerId: e.pointerId,
        startX: px,
        startY: py,
        pointerX: px,
        pointerY: py,
        offsetX: px - body.x,
        offsetY: py - body.y,
        isDragging: false,
      };
    },
    [stageRef]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      const stageEl = stageRef.current;
      if (!drag || !stageEl || e.pointerId !== drag.pointerId) return;

      const stageRect = stageEl.getBoundingClientRect();
      const px = e.clientX - stageRect.left;
      const py = e.clientY - stageRect.top;
      drag.pointerX = px;
      drag.pointerY = py;

      if (!drag.isDragging) {
        const dist = Math.hypot(px - drag.startX, py - drag.startY);
        if (dist >= 6) {
          drag.isDragging = true;
          setDraggingId(drag.id);
          const body = bodiesRef.current.get(drag.id);
          if (body) {
            body.zIndex = ++topZRef.current;
            // Subtle tactile grab jelly pop
            body.vsx += 0.045;
            body.vsy -= 0.035;
          }
        }
      }
    },
    [stageRef]
  );

  const handlePointerUp = useCallback((id: string, e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== id || e.pointerId !== drag.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDragging = drag.isDragging;
    dragRef.current = null;
    setDraggingId(null);

    const body = bodiesRef.current.get(id);
    if (!body) return;

    if (wasDragging) {
      // Soft release squish
      body.vsx -= 0.035;
      body.vsy += 0.035;
      return;
    }

    // Distinguish single click vs double click
    const now = performance.now();
    const last = lastClickRef.current;
    if (last && last.id === id && now - last.time < 290) {
      lastClickRef.current = null;
      onDoubleClickRef.current(id, {
        x: body.x,
        y: body.y,
        w: body.w,
        h: body.h,
      });
    } else {
      lastClickRef.current = { id, time: now };
      onSingleClickRef.current(id);
    }
  }, []);

  const triggerTidyArrange = useCallback(() => {
    tidyUntilRef.current = performance.now() + 920;
    for (const b of bodiesRef.current.values()) {
      b.vsx += 0.025;
      b.vsy -= 0.025;
    }
  }, []);

  const getBodyRect = useCallback((id: string): BodyRect | null => {
    const b = bodiesRef.current.get(id);
    if (!b) return null;
    return { x: b.x, y: b.y, w: b.w, h: b.h };
  }, []);

  const pulseItem = useCallback((id: string, keepClearRightPx = 0) => {
    const b = bodiesRef.current.get(id);
    if (!b) return;
    b.zIndex = ++topZRef.current;
    b.vsx += 0.085;
    b.vsy -= 0.075;
    b.vy -= 2.4;

    if (keepClearRightPx > 0) {
      const { w: stageW } = stageSizeRef.current;
      const safeMaxX = Math.max(STAGE_PADDING, stageW - keepClearRightPx - b.w - 28);
      if (b.x > safeMaxX) {
        b.vx += (safeMaxX - b.x) * 0.22;
      }
    }
  }, []);

  return {
    draggingId,
    registerCardRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    triggerTidyArrange,
    getBodyRect,
    pulseItem,
  };
}
