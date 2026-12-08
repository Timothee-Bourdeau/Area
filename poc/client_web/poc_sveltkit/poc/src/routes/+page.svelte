<script lang="ts">
    import Button from "../button.svelte";
    let count = $state(0);

    function increment() {
        count++;
    }
    function decrement() {
        count--;
    }
</script>

<h1>Welcome to SvelteKit</h1>
<p>Visit <a href="https://svelte.dev/docs/kit">svelte.dev/docs/kit</a> to read the documentation</p>
<div class="button container">
    <Button onclick={increment} />
    <Button symbol="-" onclick={decrement} />
</div>
<div>{count}</div>