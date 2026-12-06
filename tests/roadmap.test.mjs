import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {roadmap} from '../site/src/roadmap.mjs';
import {locales} from '../site/src/i18n.mjs';

test('curated roadmap agrees with the delivery board and has translated statuses/content', async () => {
  const board = await readFile(new URL('../TASKS.md',import.meta.url),'utf8');
  const seen = new Set();
  for (const item of roadmap) {
    assert.equal(seen.has(item.id),false); seen.add(item.id);
    const match = new RegExp(`^- \\[([ x])\\] ${item.task}\\b`,'m').exec(board);
    assert.ok(match, `${item.task} exists in owner plan`);
    assert.equal(match[1] === 'x', item.status === 'available', `${item.task} public status matches board`);
    for (const locale of Object.values(locales)) {
      for (const key of ['roadmap_' + item.status,'roadmap_' + item.id + 'Title','roadmap_' + item.id + 'Desc']) assert.ok(locale[key]?.trim(), key);
    }
  }
});
