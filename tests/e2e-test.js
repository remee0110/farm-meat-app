const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const dir = path.join(__dirname, '..');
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

function bundleCardByName(name) {
  return Array.from(d.querySelectorAll('.bundle-card')).find(c => c.querySelector('h3').textContent === name);
}
function totalValue() { return d.querySelector('#request-total-value').textContent; }

check('2 bundle cards render', d.querySelectorAll('.bundle-card').length === 2);
const familyBox = bundleCardByName('Family Favorites Box');
check('family box card found', !!familyBox);
check('family box lists contents', !!familyBox && familyBox.textContent.includes('Ground Beef (80/20)') && familyBox.textContent.includes('Pork Chops'));
check('family box shows flat price', !!familyBox && familyBox.textContent.includes('$67.00'));
check('family box shows separately comparison', !!familyBox && familyBox.textContent.includes('Buying separately ~$73.25'));
check('total before bundle is brisket only', totalValue() === '$149.85');
addBtn(familyBox).click();
check('bundle in request list', d.querySelector('#request-list').textContent.includes('Family Favorites Box'));
check('adding bundle raises total by flat price', totalValue() === '$216.85');

const reserveBtn = d.querySelector('[data-add-id="share-quarter-beef"]');
check('reserve button exists', !!reserveBtn && reserveBtn.textContent.includes('Reserve with deposit'));
reserveBtn.click();
const reqList = d.querySelector('#request-list');
check('deposit line in list with deposit label', reqList.textContent.includes('Quarter Beef Share — deposit'));
check('deposit adds deposit amount only', totalValue() === '$416.85');
reserveBtn.click();
check('reserve again keeps deposit qty 1', totalValue() === '$416.85');
const shareLine = Array.from(reqList.querySelectorAll('li')).find(li => li.textContent.includes('Quarter Beef Share'));
const sharePlus = shareLine.querySelectorAll('.qty-controls button')[1];
sharePlus.click();
check('plus on deposit line keeps qty 1', totalValue() === '$416.85' && reqList.textContent.includes('Quarter Beef Share — deposit') && reqList.textContent.includes('× 1'));

const form = d.querySelector('#pickup-form');
form.requestSubmit();
const conf = d.querySelector('#confirmation');
check('empty submit shows Please add message', conf.hidden === false && /Please add/.test(conf.textContent));
check('empty submit is NOT a success', !/Request received/.test(conf.textContent));

d.querySelector('#buyer-name').value = 'Jane Doe';
d.querySelector('#buyer-name').dispatchEvent(new w.Event('input', { bubbles: true }));
check('typing clears the Please add message', conf.hidden === true);
d.querySelector('#buyer-phone').value = '205-555-0134';
  d.querySelector('#pickup-day').value = 'Saturday';
form.requestSubmit();
check('confirmation shows success', /Request received/.test(conf.textContent));
check('confirmation thanks buyer by name', conf.textContent.includes('Jane Doe'));
check('farmer preview present', conf.textContent.includes('What the farmer receives'));
check('farmer preview has name+phone', conf.textContent.includes('Jane Doe') && conf.textContent.includes('205-555-0134'));
check('farmer preview has Saturday pickup', conf.textContent.includes('Saturday, 9 AM'));
check('farmer preview has est total', /Est\. total ~\$/.test(conf.textContent));
check('confirmation lists bundle', conf.textContent.includes('Family Favorites Box'));
check('confirmation labels share line as deposit', conf.textContent.includes('Quarter Beef Share — deposit'));
check('confirmation total counts deposit only', conf.textContent.includes('$416.85'));
check('farmer preview labels deposit', conf.textContent.includes('Quarter Beef Share — deposit'));
check('request list cleared after send', d.querySelector('#request-empty').hidden === false);
check('sticky bar hidden after send', d.querySelector('#request-bar').hidden === true);
check('form fields cleared after send', d.querySelector('#buyer-name').value === '');

check('no bracketed placeholder text on page', !/\[|\]/.test(d.body.textContent));
check('farm story shows finished practices copy', d.querySelector('.farm-story').textContent.includes('dry-aged 10–14 days') && d.querySelector('.farm-story').textContent.includes('USDA-inspected'));
check('farm story shows guarantee line', d.querySelector('.farm-story').textContent.includes("we'll make it right"));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
