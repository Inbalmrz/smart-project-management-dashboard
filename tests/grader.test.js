const test = require('node:test');
const assert = require('node:assert/strict');
const { grade, readCases } = require('../evals/grader');
const { loadDemo } = require('./load-demo');

test('there are at least 10 runnable eval cases', () => {
  assert.ok(readCases().filter(c => !c.skip).length >= 10);
});

test('every runnable eval case passes', () => {
  const demo = loadDemo();
  for (const c of readCases().filter(c => !c.skip)) assert.deepEqual(grade(demo, c), [], c.id);
});

test('the grader fails a deliberately wrong expectation', () => {
  const wrong = structuredClone(readCases()[0]);
  wrong.expect.insights = [];
  assert.notDeepEqual(grade(loadDemo(), wrong), []);
});

test('the grader fails a recommendation with an invented number', () => {
  const demo = loadDemo();
  const honest = demo.insights;
  demo.insights = p => honest(p).map(i => ({ ...i, why: i.why + ' צפוי איחור של 45 ימים.' }));
  assert.match(grade(demo, readCases()[0]).join(), /45/);
});
