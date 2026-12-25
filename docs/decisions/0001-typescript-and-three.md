# 1. TypeScript and Three.js

25 December 2026

**Context.** The site is one realistic little island that has to run in every modern browser, including on phones, and load fast.

**Decision.** TypeScript in strict mode and Three.js, without a framework around it.

**Why.** Three.js is small, well documented and widely used for sites like this. When a browser has no WebGPU, it falls back to WebGL 2. TypeScript finds many mistakes before the site starts. We looked at Babylon.js, which brings more ready-made parts but is heavier, and at Godot, whose web export has only its simplest renderer.

**Consequences.** Movement and collisions are our own code. Three.js changes often, so its version is pinned. The choice is confirmed on real phones before the island is built.
