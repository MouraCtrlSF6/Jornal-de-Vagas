import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navigate } from '../../src/browser-utils.js';
import { launchOptions } from '../../src/runtime.js';
for (const [statuses, expected, pauses] of [[[200],200,0],[[503,200],200,1],[[503,503,200],200,2],[[503,503,503],503,2],[[403],403,0]]) {
  test('SDK HTTP ' + statuses.join('→'), async () => {
    let calls=0; const waits=[]; const urls=[];
    const page={ async goto(url, options) { urls.push(url); assert.equal(options.waitUntil,'domcontentloaded'); return {status:()=>statuses[calls++]}; } };
    const action=navigate(page,'https://example.org/jobs?q=developer',{wait:async ms=>waits.push(ms)});
    if(expected>=400) await assert.rejects(action,new RegExp('HTTP '+expected)); else assert.equal((await action).status,expected);
    assert.equal(calls,statuses.length); assert.deepEqual(waits,Array(pauses).fill(15000));
    assert.ok(urls.every(url=>url==='https://example.org/jobs?q=developer'));
  });
}
test('SDK transport failures propagate without retry',async()=>{
 let calls=0;await assert.rejects(navigate({async goto(){calls++;throw Error('transport');}},'https://example.org'),/transport/);assert.equal(calls,1);
});
test('browser always uses headed mode',()=>assert.equal(launchOptions().headless,false));
