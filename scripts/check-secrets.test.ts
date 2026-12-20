import { describe, expect, it } from 'vitest';
// @ts-expect-error módulo .mjs sin tipos
import { checkFilename, checkLine, scanDiff } from './check-secrets.mjs';

describe('check-secrets', () => {
  it.each([['.env'], ['.env.local'], ['claves/server.pem'], ['.claude/settings.local.json'], ['.npmrc']])(
    'bloquea el fichero %s',
    (f) => expect(checkFilename(f)).not.toBeNull(),
  );
  it.each([['.env.example'], ['src/main.ts'], ['.claude/settings.json']])('permite %s', (f) =>
    expect(checkFilename(f)).toBeNull(),
  );

  it.each([
    ['-----BEGIN OPENSSH PRIVATE KEY-----'],
    ['const k = "AKIAABCDEFGHIJKLMNOP";'],
    ['token ghp_abcdefghijklmnopqrstuvwxyz0123456789'],
    ['const password = "hunter2hunter2";'],
    ['api_key: "abcdef123456"'],
    ['ruta /home/alguien/proyectos/x'],
    ['contacto: persona@gmail.com'],
  ])('detecta: %s', (l) => expect(checkLine('src/a.ts', l)).not.toBeNull());

  it.each([
    ['const bpm = 120;'],
    ['autor 123+u@users.noreply.github.com'],
    ['correo a@example.com'],
    ['const password = "";'],
    ['x = "password" // secret-scan:allow'],
  ])('permite: %s', (l) => expect(checkLine('src/a.ts', l)).toBeNull());

  it('ignora package-lock.json', () => {
    expect(checkLine('package-lock.json', 'persona@gmail.com')).toBeNull();
  });

  it('escanea solo las líneas añadidas del diff', () => {
    const diff = ['+++ b/src/a.ts', '-viejo@gmail.com', '+const ok = 1;', '+nuevo@gmail.com'].join('\n');
    expect(scanDiff(diff)).toEqual(['email personal (nuevo@gmail.com) en src/a.ts']);
  });

});
