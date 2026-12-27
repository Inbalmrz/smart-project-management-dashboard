const test = require('node:test');
const assert = require('node:assert/strict');
const { loadDemo } = require('./load-demo');

const task = (over = {}) => ({ id: 1, name: 'משימה', owner: 'א', opened: '2026-12-01', due: '2027-02-01', status: 'בתהליך', pct: 0, planned: 10, blocker: '', ...over });

test('a task due yesterday is late, a task due today is not', () => {
  const d = loadDemo();
  assert.equal(d.late(task({ due: '2026-12-26' })), true);
  assert.equal(d.late(task({ due: '2026-12-27' })), false);
  assert.equal(d.late(task({ due: '2026-12-26', status: 'הושלם' })), false);
});

test('at risk: due within 3 days under 50%, or blocked and due within 7 days', () => {
  const d = loadDemo();
  assert.equal(d.atRisk(task({ due: '2026-12-30', pct: 40 })), true);
  assert.equal(d.atRisk(task({ due: '2026-12-31', pct: 40 })), false);
  assert.equal(d.atRisk(task({ due: '2026-12-30', pct: 50 })), false);
  assert.equal(d.atRisk(task({ due: '2027-01-03', pct: 90, status: 'חסום' })), true);
});

test('completing the fourth milestone raises progress from 60% to 80%', () => {
  const d = loadDemo(), p = d.project();
  assert.equal(d.progress(p), 60);
  p.milestones[3].done = true;
  assert.equal(d.progress(p), 80);
});

test('missing data is reported as missing, not as zero', () => {
  const d = loadDemo(), p = { ...d.project(), budget: null, milestones: [], tasks: [] };
  assert.equal(d.usage(p), null);
  assert.equal(d.progress(p), null);
  assert.equal(d.work(p), null);
  d.project().budget = null;
  d.state().view = 'overview';
  d.render();
  assert.match(d.page(), /אין נתוני תקציב/);
});

test('reporting 2 hours updates the totals', () => {
  const d = loadDemo();
  d.ACT.addHours();
  assert.equal(d.submit({ person: 'א', date: '2026-12-27', taskId: '1', hours: '2', note: '' }), '');
  assert.equal(d.used(d.project()), 50.5);
  assert.equal(d.usage(d.project()), 63);
});

test('invalid hour reports are rejected and nothing is saved', () => {
  const d = loadDemo();
  const report = over => { d.ACT.addHours(); return d.submit({ person: 'א', date: '2026-12-27', taskId: '1', hours: '1', note: '', ...over }); };
  assert.notEqual(report({ date: '2026-12-28' }), '');
  assert.notEqual(report({ hours: '0.1' }), '');
  assert.notEqual(report({ hours: '25' }), '');
  assert.equal(d.used(d.project()), 48.5);
});

test('task form: required fields, date order and blocker are enforced', () => {
  const d = loadDemo();
  const save = over => { d.ACT.editTask(''); return d.submit({ name: 'חדשה', owner: 'א', due: '2027-01-10', status: 'טרם התחיל', priority: 'בינונית', pct: '0', planned: '0', blocker: '', ...over }); };
  assert.notEqual(save({ name: '' }), '');
  assert.notEqual(save({ due: '2026-12-01' }), '');
  assert.notEqual(save({ status: 'חסום' }), '');
  assert.equal(d.project().tasks.length, 6);
  assert.equal(save(), '');
  assert.equal(d.project().tasks.length, 7);
});

test('a date change from a meeting applies only after approval and can be undone', () => {
  const d = loadDemo(), date = () => d.project().milestones[3].date;
  assert.equal(date(), '2027-01-11');
  d.ACT.approve('1');
  assert.equal(date(), '2027-01-15');
  d.ACT.undo('1');
  assert.equal(date(), '2027-01-11');
});

test('closing a risk lowers the open count by one', () => {
  const d = loadDemo(), count = () => d.project().risks.filter(r => r.open).length;
  d.ACT.toggleRisk('1');
  assert.equal(count(), 1);
});

test('retainer at 80% shows an alert', () => {
  const d = loadDemo(), s = d.state();
  s.projects[0].hours = [{ taskId: 1, person: 'א', date: '2026-12-02', hours: 16 }];
  s.view = 'clients';
  d.render();
  assert.match(d.page(), /16 מתוך 20 \(80%\), יתרה 4/);
  assert.match(d.page(), /התראה/);
});

test('user text is escaped on screen', () => {
  const d = loadDemo();
  d.project().tasks[0].name = '<img src=x onerror=alert(1)>';
  d.state().view = 'tasks';
  d.render();
  assert.doesNotMatch(d.page(), /<img/);
});

test('every screen renders for every demo project', () => {
  const d = loadDemo();
  for (const p of d.state().projects) {
    for (const view of Object.keys(d.VIEWS)) {
      Object.assign(d.state(), { current: p.id, view });
      d.render();
      assert.doesNotMatch(d.page(), /undefined|NaN/, `${p.code} ${view}`);
    }
  }
});
