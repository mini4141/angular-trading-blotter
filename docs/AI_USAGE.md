# AI usage

Claude Code wrote most of the code, scripts, Terraform and docs from `CLAUDE.md` and `SPECS.md`, working autonomously in this repository.

How the output was checked:

- Every layer runs in `scripts/test-all.sh` (lint with module boundaries and the no-bare-subscribe rule, Jest with TestBed, Signal Store and marble tests, Storybook interaction tests, Playwright end-to-end, the trace and heap performance run, Lighthouse CI) and in GitHub Actions.
- The running app was opened in a browser and the demo story was walked through by hand before the proof was captured by script.
- Performance claims come from Chrome traces, not from reasoning: the first grid integration failed the 16 ms budget, the trace showed AG Grid re-running its row model, and the fix (viewport-aware `rowNode.updateData`) was measured before and after (`docs/change-detection.md`).
- Tool and version problems found on the way (Nx 20.8 rspack plugin in a webpack build, duplicate webpack and Storybook copies, pnpm 12 lockfile format) are recorded in `docs/DECISIONS.md` with the fix.
