#!/usr/bin/env bash
# CI bootstraps the pinned Gradle 8.9 wrapper in the isolated runner.
set -euo pipefail
exec gradle "$@"
