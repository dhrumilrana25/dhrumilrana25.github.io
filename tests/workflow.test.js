'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const scenario = require('../workflow');

function play(events) {
  const sim=scenario();
  for(const event of events) sim.act(event);
  return sim.state();
}
test('a correction replaces the old name and forgetting removes both',()=>{
  assert.match(play(['correct']).draft,/Ari/);
  assert.doesNotMatch(play(['correct','forget']).draft,/Sam|Ari/);
});
test('a timeout and receipt require approval',()=>{
  assert.equal(play(['timeout','receipt']).status,'draft');
  assert.equal(play(['decline','sample','timeout']).status,'draft');
});
test('a change after approval needs fresh review, even after reversing the edit',()=>{
  for(const change of [['correct'],['forget'],['edit'],['edit','edit']]){
    const state=play(['approve',...change,'timeout','sample']);
    assert.equal(state.approved,false);
    assert.equal(state.status,'draft');
  }
});
test('a receipt can resolve an uncertain delivery without a second attempt',()=>{
  const sequence=['correct','approve','timeout','missing'];
  assert.equal(play(sequence).status,'waiting');
  assert.equal(play([...sequence,'receipt','timeout','missing']).status,'confirmed');
});
test('a user can revise a declined draft and request a fresh approval',()=>{
  const state=play(['decline','edit','approve','timeout']);
  assert.equal(state.status,'timeout');
  assert.equal(state.declined,false);
});
test('the direct delivery sample is confined to a fresh simulation',()=>{
  assert.equal(play(['sample']).status,'timeout');
  assert.equal(play(['review','sample']).status,'draft');
  assert.equal(play(['correct','sample']).approved,false);
});
test('replaying discards all earlier decisions',()=>{
  assert.deepEqual(play(['forget','approve','timeout','receipt','reset']),play([]));
});
