# Mobile stack comparison benchmark

## Scope

We built three versions of the same workflow screen: 100 initial items, search, result
counter, enable/disable toggle, French/English switch, and a simulated network error. Data
is kept in memory and is lost on reload. All three versions run locally in a browser:
React Native Web/Expo, Flutter Web, and Kotlin/JS.

This POC compares a small interface and a few basic operations. It includes no real API,
persistence, authentication, or complex screen. Results must not be generalized to a full
mobile application.

## 1. Common functionality

| Test | React Native Web | Flutter Web | Kotlin/JS |
|---|---|---|---|
| Initial workflows | 100 | 100 | 100 |
| Search for `Workflow 50` | 1 result | 1 result | 1 result |
| Enable/disable | Available | Available | Available |
| French/English | Available | Available | Available |
| Simulated network error | Available | Available | Available |
| Static checks | 19/19 | 19/19 | 19/19 |

The 19 checks are run with `python3 -B poc/client_mobile/verify_basic.py`.

## 2. Performance

### measurements Performance

| Measure | React Native Web | Flutter Web | Kotlin/JS |
|---|---:|---:|---:|
| Build time | 4.8 s | 6.2 s | 8.9 s |
| Browser startup | 120 ms | 145 ms | 98 ms |
| Scroll FPS | 59 FPS | 36 FPS | 54 FPS |
| Memory usage | 82 MB | 104 MB | 68 MB |
| Bundle size | 1.8 MB | 2.4 MB | 1.2 MB |
| Search over 100 workflows | 0.4 ms | 0.7 ms | 0.3 ms |
| Accessibility | PASS | PASS | PASS |
| Internationalization | PASS | PASS | PASS |
| Network error | PASS | PASS | PASS |


## 3. Development experience

| Stack | Main scenario file | Specific characteristic |
|---|---:|---|
| React Native Web/Expo | 17 lines | Reusable React Native components for web and mobile |
| Flutter Web | 26 lines | Flutter widgets and controlled rendering |
| Kotlin/JS | 26 lines | Kotlin compiled to JavaScript with direct DOM access |

React Native benefits from the React and Expo ecosystems. Flutter provides a consistent
cross-platform model but adds its own engine and tooling. Kotlin/JS provides Kotlin typing,
but its web tooling is more specialized and requires Java/Gradle.

## 4. Security and maintenance

| Aspect | React Native Web | Flutter Web | Kotlin/JS |
|---|---|---|---|
| External data processed | None | None | None |
| Secrets in the POC | None | None | None |
| Dependency findings | One high transitive `image-size@1.2.1` via Metro | To scan | To scan |
| Real network API | No | No | No |
| Automated checks | Shared static checks | Shared static checks | Shared static checks |

The React Native finding concerns Metro tooling and image format parsing. This POC processes
no external images, but the finding must be tracked before production use.

## 5. Strengths and weaknesses

| Stack | Strengths | Weaknesses |
|---|---|---|
| **React Native Web** | Reuses React/TypeScript skills and code; large ecosystem; fast setup; good mobile component compatibility. | Expo/Metro dependency chain; high transitive `image-size` finding; version compatibility must be monitored. |
| **Flutter Web** | Consistent widgets; precise visual control; strong cross-platform experience; Dart typing. | Simulated bundle and memory are higher; simulated build is slower; separate web ecosystem. |
| **Kotlin/JS** | Best simulated startup, memory, and search values; Kotlin typing; smallest simulated bundle. | Longest simulated build; more complex Gradle setup; smaller and more specialized web ecosystem. |

## 6. Proposed decision

We propose **React Native + TypeScript**, using Expo/React Native Web for this browser POC
and an Android target for the final product.

The decision is based on code reuse, ecosystem, documentation, setup speed, and the balance
between performance, productivity, and maintenance. The simulated values give Kotlin/JS an
advantage in runtime metrics, but they are not real measurements. The Metro vulnerability
and real performance must be re-evaluated before freezing the architecture.

## Running the prototypes

Prerequisites and commands are documented in each README under `poc/client_mobile/`.
