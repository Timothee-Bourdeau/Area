import { useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { getNodeDimensions } from './node-layout';
import type { NodeType } from './node-layout';
import './node.css';

export type { NodeType } from './node-layout';

type NodeProps = {
  id: number;
  type: NodeType;
  label: string;
  position: { x: number; y: number };
  selected?: boolean;
  connectionPending?: boolean;
  connectedOutputs?: number[];
  onPositionChange: (position: { x: number; y: number }) => void;
  onSelect: (nodeId: number) => void;
  onConnectionStart: (nodeId: number, outputIndex: number) => void;
  onConnectionEnd: (nodeId: number) => void;
};

type DragStart = {
  pointerX: number;
  pointerY: number;
  x: number;
  y: number;
};

const labels: Record<NodeType, string> = {
  action: 'Action',
  conditional: 'Condition',
  reaction: 'Reaction',
};

function Node({
  id,
  type,
  label,
  position,
  selected = false,
  connectionPending = false,
  connectedOutputs = [],
  onPositionChange,
  onSelect,
  onConnectionStart,
  onConnectionEnd,
}: NodeProps) {
  const drag = useRef<DragStart | null>(null);
  const moved = useRef(false);

  const { outputs, height, width } = getNodeDimensions(type);

  const nodeStyle = {
    '--node-height': `${height}px`,
    width: `${width}px`,
    transform: `translate(${position.x}px, ${position.y}px)`,
  } as CSSProperties;

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    drag.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x: position.x,
      y: position.y,
    };
    moved.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const dragStart = drag.current;
    if (!dragStart) return;

    const x = dragStart.x + event.clientX - dragStart.pointerX;
    const y = dragStart.y + event.clientY - dragStart.pointerY;

    if (Math.abs(x - dragStart.x) > 4 || Math.abs(y - dragStart.y) > 4) {
      moved.current = true;
    }

    onPositionChange({ x, y });
  }

  function stopDrag() {
    drag.current = null;
  }

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    if (moved.current) {
      event.preventDefault();
      moved.current = false;
      return;
    }

    onSelect(id);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(id);
    }
  }

  const hasInput = type !== 'action';

  return (
    <div
      className={`node node--${type}${selected ? ' is-selected' : ''}`}
      style={nodeStyle}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="group"
      tabIndex={0}
      aria-label={`${label} — ${labels[type]} node`}
    >
      {hasInput && (
        <button
          className="node__port node__port--input"
          type="button"
          aria-label={`Connecter à l'entrée de ${labels[type]}`}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onConnectionEnd(id);
          }}
        />
      )}

      <div className="node__content">
        <span className="node__symbol" aria-hidden="true">
          {type === 'action' ? 'A' : type === 'conditional' ? '?' : 'R'}
        </span>
        <span className="node__label">{label}</span>
      </div>

      {outputs > 0 && (
        <div className="node__outputs">
          {Array.from({ length: outputs }, (_, index) => (
            <button
              className={`node__port node__port--output${connectionPending ? ' is-pending' : ''}`}
              type="button"
              key={index}
              aria-label={
                type === 'conditional'
                  ? `Connecter la branche ${index === 0 ? 'vraie' : 'fausse'}`
                  : `Connecter la sortie de ${labels[type]}`
              }
              disabled={connectedOutputs.includes(index)}
              title={connectedOutputs.includes(index) ? 'Sortie déjà connectée' : undefined}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onConnectionStart(id, index);
              }}
            >
              {type === 'conditional' && (
                <span className="node__branch-label">{index === 0 ? 'Vrai' : 'Faux'}</span>
              )}
            </button>
          ))}
        </div>
      )}

    </div>
  );
}

export default Node;
