# Contributing

Thanks for looking at this project. It is a small, dependency-light static site, so
the workflow is deliberately simple.

## Requirements

- **Node.js 22 or newer** (`package.json` declares `engines.node`).
- **Python 3** for the data generators and the privacy scan. The Python tests also
  need `openpyxl`: `pip install openpyxl`.

## Getting started

```bash
npm install
npm start          # http://127.0.0.1:5500
```

## Before you change anything

1. Read `docs/ARCHITECTURE.md`. The student site is driven by a single large
   controller (`assets/js/modules/app-controller.js`); knowing that saves time.
2. Run the full suite once so you know the starting state is green:
   `npm test` (plus `npm run test:python`, `npm run privacy`, `npm run data:check`).

## Development flow

1. Make the smallest change that does the job. Avoid drive-by refactoring.
2. If you touch the Week 4 statistics, **do not add multiple-testing corrections**
   (no BH, Bonferroni, FDR or q values). The site reports raw P values only, and that
   is intentional. Do not change the statistical computation either — display changes
   only.
3. Keep generated files in sync with their generators. `assets/js/data/week4-data.js`
   and `docs/demo-data/*` are generated; edit the generator and re-run it, never the
   output. `npm run data:check` fails if they drift apart.
4. Regenerate screenshots with `npm run screenshots` when the UI you changed is
   visible in `docs/images/`. Look at every regenerated image before committing.
5. Keep temporary files inside the project (`.cache/` is git-ignored). Do not write to
   `/tmp` or outside the repository.

## Tests

| Command | What it does |
| --- | --- |
| `npm run lint` | Syntax check of every JavaScript and Python file |
| `npm run test:unit` | Unit tests |
| `npm run browser:install` | Downloads the test browser (needed once) |
| `npm run test:e2e` | End-to-end tests; starts its own local server on port 5500 |
| `npm run test:python` | Python tests (needs `openpyxl`) |
| `npm run privacy` | Personal-data scan — **must pass before every commit** |
| `npm run data:check` | Generated files match their generators |
| `npm run clean` | Removes `.cache/`, `test-results/` and `playwright-report/`; it refuses to delete a directory that contains tracked files |
| `npm test` | `lint` + `test:unit` + `test:e2e` |

Report honestly: if you did not run something, say so. "Not verified" is a valid
result; an invented one is not.

## Privacy rules

- **Never commit real data.** No real class names, student names, anonymous codes,
  questionnaire answers or gel results — not in code, tests, docs, screenshots,
  commit messages or issue text. The repository ships synthetic data only.
- Run `npm run privacy` before every commit and chain it with `&&` so a failing scan
  blocks the commit:

  ```bash
  npm run privacy && git commit -m "..."
  ```

- If the scan reports a hit, fix the data — do not weaken the scanner or add an
  allowlist entry to make it pass.

## Commit conventions

Conventional Commits: English subject line, Chinese body.

```
feat: add a draft export button
fix: show enough digits for P values near 0.05
docs: add the architecture note
```

- Subject: `type: short description` (`feat`, `fix`, `docs`, `test`, `chore`,
  `refactor`, `build`, `ci`).
- Body: why the change was made and what evidence supports it (for example the
  command output or the documentation you checked).
- Keep the AI-assistance trailer if an AI agent helped:

  ```
  Co-Authored-By: <Agent name> <noreply@...>
  ```

- Do not commit local-only notes. Files such as `HANDOFF.md` belong in
  `.git/info/exclude`, not in the repository.

## License

By contributing you agree that your contribution is licensed under the MIT License
of this project.
