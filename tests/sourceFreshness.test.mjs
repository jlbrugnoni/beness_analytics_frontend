import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceChanged} from '../src/constants/sourceFreshness.mjs';
import {sourceFreshnessTranslations} from '../src/i18n/sourceFreshness.mjs';
test('source freshness distinguishes committed changes from new check times',()=>{
 assert.equal(sourceChanged({version:'same',checked_at:'old'},{version:'same',checked_at:'new'}),false);
 assert.equal(sourceChanged({version:'old'},{version:'new'}),true);
 assert.equal(sourceChanged({version:'old'},null),false);
 assert.equal(sourceChanged(null,{version:'new'}),false);
 assert.equal(sourceChanged({version:'same',needs_refresh:true},{version:'same'}),true);
});
test('update and historical closure warnings are available in both languages',()=>{
 assert.deepEqual(Object.keys(sourceFreshnessTranslations.en).sort(),Object.keys(sourceFreshnessTranslations.es).sort());
 for(const state of ['changed','removed','legacy'])assert.ok(sourceFreshnessTranslations.es[`fresh.closure.${state}`]);
});
