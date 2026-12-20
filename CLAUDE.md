# CLAUDE.md

Fretboard Trainer: app web para practicar guitarra (metrónomo preciso + diapasón interactivo con escalas). Sin backend; persistencia en `localStorage`.

## Stack

Vite + TypeScript (sin framework), Web Audio API, Vitest, ESLint. Node >= 22.

## Comandos

```bash
npm run dev         # servidor de desarrollo
npm run build       # typecheck + build de producción
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
npm test            # Vitest (una pasada)
npm run test:watch  # Vitest en modo watch
```

## Pre-commit

Husky ejecuta `.husky/pre-commit` en cada commit: `typecheck` → `lint` → `test`. Si falla, el commit se aborta. Se instala solo con `npm install` (script `prepare`). No uses `--no-verify`; arregla la causa.

## Arquitectura

- `src/theory/`: lógica musical **pura** (notas, intervalos, escalas, afinaciones, mapeo del diapasón). No puede depender de DOM, audio, UI ni storage (lo impone ESLint con `no-restricted-imports`). Cada módulo tiene su `*.test.ts` al lado.
- `src/main.ts`: punto de entrada.
- Módulos previstos: `audio/` (metrónomo), `ui/` (diapasón SVG), `storage/`.

## Convenciones

Las convenciones detalladas viven en @CONVENTIONS.md. Si una tarea necesita una convención que no esté ahí, pregunta a Diego y añádela allí una vez confirmada.

- Temporización del metrónomo con `AudioContext.currentTime` + lookahead; nunca `setInterval` para el timing.
- Toda lógica nueva en `theory/` lleva tests.
- Ramas `feat/...` por funcionalidad; commits estilo Conventional Commits (`feat(theory): ...`, `chore: ...`).
- README y textos de la app en español.
