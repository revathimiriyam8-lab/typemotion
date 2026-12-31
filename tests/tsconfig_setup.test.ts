import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion tsconfig.json configures react-jsx', () => {
  const raw = fs.readFileSync(path.resolve('tsconfig.json'), 'utf8');
  assert.match(raw, /compilerOptions/);
  assert.match(raw, /react-jsx/);
});
