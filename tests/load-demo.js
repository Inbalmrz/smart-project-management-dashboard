// Runs the script of demo/index.html in Node with a minimal stand-in for the browser.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'demo', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const exported = 'TODAY, seed, days, open, late, atRisk, used, taskUsed, progress, work, usage, paceGap, status, insights, ACT, VIEWS, render';

function loadDemo() {
  const element = () => ({
    innerHTML: '', textContent: '', hidden: true, open: false,
    children: {},
    querySelector(selector) { return (this.children[selector] ??= element()); },
    showModal() { this.open = true; },
    close() { this.open = false; },
    focus() {},
  });
  const page = element();
  const context = vm.createContext({
    document: { querySelector: s => page.querySelector(s), addEventListener() {} },
    FormData: class { constructor(form) { return Object.entries(form.values); } },
    setTimeout: () => 0,
    clearTimeout() {},
  });
  vm.runInContext(`${script}\n;globalThis.demo = { ${exported}, state: () => S };`, context);
  const demo = context.demo;
  const dialog = page.querySelector('#dlg');

  // Fills the open dialog form and submits it. Returns the error message, or '' when saved.
  demo.submit = values => {
    const error = dialog.querySelector('.err');
    error.textContent = '';
    dialog.querySelector('form').onsubmit({ preventDefault() {}, target: { values } });
    return error.textContent;
  };
  demo.project = () => demo.state().projects.find(p => p.id === demo.state().current);
  demo.page = () => page.querySelector('#app').innerHTML;
  return demo;
}

module.exports = { loadDemo };
