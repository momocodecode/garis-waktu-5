import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walk(dir, exts) {
  const out = [];
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return out;
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(rel, exts));
    } else if (!exts || exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(rel.replace(/\\/g, '/'));
    }
  }
  return out.sort();
}

test('P3.1: Zero split-module ?v= mismatches across data/, engine/, ui/, and tests/', () => {
  const files = [
    ...walk('data', ['.js']),
    ...walk('engine', ['.js']),
    ...walk('ui', ['.js']),
    ...walk('tests', ['.mjs']),
  ];
  const byResolved = new Map();
  const re = /from\s+['"](\.\.?\/[^'"]+)['"]|import\s*\(\s*['"](\.\.?\/[^'"]+)['"]\s*\)/g;

  for (const f of files) {
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    let m;
    while ((m = re.exec(txt)) !== null) {
      const spec = m[1] || m[2];
      const [relPath, query = ''] = spec.split('?');
      if (!relPath.endsWith('.js')) continue;
      const resolved = path.normalize(path.join(path.dirname(f), relPath)).replace(/\\/g, '/');
      if (!byResolved.has(resolved)) byResolved.set(resolved, new Set());
      byResolved.get(resolved).add(query);
    }
  }

  const mismatches = [];
  for (const [mod, queries] of byResolved.entries()) {
    if (queries.size !== 1 || !queries.has('v=v45')) {
      mismatches.push(`${mod} -> [${[...queries].join(', ')}]`);
    }
  }
  assert.deepEqual(mismatches, [], `Split or outdated module queries found:\n${mismatches.join('\n')}`);
});

test('P3.2: sw.js precaches 100% of disk assets/styles/modules with zero stale entries', () => {
  const swText = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(swText, /const CACHE_NAME = 'garis-hidup-assets-v45';/);
  assert.match(swText, /e\.request\.mode === 'navigate'/);

  const arrMatch = swText.match(/const ASSETS = \[([\s\S]*?)\];/);
  assert.ok(arrMatch, 'ASSETS array must exist in sw.js');
  const listed = [...arrMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const listedSet = new Set(listed);
  assert.equal(listed.length, listedSet.size, 'ASSETS must not contain duplicate entries');

  const expected = [
    './',
    './index.html',
    './manifest.json',
    ...walk('assets').map((p) => `./${p}`),
    ...walk('styles', ['.css']).map((p) => `./${p}`),
    ...walk('data', ['.js']).map((p) => `./${p}`),
    ...walk('engine', ['.js']).map((p) => `./${p}`),
    ...walk('ui', ['.js']).map((p) => `./${p}`),
  ];

  const missing = expected.filter((p) => !listedSet.has(p));
  assert.deepEqual(missing, [], `Files missing from sw.js ASSETS:\n${missing.join('\n')}`);

  const stale = listed.filter((p) => {
    if (p === './') return false;
    return !fs.existsSync(path.join(ROOT, p.replace(/^\.\//, '')));
  });
  assert.deepEqual(stale, [], `Stale/nonexistent paths in sw.js ASSETS:\n${stale.join('\n')}`);
});

test('P3.3: index.html, manifest.json, and ui/app.js align on theme color, icons, and v45', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  const appJs = fs.readFileSync(path.join(ROOT, 'ui/app.js'), 'utf8');

  assert.equal(manifest.theme_color, '#FAFBFF');
  assert.equal(manifest.background_color, '#FAFBFF');
  assert.match(html, /<meta name="theme-color" content="#FAFBFF" \/>/);

  for (const icon of manifest.icons || []) {
    const iconDisk = path.join(ROOT, icon.src.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(iconDisk), `Manifest icon missing on disk: ${icon.src}`);
  }

  const versionQueries = [...html.matchAll(/\?v=(v\d+)/g)].map((m) => m[1]);
  assert.ok(versionQueries.length >= 7, 'index.html should version stylesheets and module script');
  for (const v of versionQueries) {
    assert.equal(v, 'v45', `Expected ?v=v45 in index.html, found ?v=${v}`);
  }
  assert.match(appJs, /register\('\.\/sw\.js\?v=v45'\)/);
});

test('P3.4: server.js and netlify.toml enforce iframe-safe security headers', () => {
  const serverJs = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const netlify = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');

  assert.match(serverJs, /app\.disable\('x-powered-by'\)/);
  assert.match(serverJs, /X-Content-Type-Options['"],\s*['"]nosniff/);
  assert.match(serverJs, /Referrer-Policy['"],\s*['"]strict-origin-when-cross-origin/);
  assert.doesNotMatch(serverJs, /X-Frame-Options/i, 'Must not block iframe embedding');

  assert.match(netlify, /X-Content-Type-Options\s*=\s*"nosniff"/);
  assert.match(netlify, /Referrer-Policy\s*=\s*"strict-origin-when-cross-origin"/);
  assert.doesNotMatch(netlify, /X-Frame-Options/i, 'Must not block iframe embedding');
});

test('P3.5: Every app ctx method called across ui/ (including ctx.runAction) is defined on ctx in ui/app.js', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'ui/app.js'), 'utf8');
  const ctxBlockMatch = appJs.match(/const ctx = \{([\s\S]*?)\n\};/);
  assert.ok(ctxBlockMatch, 'const ctx = { ... } must exist in ui/app.js');
  const definedMethods = new Set(
    [...ctxBlockMatch[1].matchAll(/^\s{2}([A-Za-z0-9_]+)\s*\(/gm)].map((m) => m[1])
  );
  assert.ok(definedMethods.has('runAction'), 'ctx.runAction must be defined in ui/app.js');

  const canvasOrAudioFiles = new Set([
    'ui/fitness-minigames.js',
    'ui/fitness-runner-game.js',
    'ui/pixel-avatar.js',
    'ui/pixel-stage.js',
    'ui/sound-engine.js',
  ]);
  const missing = [];
  for (const f of walk('ui', ['.js'])) {
    if (canvasOrAudioFiles.has(f)) continue;
    const txt = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of txt.matchAll(/\bctx\.([A-Za-z0-9_]+)\s*\(/g)) {
      const method = m[1];
      if (!definedMethods.has(method)) {
        missing.push(`${f}: ctx.${method}()`);
      }
    }
  }
  assert.deepEqual(missing, [], `Undefined ctx methods called:\n${missing.join('\n')}`);
});

