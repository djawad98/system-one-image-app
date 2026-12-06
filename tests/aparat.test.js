import assert from 'node:assert/strict';
import { uuidFromUrl, findPreview, directPreview } from '../src/lib/aparat.js';

const img = 'https://live.cdn.asset.aparatsport.ir/b72fc6ed6d15e46c09a0606135dcd436/preview/aparatsport8_large.jpg?71042';
assert.equal(directPreview(img), img);
assert.equal(directPreview('https://www.aparatsport.com/m/abc'), null);
assert.equal(directPreview('https://evil.com/x/preview/a.jpg'), null);

assert.equal(uuidFromUrl('https://www.aparatsport.com/m/fKqfbda805A3EA9'), 'fKqfbda805A3EA9');
assert.equal(uuidFromUrl('https://aparatsport.ir/m/abc123/some-title'), 'abc123');
assert.throws(() => uuidFromUrl('https://evil.com/m/abc'));
assert.throws(() => uuidFromUrl('https://www.aparatsport.com/tag/x'));
const home = { data: { attributes: [{}, { data: [{ match_detail: [{ uuid: 'a', thumb_website: 'A' }, { uuid: 'b', thumb_website: 'B' }] }] }] } };
assert.equal(findPreview(home, 'b'), 'B');
assert.equal(findPreview(home, 'z'), null);
console.log('ok');
