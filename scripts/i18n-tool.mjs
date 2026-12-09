// Herramienta de traducción de la web: reparte los textos en lotes, valida lo traducido y lo fusiona.
//   node scripts/i18n-tool.mjs plan  <idioma|all> [lotes]   escribe work/web/todo-<idioma>-<n>.tsv
//   node scripts/i18n-tool.mjs check <idioma> <n>           valida work/web/done-<idioma>-<n>.tsv
//   node scripts/i18n-tool.mjs merge <idioma>               fusiona los done-* en i18n/<idioma>.json
//   node scripts/i18n-tool.mjs status                       qué idiomas están completos
// Un lote es un TSV: id <TAB> español <TAB> inglés; lo traducido es id <TAB> traducción.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = process.env.I18N_WORK || '/mnt/project-files/i18n/work/web';
const CORE = ['ar', 'bg', 'bs', 'cs', 'da', 'de', 'fi', 'fr', 'he', 'hu', 'id', 'it', 'ja', 'ka', 'ko', 'nb', 'nl', 'pl', 'pt-br', 'ro', 'ru', 'sr', 'sv', 'tr', 'uk', 'vi', 'zh-hans', 'zh-hant'];
const json = (file) => JSON.parse(readFileSync(path.join(root, 'i18n', file), 'utf8'));
const keys = () => Object.keys(json('en.json'));
const placeholders = (text) => [...text.matchAll(/\{[a-zA-Z0-9_]+\}/g)].map((m) => m[0]).sort((a, b) => a.localeCompare(b)).join(',');
const [cmd, arg, extra] = process.argv.slice(2);

const rows = (file) => readFileSync(file, 'utf8').split('\n').filter((l) => l !== '').map((l) => l.split('\t'));

if (cmd === 'plan') {
  const en = json('en.json');
  const all = keys();
  const chunks = Number(extra || 3);
  const size = Math.ceil(all.length / chunks);
  for (const code of arg === 'all' ? CORE : [arg]) {
    for (let n = 0; n < chunks; n += 1) {
      const body = all.slice(n * size, (n + 1) * size).map((key, i) => `${n * size + i}\t${key}\t${en[key]}`).join('\n');
      writeFileSync(path.join(WORK, `todo-${code}-${n + 1}.tsv`), `${body}\n`);
    }
  }
  console.log(`planned ${arg} in ${chunks} chunks of ${size}`);
} else if (cmd === 'check') {
  const todo = rows(path.join(WORK, `todo-${arg}-${extra}.tsv`));
  const donePath = path.join(WORK, `done-${arg}-${extra}.tsv`);
  if (!existsSync(donePath)) { console.log('MISSING done file'); process.exit(1); }
  const done = rows(donePath);
  const problems = [];
  if (done.length !== todo.length) problems.push(`rows ${done.length} != ${todo.length}`);
  todo.forEach(([id, es, en], i) => {
    const row = done[i];
    if (!row) return;
    if (row.length !== 2) { problems.push(`${id}: ${row.length} columns`); return; }
    if (row[0] !== id) { problems.push(`${id}: id order (${row[0]})`); return; }
    const value = row[1].trim();
    if (!value) problems.push(`${id}: empty`);
    else if (placeholders(value) !== placeholders(en)) problems.push(`${id}: placeholders ${placeholders(en)} vs ${placeholders(value)}`);
    else if (value === en && value === es && /\p{L}{4,}/u.test(en) && en.split(/\s+/).length > 4) problems.push(`${id}: untranslated`);
  });
  console.log(problems.length ? `${problems.length} problems\n${problems.slice(0, 40).join('\n')}` : `OK ${done.length} rows`);
  process.exit(problems.length ? 1 : 0);
} else if (cmd === 'merge') {
  const all = keys();
  const out = {};
  const files = readdirSync(WORK).filter((f) => f.startsWith(`done-${arg}-`)).sort();
  for (const f of files) {
    const n = f.slice(`done-${arg}-`.length, -4);
    const todo = rows(path.join(WORK, `todo-${arg}-${n}.tsv`));
    const done = rows(path.join(WORK, f));
    todo.forEach(([id, es], i) => { if (done[i]?.[0] === id && done[i][1]?.trim()) out[es] = done[i][1].trim(); });
  }
  const missing = all.filter((k) => !(k in out));
  writeFileSync(path.join(root, 'i18n', `${arg}.json`), `${JSON.stringify(Object.fromEntries(all.filter((k) => k in out).map((k) => [k, out[k]])), null, 2)}\n`);
  console.log(`${arg}: ${all.length - missing.length}/${all.length} merged`);
} else if (cmd === 'status') {
  for (const code of CORE) {
    const done = existsSync(path.join(root, 'i18n', `${code}.json`)) ? Object.keys(json(`${code}.json`)).length : 0;
    const files = readdirSync(WORK).filter((f) => f.startsWith(`done-${code}-`)).length;
    console.log(`${code.padEnd(8)} merged ${done}/${keys().length}  done files ${files}`);
  }
} else {
  console.log('usage: plan|check|merge|status');
}
