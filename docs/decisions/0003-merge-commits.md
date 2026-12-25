# 3. Merge commits instead of squash

25 December 2026

**Context.** Every change is made on its own branch.

**Decision.** Pull requests are merged with a merge commit.

**Why.** The history shows both the branch and the single steps on it. Squashing would leave one commit per branch and hide how it was made.

**Consequences.** Commits on a branch have to be clean, because everybody can read them later.
