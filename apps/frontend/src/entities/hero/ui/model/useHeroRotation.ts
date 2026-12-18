import { useRef, useState } from "react";
import type { PointerEvent, KeyboardEvent } from "react";

type Drag = {
  id: number;
  x: number;
  y: number;
  angle: number;
  axis?: "horizontal" | "vertical";
};

const turn = Math.PI * 2;

export function useHeroRotation() {
  const [angle, setAngle] = useState(0);
  const drag = useRef<Drag | null>(null);
  const moved = useRef(false);

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    moved.current = false;
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      angle,
    };
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      moved.current = true;
      current.axis = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
    }
    if (current.axis === "horizontal") {
      const distance = Math.min(event.currentTarget.clientWidth, 420);
      if (distance) setAngle((current.angle + (dx * turn) / distance) % turn);
    }
  }

  function end(event: PointerEvent<HTMLButtonElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  function rotateByKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Home") setAngle(0);
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const step = event.key === "ArrowRight" ? turn / 12 : -turn / 12;
      setAngle((value) => (value + step) % turn);
    } else return;
    event.preventDefault();
  }

  return {
    angle,
    moved,
    turnRight: () => setAngle((value) => (value + turn / 12) % turn),
    handlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onKeyDown: rotateByKey,
    },
  };
}
