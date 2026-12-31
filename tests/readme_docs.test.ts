import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion README.md documents project title and installation', () => {
  const readme = fs.readFileSync(path.resolve('README.md'), 'utf8');
  assert.match(readme, /TypeMotion/);
  assert.match(readme, /## Installation/);
});
