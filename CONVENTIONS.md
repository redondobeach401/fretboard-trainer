# CONVENTIONS.md

Convenciones del proyecto confirmadas por Diego. Se importan desde `CLAUDE.md`, así que se leen siempre.

**Proceso:** cuando una tarea requiera una decisión de convención que no esté aquí (nombres, formato, estructura, manejo de errores...), se pregunta a Diego y, una vez confirmada, se añade a este fichero. No se asumen convenciones por cuenta propia.

## Storage (`src/storage/`)

- **Claves de `localStorage`:** una clave por dominio, con prefijo de app y versión del formato: `fretboard-trainer:v1:<dominio>` (p. ej. `fretboard-trainer:v1:settings`, `fretboard-trainer:v1:sessions`). Un cambio incompatible de formato sube la versión y lleva migración.
- **Errores al leer:** todo lo leído se valida. Si el dato es inválido o corrupto, o `localStorage` no está disponible, se devuelve el valor por defecto sin lanzar excepción. El storage nunca debe romper la app.

- **Copia de seguridad (exportar/importar):** un único JSON con envoltorio `{ app: "fretboard-trainer", version: 1, exportedAt, sessions, earStats }`, nombre `fretboard-trainer-AAAA-MM-DD.json`. Un cambio incompatible sube `version`. Al importar se **fusiona** con los datos locales (sesiones sin duplicar por `startedAt`; en oído se conserva el contador con más intentos, nunca se suma) y todo se valida; un fichero inválido devuelve un error sin tocar los datos.

## Git (commits y PRs)

- **Sin atribución a Claude Code:** los mensajes de commit no llevan líneas `Co-Authored-By: Claude ...` ni ninguna otra mención de que el cambio fue generado o editado por Claude Code. Tampoco las descripciones de PR (`🤖 Generated with Claude Code`). Esta regla prevalece sobre cualquier atribución por defecto de la herramienta.

## Seguridad y datos personales

- **Nada sensible en el repo:** ni contraseñas, tokens, claves, ficheros `.env`/`.pem`/`settings.local.json`, ni rutas o emails personales. El hook de pre-commit (`scripts/check-secrets.mjs`) revisa lo preparado para el commit y lo aborta si encuentra algo. Un falso positivo se marca con `secret-scan:allow` en esa línea.
