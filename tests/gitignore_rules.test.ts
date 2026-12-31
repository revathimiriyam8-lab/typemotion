import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion .gitignore excludes node_modules and dist', () => {
  const gi = fs.readFileSync(path.resolve('.gitignore'), 'utf8');
  assert.match(gi, /node_modules/);
  assert.match(gi, /dist/);
});
