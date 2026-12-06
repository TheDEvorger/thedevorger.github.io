import test from 'node:test';
import assert from 'node:assert/strict';
import {technologyAtlas} from '../site/src/atlas.mjs';
test('atlas counts primary language once including forks, archives and unknown labels', () => {
  const repos = [{language:'C#'}, {language:'JavaScript', fork:true}, {language:'C#', archived:true}, {language:''}];
  assert.deepEqual(technologyAtlas(repos), [{language:'C#', count:2, share:0.5}, {language:'', count:1, share:0.25}, {language:'JavaScript', count:1, share:0.25}]);
  assert.equal(repos.length, 4);
  assert.deepEqual(technologyAtlas([]), []);
});
