# Sudoku project state
- App ID: com.example.sudoku (unchanged). Local storage keys, offline WebView and activity retained; no network permission.
- Latest failed build (45864524549, Nov 26): Gradle evaluation line 3; legacy signing secrets were absent. Replaced ambiguous command-style DSL with explicit assignments, centralized signing in CI.
- Preview: version 1.1.<run+100>, debug signed, only safe for new/isolated installations. No original key rotation, no automatic production publication. Never uninstall an existing app just to install a preview.
- Production: manual workflow on main, requires all four original SUDOKU_* secrets, then shared certificate/update/release checks. There are no earlier published releases to compare against today; existing historical debug installs may not upgrade.
- Mandatory gates: shared pinned security scan, Node tests exercising the actual shipped generator/game/save functions, lint, signed APK verification, permission/size reports, Android API 35 install and Maestro gameplay/persistence/difficulty/daily flow, visual artifacts and checksum verification.
- All seven existing font binaries were checked for embedded copyright and OFL metadata; upstream license notices are bundled as app assets.
- Deployment evidence: pending the new CI run; review actual screen captures and reports before calling stable. Physical-device verification and existing old debug-key upgrade remain unverified.
