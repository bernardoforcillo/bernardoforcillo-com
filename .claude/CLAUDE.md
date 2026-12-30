# Project rules for Claude

## Git: always merge, never rebase

- Join branches only with a real merge commit: `git merge --no-ff <branch>`, or `gh pr merge --merge`.
- Never use `git rebase`, `git pull --rebase`, `gh pr merge --rebase` or `gh pr merge --squash`.
- Never fast-forward `dev` or `main` onto a feature branch: the history must show each merge.
- After a merge, check it: `git merge-base --is-ancestor <branch> <target>` must succeed, and `git log --merges -1 <target>` must show the merge commit.
- A new branch must not track `dev` or `main`, or the editor's Sync button pushes it straight there. Create it with `git worktree add --no-track -b <branch> <path> origin/dev` or `git switch --no-track -c <branch> origin/dev`.

## Branches

- Work starts from `dev` and is merged into `dev` first.
- `main` deploys to production. Merge `dev` into `main` only when the owner explicitly says so, every time.
- No builds, CI or package publishing on `dev` for now.
