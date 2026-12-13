// Test-only tools. No driver or audit code is bundled in the application.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import axe from 'axe-core';

export async function audit(page, state) {
  if(!await page.evaluate(()=>Boolean(window.axe)))await page.evaluate(axe.source);
  const result = await page.evaluate(async () => {
    const {violations, passes} = await window.axe.run(document, {
      runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
      resultTypes: ['violations','passes']
    });
    return {
      passed: passes.length,
      issues: violations.map(({id,nodes}) => [id,nodes.map(n => [n.target,n.failureSummary])])
    };
  });
  assert.ok(result.passed > 0, state+' audit did not run');
  assert.deepEqual(result.issues, [], state+' '+JSON.stringify(result.issues));
}

async function keyboardJourney(browser,target,width,panel) {
  const name = (panel?'panel':'offline')+' · '+width+'px';
  const page = await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {if(/^https?:/.test(r.url()))errors.push('unexpected request')});
  const press = key => page.keyboard.press(key);
  const hasFocus = selector => page.evaluate(s => document.activeElement.matches(s),selector);
  async function expectFocus(selector) {
    const active = await page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
    assert.ok(await hasFocus(selector), name+' expected '+selector+', focused '+active);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), name+' horizontal overflow');
  }
  async function tabTo(selector) {
    for(let i=0;i<25 && !(await hasFocus(selector));i++)await press('Tab');
    await expectFocus(selector);
  }
  async function approve(origin) {
    await expectFocus('#cancel');
    await press('Tab');
    await expectFocus('#confirm');
    await press('Enter');
    await expectFocus(origin);
  }
  try {
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(target).href);
    // Evaluate in this disposable document. Leave the distributable and its CSP intact.
    await audit(page,name+' start');
    const input = panel?'#text':'#command';
    const shortcut = 'a.skip[href="'+input+'"]';
    await press('Tab');
    await expectFocus(shortcut);
    await press('Enter');
    await expectFocus(input);
    if(panel)await page.keyboard.insertText('Görev ekle Sunum');
    const phrase = await page.inputValue(input);
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter'); // held key, same physical press
    await page.keyboard.up('Enter');
    await expectFocus('#cancel');
    await audit(page,name+' preview');
    await press('Escape');
    await expectFocus(input);
    if(panel) {
      assert.equal(await page.locator('#tasks .row').count(),0);
      await page.keyboard.insertText(phrase);
    } else {
      assert.equal(await page.inputValue(input),phrase);
      assert.equal(await page.getAttribute('#task','data-state'),'empty');
    }
    await press('Enter');
    await approve(input);
    if(panel) {
      const toggle = '#task-1-toggle';
      await tabTo(toggle);
      await press('Enter');
      await approve(toggle);
      assert.equal(await page.locator('#tasks .row.done').count(),1);
      await press('Tab');
      await expectFocus('#task-1-rename');
      await press('Enter');
      await expectFocus('#dialog input');
      await press('Escape');
      await page.locator('#dialog').waitFor({state:'hidden'});
      await expectFocus('#task-1-rename');
      await press('Tab');
      await expectFocus('#task-1-remove');
      await press('Enter');
      await expectFocus('#cancel');
      await press('Escape');
      await expectFocus('#task-1-remove');
      assert.equal(await page.locator('#tasks .row').count(),1);
      await press('Enter');
      await approve('#addTask');
      assert.equal(await page.locator('#tasks .row').count(),0);
    } else {
      assert.equal(await page.getAttribute('#task','data-state'),'open');
      await press('Enter');
      await expectFocus('#cancel');
      await tabTo('#feedback');
      await press('Enter');
      await page.locator('#report').waitFor({state:'visible'});
      await press('Escape');
      await page.locator('#report').waitFor({state:'hidden'});
      await expectFocus('#feedback');
      assert.ok(await page.isVisible('#review'));
      await press('Escape');
      await expectFocus(input);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · keyboard · '+name+' · axe start and preview');
  } finally {
    await page.close();
  }
}

export async function checkKeyboard(browser,panel,practice) {
  for(const width of [360,1280]){
    await keyboardJourney(browser,panel,width,true);
    await keyboardJourney(browser,practice,width,false);
  }
}
