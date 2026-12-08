import kotlin.js.js

fun main() {
    val document: dynamic = js("document")
    val root: dynamic = document.createElement("main")
    root.innerHTML = """
        <h1>AREA — POC Kotlin</h1>
        <p>Interaction minimale : cliquez sur le bouton.</p>
        <button id="buttonA" type="button">Cliquer</button>
        <p id="counter" aria-live="polite">Clics : 0</p>
    """.trimIndent()
    document.body.appendChild(root)

    var clicks = 0
    val button: dynamic = root.querySelector("#buttonA")
    val counter: dynamic = root.querySelector("#counter")

    button.addEventListener("click", {
        clicks += 1
        counter.textContent = "Clics : $clicks"
    })
}
