# 3. Merge commits instead of squash

25 December 2026

**Context.** Every change is made on its own branch.

**Decision.** Pull requests are merged with a merge commit.

**Why.** The history shows both the branch and the single steps on it. A branch has several commits, and all of them stay visible after the merge. We do not squash, because that would melt them into one.

**Consequences.** Commits on a branch have to be clean, because everybody can read them later.
