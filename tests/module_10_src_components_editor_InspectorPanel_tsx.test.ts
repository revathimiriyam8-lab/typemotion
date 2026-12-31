import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('TypeMotion module src/components/editor/InspectorPanel.tsx exists and is non-empty', () => {
  const target = path.resolve('src/components/editor/InspectorPanel.tsx');
  assert.ok(fs.existsSync(target));
  const body = fs.readFileSync(target, 'utf8').trim();
  assert.ok(body.length > 0);
});
