# Benchmark and reuse review

Official product reference pages consulted; no extraction/copying of proprietary game assets or source. Product features are benchmarks, not claims about direct frame-rate comparisons.

| Reference | Inspiration | Candidate acceptance |
|---|---|---|
| [Brainium Sudoku](https://brainium.com/games/sudoku/) | learning-centered hints and clean board | deduction explanation includes why, cells, and next move |
| [Easybrain Sudoku](https://easybrain.com/sudoku) | immediate input, mistake and note controls | direct cell/number input, notes, mistake preference, undo/redo |
| [Conceptis Sudoku](https://www.conceptispuzzles.com/index.aspx?src=article&uri=mobile%2F100004) | correct logic and puzzle variants | one independently demonstrated solution for every generated puzzle; variant-specific rules |
| [Cracking The Cryptic](https://www.crackingthecryptic.com/apps) | thoughtful curated puzzles/hints | meaningful named human-solving strategies, no blank-count difficulty |
| [MobilityWare Sudoku](https://www.mobilityware.com/sudoku/) | readable controls and casual accessibility | explicit contrast/reduced motion, portrait/landscape, useful haptics/audio alternatives |

Reuse audit: main existing embedded engine tied difficulty to blank count, lacked duplicate-clue complete validity; puzzle-arcade generalized bitmask MRV solver is suitable source for adaptation but lacked human-strategy grading. Independently implemented original standalone UMD engine using studio algorithms, exact solver + named deductions and seed-based generation, no runtime package dependencies. Future variants can adapt existing Arcade 4/6/16/Samurai/Killer solver; independently test constraints before activation. Candidates researched: robatron/sudoku.js MIT (classic exact/backtracking); pocketjoso/sudokuJS (step logic, audit license before use); komeilmehranfar/sudoku-core MIT (typed solving strategies, advanced candidate); t-dillon/tdoku BSD-2 (native solver, unnecessary WebView dependency). No external source installed; prefer existing code for maintenance and browser compatibility. Shared resource router consulted with android_web mode. Fonts reused exactly from Arcade; OFL included. Native Android SDK tools, temporary ECJ compiler, Chromium and Playwright are build/test tools only, not runtime dependencies.
