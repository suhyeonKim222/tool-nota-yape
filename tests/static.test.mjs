import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const verifier = 'scripts/verify_static.py';

function verify(cwd) {
  const result = spawnSync('python3', [verifier], { cwd, encoding: 'utf8', timeout: 15000 });
  assert.ifError(result.error);
  return result;
}

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'nota-yape-static-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(join(root, 'docs'), join(directory, 'docs'), { recursive: true });
  mkdirSync(join(directory, 'scripts'));
  cpSync(join(root, verifier), join(directory, verifier));

  return {
    edit(path, transform) {
      const file = join(directory, path);
      writeFileSync(file, transform(readFileSync(file, 'utf8')));
    },
    write(path, content) {
      writeFileSync(join(directory, path), content);
    },
    reject(...expected) {
      const result = verify(directory);
      assert.equal(result.status, 1, result.stdout + result.stderr);
      for (const pattern of expected) assert.match(result.stderr, pattern);
      return result.stderr;
    },
  };
}

test('the working-tree bundle passes static verification', () => {
  const result = verify(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('network URLs are rejected in markup, CSS and JavaScript', t => {
  const project = fixture(t);
  project.edit('docs/assets/sample-qr.svg', source =>
    source.replace('</svg>', '<image href="https://cdn.example/image.svg"/></svg>'));
  project.edit('docs/css/styles.css', source =>
    source + '\n@import "//cdn.example/theme.css";\n');
  project.edit('docs/js/app.js', source =>
    source + '\nvoid "wss://socket.example";\n');
  project.reject(
    /docs\/assets\/sample-qr\.svg: external network URL/,
    /docs\/css\/styles\.css: external network URL/,
    /docs\/js\/app\.js: external network URL/,
  );
});

test('asset and module references must resolve inside the deployable bundle', t => {
  const project = fixture(t);
  project.edit('docs/index.html', source =>
    source.replace('./css/styles.css', '/css/styles.css'));
  project.edit('docs/manifest.webmanifest', source =>
    source.replace('./assets/icon-192.png', './assets/missing.png'));
  project.edit('docs/css/styles.css', source =>
    source + '\n.test { background: url("../assets/absent.svg"); }\n');
  project.edit('docs/js/app.js', source =>
    source + '\nimport "bare-module";\nexport { x } from /* keep */ "./missing.js";\n'
    + 'import("./missing-dynamic.js");\nimport "../../outside.js";\n');
  project.reject(
    /docs\/index\.html: expected a relative asset or module URL/,
    /docs\/manifest\.webmanifest: missing or invalid target assets\/missing\.png/,
    /docs\/css\/styles\.css: missing or invalid target assets\/absent\.svg/,
    /docs\/js\/app\.js: expected a relative asset or module URL/,
    /docs\/js\/app\.js: missing or invalid target js\/missing\.js/,
    /docs\/js\/app\.js: missing or invalid target js\/missing-dynamic\.js/,
    /docs\/js\/app\.js: relative URL escapes docs\//,
  );
});

test('precache coverage includes unreferenced files and rejects stale entries', t => {
  const project = fixture(t);
  project.write('docs/assets/extra.txt', 'Offline fixture');
  project.edit('docs/sw.js', source =>
    source.replace('./assets/icon-512.png', './assets/stale.png'));
  project.reject(
    /docs\/sw\.js: PRECACHE_ASSETS is missing \.\/assets\/extra\.txt/,
    /docs\/sw\.js: PRECACHE_ASSETS is missing \.\/assets\/icon-512\.png/,
    /docs\/sw\.js: missing or invalid target assets\/stale\.png/,
  );
});

test('precache coverage must come from an explicit array of strings', t => {
  const project = fixture(t);
  project.edit('docs/sw.js', source =>
    source.replace("'./index.html'", "'./' + 'index.html'"));
  project.reject(/docs\/sw\.js: expected PRECACHE_ASSETS to be an explicit array/);
});

test('syntax errors in both the application modules and worker fail verification', t => {
  const project = fixture(t);
  for (const path of ['docs/js/app.js', 'docs/sw.js']) {
    project.edit(path, source => source + '\nconst invalid = ;\n');
  }
  project.reject(
    /docs\/js\/app\.js: JavaScript syntax check failed/,
    /docs\/sw\.js: JavaScript syntax check failed/,
  );
});

test('mandatory Spanish copy must be present in UI text and receipt sources', t => {
  const project = fixture(t);
  project.edit('docs/index.html', source => source.replace(
    /<p>Tu historial de ventas[^<]+<\/p>/, match => `<!-- ${match} -->`,
  ).replace('Documento no tributario', 'Documento interno'));
  project.edit('docs/js/core/receipt.js', source =>
    source.replace('Cotización referencial — Documento no tributario', 'Cotización referencial'));
  project.edit('docs/js/render/canvas-renderer.js', source =>
    source.replace('se guardan solo en tu dispositivo.', 'se guardan.'));
  project.reject(
    /docs\/index\.html: missing required Spanish copy: Tu historial de ventas/,
    /docs\/index\.html: missing required Spanish copy: Documento no tributario/,
    /docs\/js\/core\/receipt\.js: missing required Spanish copy: Cotización referencial/,
    /docs\/js\/render\/canvas-renderer\.js: missing required Spanish copy: Tus ventas/,
  );
});

test('secrets checks flag local credential files, credential values and unreviewed QR assets', t => {
  const project = fixture(t);
  const fakeToken = ['ghp', 'a'.repeat(36)].join('_');
  const fakeNumber = ['900', '000', '001'].join('-');
  project.write('.env.local', 'DEMO=1\n');
  project.write('sample-config.txt', `${fakeToken}\n${fakeNumber}\n`);
  project.edit('docs/assets/sample-qr.svg', source => source.replace('no válido', 'alterado'));
  project.write('docs/assets/payment-qr.svg', '<svg/>');
  const output = project.reject(
    /\.env\.local: secret-bearing file/,
    /sample-config\.txt: line 1 contains a provider credential/,
    /sample-config\.txt: line 2 contains a possible Peruvian mobile number/,
    /docs\/assets\/sample-qr\.svg: demo QR differs from the reviewed synthetic fixture/,
    /docs\/assets\/payment-qr\.svg: unreviewed payment QR asset/,
  );
  assert.ok(!output.includes(fakeToken));
  assert.ok(!output.includes(fakeNumber));
});
