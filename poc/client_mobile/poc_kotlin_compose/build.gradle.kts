plugins { kotlin("js") version "2.1.0" }
repositories { mavenCentral() }
kotlin {
    js(IR) {
        browser {
            commonWebpackConfig { outputFileName = "area-poc-kotlin-js.js" }
        }
        binaries.executable()
    }
    sourceSets { main { dependencies { implementation(kotlin("stdlib-js")) } } }
}
