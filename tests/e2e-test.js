const fs = require('fs');
const { JSDOM } = require('jsdom');
const dir = '/home/hatch/workspace/farm-build-001';
const html = fs.readFileSync(dir + '/index.html', 'utf8');
const js = fs.readFileSync(dir + '/app.js', 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.HTMLElement.prototype.scrollIntoView = function () {};
w.eval(js);
w.document.dispatchEvent(new w.Event('DOMContentLoaded', { bubbles: true }));
const d = w.document;
let pass = 0, fail = 0;
function check(name, cond) { if (cond) { pass++; console.log('PASS  ' + name); } else { fail++; console.log('FAIL  ' + name); } }
function cardByName(name) {
  return Array.from(d.querySelectorAll('.product-card')).find(c => c.querySelector('h3').textContent === name);
}
function addBtn(card) { return card.querySelector('.add-btn'); }

check('10 product cards render', d.querySelectorAll('.product-card').length === 10);
const brisket = cardByName('Beef Brisket');
check('brisket card found', !!brisket);
check('brisket shows "Only 3 left"', brisket && brisket.textContent.includes('Only 3 left'));
const nyStrip = cardByName('Filet Mignon');
check('sold-out card exists', !!nyStrip && nyStrip.classList.contains('sold-out'));
check('sold-out Add disabled', !!nyStrip && addBtn(nyStrip).disabled === true);

for (let i = 0; i < 5; i++) addBtn(brisket).click();
const listText = d.querySelector('#request-list').textContent;
check('brisket capped at 3 in list', listText.includes('Beef Brisket') && listText.includes('× 3'));
check('brisket button says cap reached', addBtn(brisket).textContent.includes("That's all that's left"));
const bar = d.querySelector('#request-bar');
check('sticky bar visible with count 3', bar.hidden === false && bar.textContent.includes('(3)'));

const form = d.querySelector('#pickup-form');
form.requestSubmit();
const conf = d.querySelector('#confirmation');
check('empty submit shows Please add message', conf.hidden === false && /Please add/.test(conf.textContent));
check('empty submit is NOT a success', !/Request received/.test(conf.textContent));

d.querySelector('#buyer-name').value = 'Jane Doe';
d.querySelector('#buyer-phone').value = '205-555-0134';
  d.querySelector('#pickup-day').value = 'Saturday';
form.requestSubmit();
check('confirmation shows success', /Request received/.test(conf.textContent));
check('confirmation thanks buyer by name', conf.textContent.includes('Jane Doe'));
check('farmer preview present', conf.textContent.includes('What the farmer receives'));
check('farmer preview has name+phone', conf.textContent.includes('Jane Doe') && conf.textContent.includes('205-555-0134'));
check('farmer preview has Saturday pickup', conf.textContent.includes('Saturday, 9 AM'));
check('farmer preview has est total', /Est\. total ~\$/.test(conf.textContent));
check('request list cleared after send', d.querySelector('#request-empty').hidden === false);
check('sticky bar hidden after send', d.querySelector('#request-bar').hidden === true);
check('form fields cleared after send', d.querySelector('#buyer-name').value === '');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
