import kotlin.js.js

data class Workflow(val id: Int, val name: String, var enabled: Boolean)

fun main() {
    val document: dynamic = js("document")
    val workflows = MutableList(100) { Workflow(it + 1, "Workflow ${it + 1}", it % 2 == 0) }
    val root: dynamic = document.createElement("main")
    root.innerHTML = "<h1>AREA — Workflows</h1><button id='lang'>FR / EN</button><button id='error'>Network</button><p id='status'></p><input id='search' placeholder='Rechercher'><p id='count'></p><ul id='list'></ul>"
    document.body.appendChild(root)
    var french = true
    var failed = false
    val search: dynamic = root.querySelector("#search")
    fun render() {
        val visible = workflows.filter { it.name.lowercase().contains((search.value as String).lowercase()) }
        root.querySelector("#status").textContent = if (failed) if (french) "Erreur de chargement" else "Loading error" else ""
        root.querySelector("#count").textContent = "${visible.size} ${if (french) "résultats" else "results"}"
        val list: dynamic = root.querySelector("#list")
        list.innerHTML = visible.joinToString("") { "<li>${it.name} <button data-id='${it.id}'>${if (it.enabled) "ON" else "OFF"}</button></li>" }
        list.querySelectorAll("button").forEach { button: dynamic -> button.addEventListener("click", { val id = (button.getAttribute("data-id") as String).toInt(); workflows[id - 1].enabled = !workflows[id - 1].enabled; render() }) }
    }
    search.addEventListener("input", { render() })
    root.querySelector("#lang").addEventListener("click", { french = !french; search.placeholder = if (french) "Rechercher" else "Search"; render() })
    root.querySelector("#error").addEventListener("click", { failed = !failed; render() })
    render()
}
