# Repository Code of Conduct

This repository is a shared team workspace. Everyone working on **vhe & she** is expected to follow these repository standards so our codebase stays clean, traceable, and reliable.

## 1. Respect the Branch & Review Flow
- **Never push or force-push directly to `main`.** Always work on a dedicated feature/fix branch (`feat/...`, `fix/...`, `docs/...`) and open a Pull Request.
- **Wait for approval before merging.** Do not bypass branch protection or merge unreviewed PRs.
- **Do not overwrite or alter another teammate's branch or commits** without coordinating first.

## 2. Keep Work Traceable
- **Link every PR to an issue** (e.g. `Closes #<issue-number>`).
- **Log your changes in [`CHANGES.md`](CHANGES.md)** under your **GitHub `@username`** and date—never edit or erase another contributor's entry.
- Keep commit messages and PR descriptions accurate to what was actually changed and tested.

## 3. Protect Code Quality & Assets
- **Verify before pushing:** Run `npx tsc --noEmit` and `npm run build` locally so broken builds are not pushed to shared branches.
- **Do not commit junk or generated files:** Keep `node_modules`, `.next`, `out`, `.DS_Store`, and temporary files out of commits.
- **Preserve existing assets & styles** unless the task specifically requires changing them.

## 4. Safeguard Secrets & Environment Files
- **Never commit `.env*` files, API keys, Supabase keys, tokens, or credentials.**
- If a secret is ever exposed in a commit, notify the repository owner immediately so it can be rotated and removed.

## 5. Constructive Code Reviews
- Keep PR reviews focused on correctness, visual consistency, performance, and maintainability.
- Address all review comments or explain your reasoning before requesting re-review.
