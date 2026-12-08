<script lang="ts">
    let { symbol = "+", onclick }: {
        symbol?: string;
        onclick?: (event: MouseEvent) => void;
    } = $props();

    let x = $state(0);
    let y = $state(0);
    let drag: {
        pointerX: number;
        pointerY: number;
        buttonX: number;
        buttonY: number;
    } | null = null;
    let movedDuringDrag = false;

    function startDrag(event: PointerEvent) {
        drag = {
            pointerX: event.clientX,
            pointerY: event.clientY,
            buttonX: x,
            buttonY: y
        };
        movedDuringDrag = false;
        (event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId);
    }

    function moveDrag(event: PointerEvent) {
        if (!drag) return;

        const deltaX = event.clientX - drag.pointerX;
        const deltaY = event.clientY - drag.pointerY;

        if (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4) {
            movedDuringDrag = true;}
        x = drag.buttonX + deltaX;
        y = drag.buttonY + deltaY;
    }
    
    function stopDrag() {
        drag = null;
    }

    function handleClick(event: MouseEvent) {
        if (movedDuringDrag) {
            event.preventDefault();
            movedDuringDrag = false;
            return;
        }

        onclick?.(event);
    }
</script>

<button
    onclick={handleClick}
    onpointerdown={startDrag}
    onpointermove={moveDrag}
    onpointerup={stopDrag}
    onpointercancel={stopDrag}
    style={`color: black; transform: translate(${x}px, ${y}px)`}>
    {symbol}
</button>

<style>
    button {
        touch-action: none;
        user-select: none;
        cursor: grab;
    }
    button:active {
        cursor: grabbing;
    }
</style>
