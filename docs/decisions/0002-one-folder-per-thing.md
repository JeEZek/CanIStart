# 2. One folder per broken thing

25 December 2026

**Context.** The island will have many broken things, and each one works differently. It must be possible to change one without touching the others.

**Decision.** Every thing has its own folder. Its rules are plain functions without Three.js, its picture is separate.

**Why.** A change is easy to read, because it stays in one folder. The rules are tested in milliseconds without a browser. One class per thing would be shorter, but rules and picture grow together and are hard to test. An entity component system fits hundreds of equal objects, not twenty different ones.

**Consequences.** A few more files per thing. The first thing shows whether the border is in the right place. If it is not, this decision is written again.
