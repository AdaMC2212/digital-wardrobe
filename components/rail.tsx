"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { getItem, imageUrl } from "@/lib/closet";
import { layeredSleeves, measure, tuckClip } from "@/lib/layout";
import { Sleeves } from "./stage";

const STEP = 74;
const REACH = 11;
/** Height the hanger hook adds above each piece, in pixels. */
const HOOK = 29;

type Props = {
  ids: string[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** Pixels per centimetre. */
  unit: number;
  className?: string;
  /** Distance from the top of the room to the hangers, in pixels. */
  offset?: number;
  z?: number;
  hooks?: boolean;
  tucked?: boolean;
  under?: string;
  /** Height in centimetres from the hangers to the surface shoes stand on. */
  floor?: number;
};

/**
 * Clothes on a rail. Items hang edge-on and turn to face you as they reach the middle.
 * A real scroller sits on top, so swiping keeps the phone's own momentum and snapping.
 */
export function Rail({ ids, value, onChange, label, unit, className = "", offset = 0, z = 1, hooks = false, tucked = false, under, floor }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const index = Math.max(0, ids.indexOf(value));
  const live = useRef({ ids, value, onChange });
  live.current = { ids, value, onChange };

  const spread = useCallback((distance: number) => {
    const width = view.current?.clientWidth ?? 390;
    const away = Math.abs(distance);
    const near = Math.min(away, 1);
    const open = Math.min(width * 0.36, 48 * unit);
    const gap = Math.min(width * 0.07, 34);
    return Math.sign(distance) * (open * (1 - (1 - near) ** 2) + Math.max(away - 1, 0) * gap);
  }, [unit]);

  const draw = useCallback(() => {
    frame.current = 0;
    if (!scroller.current || !view.current) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = scroller.current.scrollLeft / STEP;
    [...view.current.children].forEach((child, i) => {
      const element = child as HTMLElement;
      const distance = i - at;
      const away = Math.abs(distance);
      element.hidden = away > REACH;
      if (away > REACH) return;
      const turn = still ? 0 : -Math.sign(distance) * Math.min(away, 1) * 64;
      element.style.transform = `translateX(calc(-50% + ${spread(distance).toFixed(1)}px)) perspective(${Math.round(310 * unit)}px) rotateY(${turn.toFixed(1)}deg)`;
      element.toggleAttribute("data-near", away < 0.7);
      element.style.zIndex = String(100 - Math.round(away * 4));
      element.style.opacity = still ? String(Math.max(0, 1 - away * 0.75)) : "";
    });
    const nearest = live.current.ids[Math.round(at)];
    if (nearest && nearest !== live.current.value) live.current.onChange(nearest);
  }, [spread, unit]);

  const queue = useCallback(() => {
    frame.current ||= requestAnimationFrame(draw);
  }, [draw]);

  const go = useCallback((to: number, smooth = true) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.current?.scrollTo({ left: Math.max(0, Math.min(ids.length - 1, to)) * STEP, behavior: smooth && !still ? "smooth" : "instant" });
  }, [ids.length]);

  // A new list of clothes: jump to the chosen one without animating past the rest.
  const list = ids.join();
  useLayoutEffect(() => {
    go(Math.max(0, live.current.ids.indexOf(live.current.value)), false);
    draw();
  }, [list, draw, go]);

  // The chosen item changed from outside, such as by a shuffle.
  useEffect(() => {
    const at = (scroller.current?.scrollLeft ?? 0) / STEP;
    if (Math.round(at) !== index) go(index);
  }, [index, go]);

  useEffect(() => {
    const observer = new ResizeObserver(queue);
    if (view.current) observer.observe(view.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [queue]);

  const onKeyDown = (event: KeyboardEvent) => {
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: ids.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(to);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { x: event.clientX, left: scroller.current!.scrollLeft, moved: false };
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag.current) return;
    const by = event.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(by) < 5) return;
    if (!drag.current.moved) {
      drag.current.moved = true;
      scroller.current!.setPointerCapture(event.pointerId);
      scroller.current!.style.scrollSnapType = "none";
    }
    scroller.current!.scrollLeft = drag.current.left - by * 1.4;
  };
  const onPointerUp = () => {
    if (drag.current?.moved) {
      const element = scroller.current!;
      const release = () => (element.style.scrollSnapType = "");
      go(Math.round(element.scrollLeft / STEP));
      element.addEventListener("scrollend", release, { once: true });
      setTimeout(release, 700);
    }
    setTimeout(() => (drag.current = null));
  };

  const onClick = (event: MouseEvent) => {
    if (drag.current?.moved) return;
    const box = scroller.current!.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    let best = index;
    for (let i = 0; i < ids.length; i++) if (Math.abs(spread(i - index) - x) < Math.abs(spread(best - index) - x)) best = i;
    if (best !== index) go(best);
  };

  const item = getItem(value);
  return (
    <>
      <div ref={view} className={`rail-view ${className}`} style={{ zIndex: z, transform: `translateY(${offset}px)` }} aria-hidden="true">
        {ids.map((id, i) => {
          const size = measure(id);
          const stands = floor !== undefined && getItem(id)?.type === "shoes";
          return (
            <div key={id} className="hung" style={{ width: size.width * unit, paddingTop: stands ? (floor - size.height) * unit + (hooks ? HOOK : 0) : undefined }}>
              {hooks && !stands && <Hook />}
              {under && Math.abs(i - index) <= 1 && <Sleeves pair={layeredSleeves(id, under)} eager />}
              <img
                src={imageUrl(id, "lg")}
                alt=""
                width={Math.round(size.width * unit)}
                height={Math.round(size.height * unit)}
                loading={Math.abs(i - index) < 6 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                style={{ clipPath: tucked && id === value ? tuckClip(id) : undefined }}
              />
            </div>
          );
        })}
      </div>
      <div
        ref={scroller}
        className={`rail-scroll ${className}`}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={ids.length}
        aria-valuenow={index + 1}
        aria-valuetext={item ? `${item.name}, ${item.colour}` : undefined}
        onScroll={queue}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={onClick}
      >
        <div className="rail-track" style={{ width: `calc(100% + ${(ids.length - 1) * STEP}px)` }}>
          {ids.map((id, i) => (
            <i key={id} style={{ left: `calc(${i * STEP}px)` }} />
          ))}
        </div>
      </div>
    </>
  );
}

function Hook() {
  return (
    <svg className="hook" viewBox="0 0 40 34" aria-hidden="true">
      <path d="M20 22v-5c0-3 5-3.500 5-8a5 5 0 0 0-10 0M2 33l18-11 18 11" />
    </svg>
  );
}
