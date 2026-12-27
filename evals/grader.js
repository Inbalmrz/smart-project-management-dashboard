// Grades the recommendations of the demo against cases.yaml.
//   node evals/grader.js            run and print
//   node evals/grader.js --check    also fail if the pass rate dropped (used in CI)
//   node evals/grader.js --record   also add a row to history.csv
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { isDeepStrictEqual } = require('util');
const { loadDemo } = require('../tests/load-demo');

const file = name => path.join(__dirname, name);
const readCases = () => JSON.parse(fs.readFileSync(file('cases.yaml'), 'utf8').replace(/^#.*$/gm, ''));
const numbers = text => String(text).match(/\d+(\.\d+)*/g) ?? [];

// Returns a list of failures; an empty list means the case passed.
function grade(demo, c) {
  const p = { budget: null, milestones: [], tasks: [], risks: [], hours: [], ...structuredClone(c.input) };
  p.tasks = p.tasks.map(t => ({ opened: '2026-11-01', blocker: '', ...t }));
  const [label, , reason] = demo.status(p);
  const found = demo.insights(p);
  // The demo runs in its own JavaScript context; a JSON round trip makes its values comparable.
  const actual = JSON.parse(JSON.stringify({
    status: label, reason, insights: found.map(i => i.title),
    usage: demo.usage(p), work: demo.work(p), progress: demo.progress(p),
  }));
  const failures = [];
  // Facts: exact comparison.
  for (const [key, want] of Object.entries(c.expect)) {
    if (!isDeepStrictEqual(actual[key], want)) failures.push(`${key}: expected ${JSON.stringify(want)}, got ${JSON.stringify(actual[key])}`);
  }
  // Wording rubric: every recommendation explains itself, cites a source and invents no numbers.
  const known = new Set(numbers(JSON.stringify([
    p.tasks.map(t => [t.name, t.pct, t.blocker, t.due.split('-').reverse().join('.')]),
    p.risks.map(r => r.text), demo.usage(p), demo.work(p),
  ])));
  for (const i of found) {
    if (!i.title || !i.why || !i.action) failures.push(`${i.title}: missing problem, reason or action`);
    const sourced = p.tasks.some(t => t.id === i.task) || p.risks.some(r => r.id === i.risk) || (i.view === 'hours' && p.hours.length > 0);
    if (!sourced) failures.push(`${i.title}: no existing record behind it`);
    const invented = numbers(i.why).filter(n => !known.has(n));
    if (invented.length) failures.push(`${i.title}: numbers not in the data: ${invented.join(', ')}`);
  }
  return failures;
}

function main(args) {
  const demo = loadDemo();
  const cases = readCases();
  const runnable = cases.filter(c => !c.skip);
  let passed = 0;
  for (const c of cases) {
    if (c.skip) { console.log(`SKIP  ${c.id}: ${c.skip}`); continue; }
    const failures = grade(demo, c);
    if (!failures.length) passed++;
    console.log(`${failures.length ? 'FAIL' : 'PASS'}  ${c.id}${failures.map(f => '\n        ' + f).join('')}`);
  }
  const rate = Math.round((1000 * passed) / runnable.length) / 10;
  console.log(`\n${passed}/${runnable.length} passed (${rate}%), ${cases.length - runnable.length} skipped`);

  const history = file('history.csv');
  const rows = fs.existsSync(history) ? fs.readFileSync(history, 'utf8').trim().split(/\r?\n/).slice(1) : [];
  if (args.includes('--check') && rows.length) {
    const last = Number(rows.at(-1).split(',')[2]);
    if (rate < last) { console.log(`Pass rate dropped from ${last}%`); process.exitCode = 1; }
  }
  if (args.includes('--record')) {
    if (!fs.existsSync(history)) fs.writeFileSync(history, 'date,version,pass_rate,tokens\n');
    const version = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    // No model is called by the demo, so tokens are 0.
    fs.appendFileSync(history, `${new Date().toISOString().slice(0, 10)},${version},${rate},0\n`);
  }
  if (passed < runnable.length) process.exitCode = 1;
}

module.exports = { grade, readCases };
if (require.main === module) main(process.argv.slice(2));
