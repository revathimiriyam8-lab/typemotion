import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion vite.config.ts exists and defines configuration', () => {
  const content = fs.readFileSync(path.resolve('vite.config.ts'), 'utf8');
  assert.match(content, /defineConfig/);
});
