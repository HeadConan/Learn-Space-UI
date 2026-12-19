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
  rotX: number;
  vRotX: number;
  rotY: number;
  vRotY: number;
  skewX: number;
  skewY: number;
  tremorAmp: number;
  tremorPhase: number;
  pressDepth: number;
  isPressed: boolean;
  hitNormX: number;
  hitNormY: number;
  isHovered: boolean;
  hoverAmt: number;
  jx: number;
  jy: number;
  targetJx: number;
  targetJy: number;
  stress: number;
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

const VIRTUAL_W = 1200;
const VIRTUAL_H = 600;
const STAGE_PADDING = 14;
const STAGE_TOP_PADDING = 18;
const COLLISION_GAP = 12;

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
  const movedIdsRef = useRef<Set<string>>(new Set());
  const lastClickRef = useRef<{ id: string; time: number } | null>(null);
  const reducedMotionRef = useRef<boolean>(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const onSingleClickRef = useRef(onSingleClick);
  const onDoubleClickRef = useRef(onDoubleClick);
  onSingleClickRef.current = onSingleClick;
  onDoubleClickRef.current = onDoubleClick;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Map the normalized 1200x600 mosaic seamlessly across the entire stage viewport
  const computeScaledLayout = useCallback(
    (item: OnboardingItem, stageW: number, stageH: number) => {
      const isDynamicSpawn =
        item.id.startsWith('spark-live-') || item.id.startsWith('pdf-frag-');

      if (isDynamicSpawn) {
        const w = clamp(Math.round(item.w), 160, Math.max(160, stageW - STAGE_PADDING * 2));
        const h = clamp(Math.round(item.h), 120, Math.max(120, stageH - STAGE_TOP_PADDING - STAGE_PADDING));
        const homeX = clamp(
          Math.round((item.homeX / VIRTUAL_W) * Math.max(400, stageW - STAGE_PADDING * 2) + STAGE_PADDING),
          STAGE_PADDING,
          Math.max(STAGE_PADDING, stageW - w - STAGE_PADDING)
        );
        const homeY = clamp(
          Math.round((item.homeY / VIRTUAL_H) * Math.max(300, stageH - STAGE_TOP_PADDING - STAGE_PADDING) + STAGE_TOP_PADDING),
          STAGE_TOP_PADDING,
          Math.max(STAGE_TOP_PADDING, stageH - h - STAGE_PADDING)
        );
        return { homeX, homeY, w, h };
      }

      const availW = Math.max(640, stageW - STAGE_PADDING * 2);
      const availH = Math.max(440, stageH - STAGE_TOP_PADDING - STAGE_PADDING);
      const halfGap = COLLISION_GAP / 2;

      const rawX0 = STAGE_PADDING + (item.homeX / VIRTUAL_W) * availW;
      const rawX1 = STAGE_PADDING + ((item.homeX + item.w) / VIRTUAL_W) * availW;
      const rawY0 = STAGE_TOP_PADDING + (item.homeY / VIRTUAL_H) * availH;
      const rawY1 = STAGE_TOP_PADDING + ((item.homeY + item.h) / VIRTUAL_H) * availH;

      const insetLeft = item.homeX <= 0 ? 0 : halfGap;
      const insetRight = item.homeX + item.w >= VIRTUAL_W ? 0 : halfGap;
      const insetTop = item.homeY <= 0 ? 0 : halfGap;
      const insetBottom = item.homeY + item.h >= VIRTUAL_H ? 0 : halfGap;

      const homeX = Math.round(rawX0 + insetLeft);
      const homeY = Math.round(rawY0 + insetTop);
      const w = Math.max(120, Math.round(rawX1 - insetRight) - homeX);
      const h = Math.max(96, Math.round(rawY1 - insetBottom) - homeY);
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
          rotX: 0,
          vRotX: 0,
          rotY: 0,
          vRotY: 0,
          skewX: 0,
          skewY: 0,
          tremorAmp: isSparkSpawn ? 0.036 : isPdfFragSpawn ? 0.024 : 0,
          tremorPhase: 0,
          pressDepth: 0,
          isPressed: false,
          hitNormX: 0,
          hitNormY: 0,
          isHovered: false,
          hoverAmt: 0,
          jx: 50,
          jy: 24,
          targetJx: 50,
          targetJy: 24,
          stress: isSparkSpawn || isPdfFragSpawn ? 0.65 : 0,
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
          if (!movedIdsRef.current.has(item.id)) {
            body.x = layout.homeX;
            body.y = layout.homeY;
            body.vx = 0;
            body.vy = 0;
          } else {
            body.x = clamp(body.x, STAGE_PADDING, Math.max(STAGE_PADDING, width - body.w - STAGE_PADDING));
            body.y = clamp(body.y, STAGE_TOP_PADDING, Math.max(STAGE_TOP_PADDING, height - body.h - STAGE_PADDING));
          }
        });
      }
    });

    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [items, stageRef, computeScaledLayout]);

  // Main 60fps Soft-Body Q-Elastic Jelly & Optical Shader Loop
  useEffect(() => {
    let rafId = 0;
    let lastNow = 0;

    const step = (now: number) => {
      const dtMs = lastNow ? clamp(now - lastNow, 4, 34) : 16.67;
      lastNow = now;
      const dt = dtMs / 16.667;
      const reduced = reducedMotionRef.current;

      const bodies = Array.from(bodiesRef.current.values());
      const { w: stageW, h: stageH } = stageSizeRef.current;
      const drag = dragRef.current;
      const isTidying = now < tidyUntilRef.current;

      // 1. Update drag & velocity integration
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
            b.vx += (b.homeX - b.x) * 0.14 * dt;
            b.vy += (b.homeY - b.y) * 0.14 * dt;
            b.vx *= Math.pow(0.72, dt);
            b.vy *= Math.pow(0.72, dt);
          } else {
            b.vx *= Math.pow(0.87, dt);
            b.vy *= Math.pow(0.87, dt);
          }
          if (Math.abs(b.vx) < 0.02) b.vx = 0;
          if (Math.abs(b.vy) < 0.02) b.vy = 0;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
      }

      // 2. Soft-body AABB repulsion & Q-elastic impact wave propagation (2 solver passes)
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

                    const squash = clamp(impulse * 0.015, 0.01, 0.082);
                    if (!aDragged) {
                      a.vsx -= squash * ratioA;
                      a.vsy += squash * ratioA * 0.92;
                      a.tremorAmp = clamp(Math.max(a.tremorAmp, squash * 0.42), 0, 0.036);
                      a.tremorPhase = 0;
                    }
                    if (!bDragged) {
                      b.vsx -= squash * ratioB;
                      b.vsy += squash * ratioB * 0.92;
                      b.tremorAmp = clamp(Math.max(b.tremorAmp, squash * 0.48), 0, 0.038);
                      b.tremorPhase = 0;
                    } else {
                      a.vsx -= squash * 0.72;
                      a.vsy += squash * 0.65;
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

                    const squash = clamp(impulse * 0.015, 0.01, 0.082);
                    if (!aDragged) {
                      a.vsy -= squash * ratioA;
                      a.vsx += squash * ratioA * 0.92;
                      a.tremorAmp = clamp(Math.max(a.tremorAmp, squash * 0.42), 0, 0.036);
                      a.tremorPhase = 0;
                    }
                    if (!bDragged) {
                      b.vsy -= squash * ratioB;
                      b.vsx += squash * ratioB * 0.92;
                      b.tremorAmp = clamp(Math.max(b.tremorAmp, squash * 0.48), 0, 0.038);
                      b.tremorPhase = 0;
                    } else {
                      a.vsy -= squash * 0.72;
                      a.vsx += squash * 0.65;
                    }
                  }
                }
              }
            }
          }
        }
      }

      // 3. Soft boundary bounce + Q-elastic press/tremor spring recovery + optical shader apply
      for (const b of bodies) {
        const minX = STAGE_PADDING;
        const maxX = Math.max(STAGE_PADDING, stageW - b.w - STAGE_PADDING);
        const minY = STAGE_TOP_PADDING;
        const maxY = Math.max(STAGE_TOP_PADDING, stageH - b.h - STAGE_PADDING);

        const isThisDragged = drag?.isDragging && drag.id === b.id;

        if (!isThisDragged) {
          if (b.x < minX) {
            const impact = minX - b.x;
            b.x = minX;
            if (b.vx < -0.8) {
              const s = clamp(Math.abs(b.vx) * 0.014, 0.01, 0.068);
              b.vsx -= s;
              b.vsy += s * 0.92;
              b.tremorAmp = clamp(Math.max(b.tremorAmp, s * 0.45), 0, 0.036);
              b.tremorPhase = 0;
            }
            b.vx = Math.abs(b.vx) * 0.48 + impact * 0.15;
          } else if (b.x > maxX) {
            const impact = b.x - maxX;
            b.x = maxX;
            if (b.vx > 0.8) {
              const s = clamp(Math.abs(b.vx) * 0.014, 0.01, 0.068);
              b.vsx -= s;
              b.vsy += s * 0.92;
              b.tremorAmp = clamp(Math.max(b.tremorAmp, s * 0.45), 0, 0.036);
              b.tremorPhase = 0;
            }
            b.vx = -Math.abs(b.vx) * 0.48 - impact * 0.15;
          }

          if (b.y < minY) {
            const impact = minY - b.y;
            b.y = minY;
            if (b.vy < -0.8) {
              const s = clamp(Math.abs(b.vy) * 0.014, 0.01, 0.068);
              b.vsy -= s;
              b.vsx += s * 0.92;
              b.tremorAmp = clamp(Math.max(b.tremorAmp, s * 0.45), 0, 0.036);
              b.tremorPhase = 0;
            }
            b.vy = Math.abs(b.vy) * 0.48 + impact * 0.15;
          } else if (b.y > maxY) {
            const impact = b.y - maxY;
            b.y = maxY;
            if (b.vy > 0.8) {
              const s = clamp(Math.abs(b.vy) * 0.014, 0.01, 0.068);
              b.vsy -= s;
              b.vsx += s * 0.92;
              b.tremorAmp = clamp(Math.max(b.tremorAmp, s * 0.45), 0, 0.036);
              b.tremorPhase = 0;
            }
            b.vy = -Math.abs(b.vy) * 0.48 - impact * 0.15;
          }
        }

        // Press-in depth interpolation
        const targetPress = b.isPressed && !isThisDragged ? 1 : 0;
        b.pressDepth += (targetPress - b.pressDepth) * (1 - Math.pow(0.58, dt));

        // Macro squash-and-stretch spring coupled with press indentation
        const targetS = isThisDragged
          ? 1.028
          : b.isPressed
            ? 0.958
            : b.isHovered
              ? 1.008
              : 1.0;

        b.vsx += (targetS - b.sx) * 0.25 * dt;
        b.vsx *= Math.pow(0.73, dt);
        b.sx = clamp(b.sx + b.vsx * dt, 0.86, 1.16);

        b.vsy += (targetS - b.sy) * 0.25 * dt;
        b.vsy *= Math.pow(0.73, dt);
        b.sy = clamp(b.sy + b.vsy * dt, 0.86, 1.16);

        // High-frequency (~14Hz) Q-elastic pudding micro-tremor harmonic mode
        if (!reduced && b.tremorAmp > 0.00025) {
          b.tremorPhase += 0.9 * dt;
          b.tremorAmp *= Math.pow(0.845, dt);
        } else {
          b.tremorAmp = 0;
        }
        const qWave = reduced ? 0 : Math.sin(b.tremorPhase) * b.tremorAmp;
        const renderSx = b.sx + qWave;
        const renderSy = b.sy - qWave * 0.92;

        // 3D directional finger-press & hover tilt (perspective(900px))
        const targetRotX = reduced
          ? 0
          : b.isPressed && !isThisDragged
            ? -b.hitNormY * 5.4
            : isThisDragged
              ? clamp(b.vy * 0.28, -4.5, 4.5)
              : b.isHovered
                ? -b.hitNormY * 2.4
                : 0;
        const targetRotY = reduced
          ? 0
          : b.isPressed && !isThisDragged
            ? b.hitNormX * 5.4
            : isThisDragged
              ? clamp(-b.vx * 0.28, -4.5, 4.5)
              : b.isHovered
                ? b.hitNormX * 2.4
                : 0;

        b.vRotX += (targetRotX - b.rotX) * 0.24 * dt;
        b.vRotX *= Math.pow(0.72, dt);
        b.rotX += b.vRotX * dt;

        b.vRotY += (targetRotY - b.rotY) * 0.24 * dt;
        b.vRotY *= Math.pow(0.72, dt);
        b.rotY += b.vRotY * dt;

        // Momentum tilt & velocity-coupled shear
        const targetAngle = reduced
          ? 0
          : isThisDragged
            ? clamp(b.vx * 0.34, -3.8, 3.8)
            : clamp(b.vx * 0.14, -2.0, 2.0);
        b.vAngle += (targetAngle - b.angle) * 0.22 * dt;
        b.vAngle *= Math.pow(0.74, dt);
        b.angle += b.vAngle * dt;

        const targetSkewX = reduced ? 0 : clamp(-b.vx * 0.14, -2.4, 2.4);
        const targetSkewY = reduced ? 0 : clamp(b.vy * 0.08, -1.6, 1.6);
        b.skewX += (targetSkewX - b.skewX) * (1 - Math.pow(0.72, dt));
        b.skewY += (targetSkewY - b.skewY) * (1 - Math.pow(0.72, dt));

        // Cursor-tracking optical light & chromatic dispersion stress variables
        const lightFollow = 1 - Math.pow(0.72, dt);
        b.hoverAmt += ((b.isHovered || isThisDragged ? 1 : 0) - b.hoverAmt) * lightFollow;
        b.jx += (b.targetJx - b.jx) * lightFollow;
        b.jy += (b.targetJy - b.jy) * lightFollow;

        const speedMag = Math.hypot(b.vx, b.vy);
        const targetStress = clamp(
          b.pressDepth * 0.72 + b.tremorAmp * 14 + speedMag * 0.045 + b.hoverAmt * 0.15,
          0,
          1
        );
        b.stress += (targetStress - b.stress) * (1 - Math.pow(0.76, dt));
        const lightAngle = Math.atan2(b.jy - 50, b.jx - 50) * (180 / Math.PI) + 135;
        const px = b.isHovered || b.isPressed || isThisDragged ? b.hitNormX : clamp(b.vx * 0.06, -0.6, 0.6);
        const py = b.isHovered || b.isPressed || isThisDragged ? b.hitNormY : clamp(b.vy * 0.06, -0.6, 0.6);

        const el = domRefs.current.get(b.id);
        if (el) {
          el.style.width = `${b.w}px`;
          el.style.height = `${b.h}px`;
          el.style.zIndex = String(b.zIndex);
          if (reduced) {
            el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) scale(${b.sx.toFixed(4)}, ${b.sy.toFixed(4)})`;
          } else {
            el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) perspective(920px) rotate(${b.angle.toFixed(2)}deg) rotateX(${b.rotX.toFixed(2)}deg) rotateY(${b.rotY.toFixed(2)}deg) skew(${b.skewX.toFixed(2)}deg, ${b.skewY.toFixed(2)}deg) scale(${renderSx.toFixed(4)}, ${renderSy.toFixed(4)})`;
          }
          el.style.setProperty('--jx', `${b.jx.toFixed(1)}%`);
          el.style.setProperty('--jy', `${b.jy.toFixed(1)}%`);
          el.style.setProperty('--j-hover', b.hoverAmt.toFixed(3));
          el.style.setProperty('--j-press', b.pressDepth.toFixed(3));
          el.style.setProperty('--j-stress', b.stress.toFixed(3));
          el.style.setProperty('--j-angle', `${lightAngle.toFixed(1)}deg`);
          el.style.setProperty('--j-px', px.toFixed(3));
          el.style.setProperty('--j-py', py.toFixed(3));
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

  const updateBodyPointerLocal = useCallback((body: PhysicsBody, clientX: number, clientY: number) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const stageRect = stageEl.getBoundingClientRect();
    const localX = clientX - stageRect.left - body.x;
    const localY = clientY - stageRect.top - body.y;
    const nx = clamp(localX / Math.max(1, body.w), 0, 1);
    const ny = clamp(localY / Math.max(1, body.h), 0, 1);
    body.targetJx = nx * 100;
    body.targetJy = ny * 100;
    body.hitNormX = nx * 2 - 1;
    body.hitNormY = ny * 2 - 1;
  }, [stageRef]);

  const handlePointerEnter = useCallback(
    (id: string, e: React.PointerEvent<HTMLDivElement>) => {
      const body = bodiesRef.current.get(id);
      if (!body) return;
      body.isHovered = true;
      updateBodyPointerLocal(body, e.clientX, e.clientY);
    },
    [updateBodyPointerLocal]
  );

  const handlePointerLeave = useCallback((id: string) => {
    const body = bodiesRef.current.get(id);
    if (!body) return;
    body.isHovered = false;
    body.isPressed = false;
    body.hitNormX = 0;
    body.hitNormY = 0;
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

      // Press-in indentation + local hit tilt immediately on down
      body.isPressed = true;
      body.isHovered = true;
      updateBodyPointerLocal(body, e.clientX, e.clientY);
      body.vsx -= 0.022;
      body.vsy -= 0.022;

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
    [stageRef, updateBodyPointerLocal]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, hoveredId?: string) => {
      const drag = dragRef.current;
      const stageEl = stageRef.current;
      if (!stageEl) return;

      // Even when not dragging, update cursor-tracking light vector on hovered card
      if ((!drag || !drag.isDragging) && hoveredId) {
        const hoverBody = bodiesRef.current.get(hoveredId);
        if (hoverBody) {
          hoverBody.isHovered = true;
          updateBodyPointerLocal(hoverBody, e.clientX, e.clientY);
        }
      }

      if (!drag || e.pointerId !== drag.pointerId) return;

      const stageRect = stageEl.getBoundingClientRect();
      const px = e.clientX - stageRect.left;
      const py = e.clientY - stageRect.top;
      drag.pointerX = px;
      drag.pointerY = py;

      const body = bodiesRef.current.get(drag.id);
      if (body) {
        updateBodyPointerLocal(body, e.clientX, e.clientY);
      }

      if (!drag.isDragging) {
        const dist = Math.hypot(px - drag.startX, py - drag.startY);
        if (dist >= 6) {
          drag.isDragging = true;
          movedIdsRef.current.add(drag.id);
          setDraggingId(drag.id);
          if (body) {
            body.isPressed = false;
            body.zIndex = ++topZRef.current;
            // Crisp tactile grab jelly pop
            body.vsx += 0.055;
            body.vsy -= 0.042;
            body.tremorAmp = 0.024;
            body.tremorPhase = 0;
          }
        }
      }
    },
    [stageRef, updateBodyPointerLocal]
  );

  const handlePointerUp = useCallback((id: string, e: React.PointerEvent<HTMLDivElement>) => {
    const body = bodiesRef.current.get(id);
    if (body) {
      body.isPressed = false;
    }

    const drag = dragRef.current;
    if (!drag || drag.id !== id || e.pointerId !== drag.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const wasDragging = drag.isDragging;
    dragRef.current = null;
    setDraggingId(null);

    if (!body) return;

    // Trigger signature Q-elastic release micro-tremor on both tap release and drag release
    if (wasDragging) {
      body.vsx -= 0.046;
      body.vsy += 0.046;
      body.tremorAmp = 0.034;
      body.tremorPhase = 0;
      return;
    }

    body.vsx += 0.038;
    body.vsy -= 0.032;
    body.tremorAmp = 0.028;
    body.tremorPhase = 0;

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
    movedIdsRef.current.clear();
    tidyUntilRef.current = performance.now() + 920;
    for (const b of bodiesRef.current.values()) {
      b.vsx += 0.032;
      b.vsy -= 0.032;
      b.tremorAmp = 0.022;
      b.tremorPhase = 0;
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
    b.vsx += 0.092;
    b.vsy -= 0.082;
    b.vy -= 2.4;
    b.tremorAmp = 0.038;
    b.tremorPhase = 0;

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
    handlePointerEnter,
    handlePointerLeave,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    triggerTidyArrange,
    getBodyRect,
    pulseItem,
  };
}
