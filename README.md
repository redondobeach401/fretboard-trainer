# fretboard-trainer

Aplicación web para practicar guitarra: **metrónomo preciso** y **entrenador de escalas** con diapasón visual interactivo. Pensada como herramienta de práctica diaria y como base ampliable (acordes, oído, improvisación, diario de práctica).

> Estado: en desarrollo. El scaffolding está listo; las funcionalidades se añaden en ramas `feat/...` (ver [hoja de ruta](#hoja-de-ruta)).

## Capturas

_Pendientes: se añadirán cuando el diapasón y el metrónomo estén implementados._

## Funcionalidades previstas (MVP)

- **Metrónomo**: 30–300 BPM, compases configurables con acento, temporización con `AudioContext.currentTime` y *lookahead* (sin `setInterval` para el timing), tap tempo y modo *speed trainer*.
- **Diapasón**: 6 cuerdas y 22 trastes en SVG, afinaciones configurables, escala con tónica resaltada, notas o grados, filtro por posición (caja).
- **Entrenador de escalas**: mayor, menores, pentatónicas, blues y modos griegos; modo ejercicio aleatorio a tempo; reproducción de la escala; registro de sesiones.

## Stack

Vite + TypeScript (sin framework), Web Audio API, Vitest, ESLint. Sin backend: la persistencia usa `localStorage`. El diario se puede exportar e importar en JSON (ver [copia de seguridad](#copia-de-seguridad-del-diario)).

## Cómo ejecutarlo

Requisitos: [Node.js](https://nodejs.org/) 22 o superior.

```bash
npm install
npm run dev        # servidor de desarrollo
npm run build      # typecheck + build de producción
npm run preview    # previsualizar el build
npm run lint       # ESLint
npm test           # tests con Vitest
```

## CI y despliegue

- `.github/workflows/ci.yml`: typecheck, lint, tests y build en cada PR y en `main`.
- `.github/workflows/deploy.yml`: publica `dist/` en GitHub Pages al hacer push a `main`. Requiere activar **Settings → Pages → Source: GitHub Actions** en el repositorio.

## Arquitectura

```
src/
├─ theory/    Teoría musical pura (notas, intervalos, escalas, afinaciones). Sin DOM; 100 % testeable.
├─ audio/     Motor del metrónomo y síntesis (Web Audio).
├─ ui/        Componentes: diapasón SVG y controles.
└─ storage/   Persistencia en localStorage.
```

Teoría, audio y UI se mantienen siempre separados: `src/theory/` no puede importar de `audio`, `ui` ni `storage` (lo comprueba ESLint).

## Hoja de ruta

- [x] Scaffolding (Vite + TypeScript + Vitest + ESLint)
- [x] `src/theory/`: notas, intervalos, escalas, afinaciones y mapeo del diapasón (con tests)
- [x] Diapasón SVG con escala
- [x] Metrónomo (lookahead, compás, tap tempo, speed trainer)
- [x] Modo ejercicio y registro de sesiones
- [x] CI (lint + tests) y despliegue en GitHub Pages
- [x] Generador de bases para improvisar (ii-V-I, blues de 12 compases) con escala sugerida por acorde
- [x] Entrenador de oído (intervalos y acordes)
- [x] Afinador por micrófono
- [x] Diario de práctica con gráficas de progreso

## Copia de seguridad del diario

Los datos viven solo en el `localStorage` de cada navegador (no se comparten entre personas ni entre dispositivos). Desde el **Diario de práctica**:

- **Exportar diario (JSON)** descarga `fretboard-trainer-AAAA-MM-DD.json` con las sesiones y las estadísticas de oído.
- **Importar diario…** fusiona un fichero exportado con los datos locales: las sesiones no se duplican (se comparan por fecha de inicio, máximo 500) y, en oído, se conserva el contador con más intentos. Importar dos veces el mismo fichero no cambia nada.

## Posibles mejoras

### Backend con Supabase (Postgres)

Hoy no hay cuentas ni sincronización. Un backend con [Supabase](https://supabase.com/) permitiría un diario por usuario accesible desde cualquier dispositivo. Es un cambio de alcance: habría que actualizar la regla «sin backend» de `CLAUDE.md`.

- **Autenticación:** Supabase Auth (email o Google).
- **Datos:** tablas `sessions` (`user_id`, `started_at`, `duration_sec`, `exercises`, `bpm`; clave única `(user_id, started_at)`) y `ear_stats` (`user_id`, `key`, `correct`, `total`). Row Level Security con `user_id = auth.uid()` para que cada persona solo vea lo suyo.
- **Capa de storage:** hoy es síncrona y está aislada en `src/storage/`; pasaría a `async` y habría que adaptar `ui/progress.ts` y `ui/ear.ts`.
- **Offline primero:** seguir escribiendo en `localStorage` y sincronizar con el servidor cuando haya sesión y conexión.
- **Migración:** al primer login, subir los datos locales reutilizando la fusión de `src/storage/backup.ts` (mismas reglas que la importación JSON).
- **Privacidad:** al guardar datos personales de terceros hará falta aviso de privacidad (RGPD).

## Contribuir

Una rama por funcionalidad (`feat/...`) y commits siguiendo [Conventional Commits](https://www.conventionalcommits.org/).

## Licencia

[MIT](LICENSE)
