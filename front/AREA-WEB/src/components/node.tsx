import { useRef, useState } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

type NodeProps = {
  symbol?: string;
  onClick?: () => void;
};

type DragStart = {
  pointerX: number;
  pointerY: number;
  x: number;
  y: number;
};

function Node({ symbol = '+', onClick }: NodeProps) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const drag = useRef<DragStart | null>(null);
  const moved = useRef(false);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: position.x,
      y: position.y,
    };
    moved.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const dragStart = drag.current;
    if (!dragStart) return;

    const x = dragStart.x + event.clientX - dragStart.pointerX;
    const y = dragStart.y + event.clientY - dragStart.pointerY;

    if (Math.abs(x - dragStart.x) > 4 || Math.abs(y - dragStart.y) > 4) {
      moved.current = true;
    }

    setPosition({ x, y });
  }

  function stopDrag() {
    drag.current = null;
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (moved.current) {
      event.preventDefault();
      moved.current = false;
      return;
    }

    onClick?.();
  }

  return (
    <button
      type="button"
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClick={handleClick}
    >
      {symbol}
    </button>
  );
}

export default Node;
