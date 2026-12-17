// Guards the SHAPE of the codebase so it cannot drift: layering, purity of the sim, the vendored library, the test suite itself.
// If one of these fails, either the change is wrong, or the rule really should change: then update this file AND
// docs/vault/Code-Notes.md on purpose, in the same commit, and say so in the commit message.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jsFiles = (dir) => readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.js')).map((f) => join(dir, f));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const importsOf = (src) => [...stripComments(src).matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1] || m[2] || m[3]);

const LAYERS = ['core', 'input', 'render', 'ui'];
// Which layers each layer may import from (relative imports). 'three' (bare) is allowed in render only.
const MAY_IMPORT = { core: ['core'], input: ['input', 'core'], render: ['render', 'core'], ui: ['ui', 'core'], '.': ['core', 'input', 'render', 'ui'] };

test('layering: each layer only imports from the layers it is allowed to', () => {
  const all = [...LAYERS.flatMap(jsFiles), 'main.js'];
  for (const file of all) {
    const layer = file.includes(sep) ? file.split(sep)[0] : '.';
    for (const spec of importsOf(read(file))) {
      if (spec === 'three') { assert.ok(layer === 'render', `${file}: only render/ may import three.js`); continue; }
      assert.ok(spec.startsWith('.'), `${file}: bare import "${spec}" is not allowed`);
      const target = relative(ROOT, resolve(ROOT, dirname(file), spec.split('?')[0])).split(sep)[0];
      const targetLayer = LAYERS.includes(target) ? target : '.';
      assert.ok(MAY_IMPORT[layer].includes(targetLayer), `${file} (${layer}) must not import from ${targetLayer}: "${spec}"`);
    }
  }
});

test('core is pure: no browser, no clock, no unseeded randomness, no I/O', () => {
  const banned = /\b(document|window|localStorage|sessionStorage|fetch|XMLHttpRequest|requestAnimationFrame|setTimeout|setInterval|THREE|process|require)\b|Math\.random|Date\.now|new Date|performance\.now|console\./;
  for (const file of jsFiles('core')) {
    const hit = stripComments(read(file)).match(banned);
    assert.equal(hit, null, `${file} uses "${hit && hit[0]}": core must stay pure and deterministic`);
  }
});

test('structure: space/ holds only the agreed folders and files', () => {
  const allowed = ['CONTROLS.md', 'core', 'index.html', 'input', 'main.js', 'package.json', 'render', 'tests', 'ui', 'vendor'];
  assert.deepEqual(readdirSync(ROOT).sort(), allowed.sort(), 'new or missing top-level entry in space/: if intended, update this list and Code-Notes.md');
});

test('vendored three.js is untouched (r160, official build; line endings ignored so Windows checkouts pass)', () => {
  const sha = createHash('sha256').update(readFileSync(join(ROOT, 'vendor/three.module.js'), 'latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex');
  assert.equal(sha, '76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495');
  assert.ok(existsSync(join(ROOT, 'vendor/three.LICENSE')));
  assert.match(read('index.html'), /"three":\s*"\.\/vendor\/three\.module\.js"/, 'import map must point at the vendored copy');
});

test('the test suite cannot be quietly weakened: nothing skipped, nothing focused, count never drops', () => {
  const files = readdirSync(join(ROOT, 'tests')).filter((f) => f.endsWith('.test.js'));
  let count = 0;
  for (const f of files) {
    const src = stripComments(read(join('tests', f)));
    assert.ok(!/\b(test|it|describe)\.(skip|only|todo)\b|\{\s*(skip|todo|only)\s*:/.test(src), `${f}: skipped, focused or todo tests are not allowed`);
    count += (src.match(/^test\(/gm) || []).length;
  }
  // Ratchet: raise this number when you add tests. Lowering it needs a deliberate decision and a note in the commit.
  assert.ok(count >= MIN_TESTS, `only ${count} test() blocks, expected at least ${MIN_TESTS}: tests were removed`);
});
const MIN_TESTS = 224;

test('HTML shell loads one entry module and nothing from the network', () => {
  const html = read('index.html');
  assert.ok(!/https?:\/\//.test(html.replace(/<meta[^>]*>/g, '')), 'index.html must not load anything from an external URL');
  assert.equal([...html.matchAll(/<script[^>]*type="module"[^>]*src=/g)].length, 1);
});
