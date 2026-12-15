# Dependencies in a Gradle project (Android and JVM)

The repo's validation supplies the gate commands (usually `./gradlew build`, or for Android `./gradlew lint test assembleRelease`). Always use the wrapper (`./gradlew`) from the build's root, the folder with `settings.gradle(.kts)`: it is the Gradle that ships. A unit is one Gradle build (a multi-module build is one unit, an included build another). Versions live in one or more of: `gradle/libs.versions.toml` (a version catalog), `build.gradle(.kts)`, `buildSrc`, `gradle.properties`. Read all of them before judging a version "unpinned".

## Survey

- Outdated: `./gradlew dependencyUpdates` when the repo applies the `com.github.ben-manes.versions` plugin; otherwise
  read each version in the catalog against Maven Central, Google Maven (`androidx.*`, AGP, Play services) and
  the Gradle Plugin Portal. Don't add the plugin to a repo only to survey it; read the registries instead.
- Advisories: a repo that has `gradle.lockfile` can be scanned for exactly what's locked
  (`osv-scanner scan source -L gradle.lockfile`). Without lockfiles, use the scanner the repo already runs
  (OWASP `dependencyCheckAnalyze`, a CI scan, GitHub's dependency graph via `gh api repos/{owner}/{repo}/dependabot/alerts`), and say
  the result covers declared versions, not the resolved graph.
- Resolution: `./gradlew dependencies --configuration releaseRuntimeClasspath` (Android) or `runtimeClasspath`
  (JVM) is what ships; `./gradlew dependencyInsight --dependency <name> --configuration <that>` says which
  declaration or constraint chose a version. Test and build classpaths are lower reach.
- The build itself: the Gradle wrapper version (`gradle/wrapper/gradle-wrapper.properties`), AGP, Kotlin, the JDK
  the build and CI use. Each is a unit-level finding, not a library row.
- Changelogs: the library's repository releases; for AndroidX, the release notes page of its artifact group.

## Update

- Edit the version where it lives: the `[versions]` entry of the catalog when the catalog has one, so every use moves
  together. A literal in a build file moves where it is; don't move it into a new catalog in a bump.
- **Families move together**: AGP with Gradle and the JDK; Kotlin with KSP and the Compose compiler plugin;
  `androidx.compose` BOM with its artifacts; Firebase and Play services BOMs. Check the compatibility table of the
  tool (AGP's required Gradle and JDK, KSP's Kotlin prefix) before choosing the target.
- **Wrapper**: `./gradlew wrapper --gradle-version <v>` (run twice so the wrapper jar updates too). If
  `distributionSha256Sum` is set, update it from the checksum Gradle publishes for that release.
- **Transitive** fix its parent hasn't adopted: a constraint in the module that ships it,
  `dependencies { constraints { implementation("g:a:<fixed>") { because("<advisory id>") } } }`, which only
  raises the version. `resolutionStrategy.force` can also downgrade and override across a major, so it needs
  policy.md's **Overrides** proof. Name the parent in the PR and add a hold.
- **Lockfiles and verification**, where the repo uses them: re-lock with `./gradlew dependencies --write-locks`
  (add `--update-locks <group:name>` to move one module) and commit `gradle.lockfile`; refresh
  `gradle/verification-metadata.xml` with `./gradlew --write-verification-metadata sha256 help`, and read its diff:
  new entries should be only for what moved. A repo with neither is not pinned: dynamic versions (`1.+`,
  `latest.release`, ranges) and `-SNAPSHOT` are findings; propose exact versions, never introduce either.
- Android `minSdk`, `targetSdk` and `compileSdk` are product decisions, not dependency bumps: a library that
  raises its required `compileSdk` or `minSdk` is a planning issue.

## Validate

- The repo's checks through the wrapper, on the JDK CI uses: `./gradlew build` (JVM), or `./gradlew lint test assembleRelease` (Android; add `connectedCheck` only where a device is available). A minified release build can fail where debug passes: R8 and ProGuard rules for a library are part of its upgrade, so build the release variant.
- `./gradlew dependencies --write-locks` leaves a clean `git diff gradle.lockfile` apart from what you moved.
- `./gradlew dependencyInsight` on a transitive fix shows the fixed version selected.
- Rescan on the branch with the survey's scanner.
