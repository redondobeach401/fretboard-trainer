#!/usr/bin/env node
/**
 * Bloquea commits que incluyan secretos o datos personales.
 * Revisa solo lo que está en el área de preparación (staged): nombres de fichero,
 * y líneas añadidas. Sin dependencias.
 * Para ignorar una línea concreta (falso positivo), añade `secret-scan:allow` en ella.
 */
import { execFileSync } from 'node:child_process';

const FORBIDDEN_FILES = [
  /(^|\/)\.env(\..+)?$/,
  /\.(pem|key|p12|pfx)$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa)(\.pub)?$/,
  /(^|\/)\.npmrc$/,
  /(^|\/)settings\.local\.json$/,
];
const ALLOWED_FILES = [/(^|\/)\.env\.example$/];
const SKIP_CONTENT = [/(^|\/)package-lock\.json$/, /^scripts\/check-secrets(\.test)?\.[mc]?[jt]s$/];

const CONTENT_RULES = [
  ['clave privada', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['clave de AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['token de GitHub', /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  ['clave de API (sk-)', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['credencial asignada', /\b(password|passwd|contrase(ñ|n)a|secret|api[_-]?key|token)\b\s*[:=]\s*['"][^'"\s]{8,}['"]/i],
  ['ruta personal', /\/(home|Users)\/[a-z0-9._-]+\//i],
];
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const SAFE_EMAIL = /@(users\.noreply\.github\.com|example\.(com|org|net)|noreply\.anthropic\.com)$/i;

/** @param {string} path @returns {string | null} */
export function checkFilename(path) {
  if (ALLOWED_FILES.some((r) => r.test(path))) return null;
  return FORBIDDEN_FILES.some((r) => r.test(path)) ? `fichero sensible: ${path}` : null;
}

/** @param {string} path @param {string} line @returns {string | null} */
export function checkLine(path, line) {
  if (SKIP_CONTENT.some((r) => r.test(path)) || line.includes('secret-scan:allow')) return null;
  for (const [name, re] of CONTENT_RULES) if (re.test(line)) return `${name} en ${path}`;
  const bad = (line.match(EMAIL) ?? []).find((e) => !SAFE_EMAIL.test(e));
  return bad ? `email personal (${bad}) en ${path}` : null;
}

/** @param {string} diff salida de `git diff --cached -U0` @returns {string[]} */
export function scanDiff(diff) {
  const problems = [];
  let file = '';
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) file = line.slice(4).replace(/^b\//, '');
    else if (line.startsWith('+') && file !== '/dev/null') {
      const p = checkLine(file, line.slice(1));
      if (p) problems.push(p);
    }
  }
  return problems;
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function main() {
  const files = git('diff', '--cached', '--name-only', '--diff-filter=ACMR').split('\n').filter(Boolean);
  const problems = [
    ...files.map(checkFilename).filter(Boolean),
    ...scanDiff(git('diff', '--cached', '-U0', '--no-color')),
  ];
  if (problems.length > 0) {
    console.error('✖ Posible información sensible; commit abortado:');
    for (const p of [...new Set(problems)]) console.error(`  - ${p}`);
    console.error('Quítalo del commit. Si es un falso positivo, añade `secret-scan:allow` en esa línea.');
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();
