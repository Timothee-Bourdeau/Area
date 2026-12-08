import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-node',
  templateUrl: './node.html'
})
export class NodeComponent {
  readonly label = input('+');
  readonly pressed = output<void>();
  protected readonly position = signal({ x: 0, y: 0 });

  private dragStart: {
    pointerX: number;
    pointerY: number;
    x: number;
    y: number;
  } | null = null;
  private moved = false;

  protected startDrag(event: PointerEvent): void {
    const { x, y } = this.position();
    this.dragStart = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      x,
      y
    };
    this.moved = false;
    (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
  }

  protected moveDrag(event: PointerEvent): void {
    if (!this.dragStart) return;

    const x = this.dragStart.x + event.clientX - this.dragStart.pointerX;
    const y = this.dragStart.y + event.clientY - this.dragStart.pointerY;

    if (Math.abs(x - this.dragStart.x) > 4 || Math.abs(y - this.dragStart.y) > 4) {
      this.moved = true;
    }

    this.position.set({ x, y });
  }

  protected stopDrag(): void {
    this.dragStart = null;
  }

  protected handleClick(event: MouseEvent): void {
    if (this.moved) {
      event.preventDefault();
      this.moved = false;
      return;
    }

    this.pressed.emit();
  }
}
