# Contributing to vhe & she

Thank you for contributing! Please follow this workflow so changes stay clean, documented, and easy to review.

## Workflow
1. Create a descriptive branch from `main` (e.g. `feat/...`, `fix/...`, `docs/...`).
2. Keep commits focused and clear.
3. **Document your work in [`CHANGES.md`](CHANGES.md):**
   - Every feature, fix, UI update, or 3D scene change **must be documented** under a new dated section with your **GitHub `@username`** and related issue number so it is clear who did what:
     ```markdown
     ## YYYY-MM-DD — @your-github-username (Issue #<number>)
     - Summary of what you changed and which files were updated.
     ```
   - Also update [`README.md`](README.md) if setup, scripts, or architecture changed.
4. Verify your changes locally before pushing:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
5. Open a Pull Request targeting `main`:
   - Link the related issue in the PR description (e.g. `Closes #<issue-number>`).
   - Reference your updated entry in `CHANGES.md`.
   - Do not merge until the repository owner/maintainers approve the PR.
