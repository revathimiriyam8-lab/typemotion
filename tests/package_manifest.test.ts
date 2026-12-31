import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion package.json defines required scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
  assert.ok(pkg.scripts?.dev);
  assert.ok(pkg.scripts?.build);
  assert.ok(pkg.scripts?.test);
});
