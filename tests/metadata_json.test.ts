import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion metadata.json is valid JSON', () => {
  const meta = JSON.parse(fs.readFileSync(path.resolve('metadata.json'), 'utf8'));
  assert.equal(typeof meta, 'object');
  assert.ok(meta !== null);
});
