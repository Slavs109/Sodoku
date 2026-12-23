# Dependency review
No new runtime Android or JavaScript dependencies. Existing Android Gradle plugin 8.7.3 and Gradle 8.9 are retained. Node's built-in test runner exercises the exact shipped game code. Shared CI and security workflows are pinned to reviewed commit 554ad7bd9abe105b88c56cc54e63cfaf8f8523bd. Existing bundled font binary provenance should be confirmed before production publishing.
