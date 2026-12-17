# Architecture Decision Records (ADRs)

## ADR-001: Canvas2D Engine + Decoupled React Shell
Decided to implement the 60Hz fixed-timestep gameplay engine on Canvas2D with offscreen sprite caching and object pools, paired with a decoupled React UI shell.
Guarantees deterministic 60FPS rendering across mobile and headless environments without WebGL context stalls, while maintaining strict TypeScript contracts and zero-GC hot paths.

## ADR-002: Zero-GC Ring Buffers for Runtime Entities
Pre-allocate fixed-size pools for projectiles (240), particles (400), enemies (72), puddles (24), and bezier floating texts (96).
Eliminates garbage-collection frame spikes during intense funnel multiplications and boss explosions.

## ADR-003: IndexedDB (via `idb`) + Lightweight `localStorage` Flags
Persist complete progression state (XP, evolution tree, unlocks, achievements, daily streak) in IndexedDB via `idb` and reserve `localStorage` for instant boot flags.
Ensures durable offline-first persistence without blocking the main simulation thread.

## ADR-004: Procedural Web Audio 3-Layer Synthesizer
Generate dynamic 3-layer music (bass, melody, percussion) and weight-scaled SFX + ducking via Web Audio API instead of heavy external MP3 bundles.
Provides zero-latency audio feedback, mono toggle, and visual captions with minimal bundle size.
