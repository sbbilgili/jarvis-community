// Runs an isolated copy of the file-mode app in real Chrome with synthetic speech.
// Test-only driver. No microphone permission, persistent profile or API key is needed.
import assert from 'node:assert/strict';
import {checkKeyboard,audit} from './keyboard.mjs';
import {checkWake} from './wake.mjs';
import {checkDocument,checkLocalText} from './document.mjs';
import {checkChat} from './chat.mjs';
import {checkPacks,checkSavedPacks} from './packs.mjs';
import {checkProfiles} from './profiles.mjs';
import {checkW01} from './w01-approval.mjs';
import {checkWork} from './work.mjs';
import {checkHistory} from './history.mjs';
import {checkReport} from './report.mjs';
import {checkCalendar} from './calendar.mjs';
import {checkModules} from './modules.mjs';
import {checkReschedule} from './reschedule.mjs';
import {checkReminderAlerts,checkReminderLists} from './reminder-alerts.mjs';
import {checkTaskReminders} from './task-reminders.mjs';
import {checkOptionalReminders} from './optional-reminders.mjs';
import {checkReminderTimes} from './reminder-times.mjs';
import {checkPlanLoad} from './plan-load.mjs';
import {checkWorkingDays} from './working-days.mjs';
import {checkWorkCalendar} from './work-calendar.mjs';
import {checkWorkload} from './workload.mjs';
import {checkStepHistory} from './step-history.mjs';
import {checkStepReport} from './step-report.mjs';
import {checkLists} from './checklists.mjs';
import {checkComparison} from './backup-diff.mjs';
import {checkRestore} from './restore-integrity.mjs';
import {checkNotes} from './notes.mjs';
import {checkBatch} from './batch.mjs';
import {checkSchedule} from './schedule.mjs';
import {checkRepeat} from './repeat.mjs';
import {checkSpaces} from './spaces.mjs';
import {chromium} from 'playwright-core';
import {once} from 'node:events';
import {makeServer} from '../server.mjs';
import {buildPilot,buildLevel,buildVoice} from './build-pilot.mjs';
import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

function simulateSpeech() {
  window.sessions = [];
  window.SpeechRecognition = class {
    start() { window.sessions.push(this); this.onstart(); }
    abort() { this.onerror({error:'aborted'}); this.onend(); }
  };
}

async function exercisePanel(manifest) {
  const el = selector => document.querySelector(selector);
  const tap = selector => el(selector).click();
  const say = text => {
    const mic = window.sessions.at(-1);
    mic.onresult({results:[[{transcript:text}]]});
    mic.onend();
  };
  const assert = (condition, step) => { if (!condition) throw new Error(step); };
  assert(document.documentElement.scrollWidth <= innerWidth + 1, 'panel-width');
  el('#text').value = 'Görev ekle Prova';
  tap('#send');
  assert(!el('#draft').hidden && !el('#tasks .row'), 'draft');
  tap('#confirm');
  assert(el('#tasks .row .name').textContent.includes('Prova'), 'save');
  const key = 'jarvis.community.v1.tasks';
  const saved = localStorage.getItem(key);
  assert(saved && JSON.parse(saved).tasks.length === 1, 'storage');
  tap('#voiceCheck');
  assert(el('dialog').open && !window.sessions.length, 'opt-in');
  assert(el('dialog').scrollWidth <= el('dialog').clientWidth + 1, 'dialog-width');
  tap('.check-go');
  say('Görev 1 sil');
  assert(el('.check-result').textContent.includes('mismatch'), 'unexpected-command');
  tap('.check-go');
  say('Saat kaç?');
  tap('.check-go');
  window.sessions.at(-1).onerror({error:'network'});
  assert(el('.check-result').textContent.includes('1/3 · network'), 'retry');
  for (const phrase of ['Görevlerimi göster','Kaç görevim kaldı?']) {
    tap('.check-go'); say(phrase);
  }
  assert(el('.check-result').textContent.includes('3/3') && el('.check-go').disabled, 'complete');
  assert(el('.check-preview').value.includes('attempts=2 | last_error=network'),'panel-retry-report');
  assert(!el('.check-preview').value.includes('Prova'),'panel-private-task');
  tap('#close');
  tap('#en'); tap('#voiceCheck'); tap('.check-go');
  assert(window.sessions.at(-1).lang === 'en-US', 'language');
  tap('#close'); say('Delete task 1');
  assert(el('#draft').hidden && localStorage.getItem(key) === saved, 'late-result');
  tap('#microphone');
  assert(el('dialog').open, 'independent-consent');
  tap('#body .primary');
  say('How many tasks are left?');
  assert(el('#headline').textContent === '1 open task', 'return-to-panel');
  // Conflicting interpretations and late approvals must not apply a deletion.
  tap('#microphone');
  const spoken = (...texts) => {
    const mic = window.sessions.at(-1);
    mic.onresult({results:[texts.map(transcript=>({transcript}))]});
    mic.onend();
  };
  spoken('Delete task one','Görev 1 sil');
  assert(!el('#draft').hidden && localStorage.getItem(key)===saved,'same-spoken-id');
  tap('#microphone');
  spoken('Confirm','Cancel');
  assert(!el('#draft').hidden && el('#info').textContent.includes('Ambiguous') &&
    localStorage.getItem(key)===saved,'ambiguous-approval');
  tap('#microphone');
  el('#text').value='Cancel';
  el('#text').dispatchEvent(new Event('input',{bubbles:true}));
  spoken('Confirm');
  assert(el('#text').value==='Cancel' && !el('#draft').hidden &&
    localStorage.getItem(key)===saved,'typing-wins');
  tap('#send');
  assert(el('#draft').hidden && localStorage.getItem(key)===saved,'text-cancel');
  assert(el('#panelMicWarning').hidden,'no-false-stop-warning');
  tap('#microphone');
  const beforeFailedStop=window.sessions.length;
  window.sessions.at(-1).abort=()=>{throw Error('PRIVATE DEVICE')};
  tap('#microphone');spoken('Delete task one');
  assert(!el('#panelMicWarning').hidden && el('#panelMicWarning').textContent.includes('could not be verified'),'failed-stop-warning');
  assert(!el('#panelMicWarning').textContent.includes('PRIVATE') && el('#draft').hidden &&
    localStorage.getItem(key)===saved && window.sessions.length===beforeFailedStop,'failed-stop-late-result');
  assert(document.documentElement.scrollWidth<=innerWidth+1,'failed-stop-width');
  tap('#voiceCheck');
  assert(document.activeElement===el('.check-go'),'check-focus');
  assert(!el('dialog #checkMicWarning').hidden,'check-warning-reopen');
  tap('.check-go');
  window.sessions.at(-1).abort=()=>{throw Error('PRIVATE')};
  tap('.check-go');say('What time is it?');
  assert(document.activeElement===el('.check-go') && el('.check-result').textContent.includes('0/3 · stop-unverified'),'check-stop');
  assert(el('dialog').scrollWidth<=el('dialog').clientWidth+1,'check-warning-width');
  tap('#close');
  assert(!el('#panelMicWarning').hidden,'check-warning-after-close');
  tap('#backups');
  assert(el('.backup-panel') && el('dialog').open, 'backup-dialog');
  assert(el('dialog').scrollWidth <= el('dialog').clientWidth + 1, 'backup-width');
  // Intercept the download only inside the disposable test profile.
  const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
  let blob,filename;
  try {
    URL.createObjectURL = file => {blob=file;return create.call(URL,file)};
    HTMLAnchorElement.prototype.click = function(){filename=this.download};
    tap('.backup-download');
  } finally {
    URL.createObjectURL=create;
    HTMLAnchorElement.prototype.click=click;
  }
  assert(blob && filename.endsWith('.json'), 'backup-export');
  const copy=JSON.parse(await blob.text());
  assert(copy.tasks.length===1 && copy.tasks[0].title==='Prova', 'backup-content');
  copy.tasks.push({title:'<b>Sample</b>',done:true});
  const selectFile=async()=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File([JSON.stringify(copy)],'sample.json',{type:'application/json'}));
    const field=el('.backup-file');
    field.files=transfer.files;
    await field.onchange();
  };
  await selectFile();
  assert(localStorage.getItem(key)===saved && !el('.backup-merge').disabled, 'backup-preview');
  assert(!el('.backup-rows b') && el('.backup-rows').textContent.includes('<b>Sample</b>'), 'literal-title');
  tap('.backup-actions .secondary');
  assert(localStorage.getItem(key)===saved && !el('dialog').open, 'backup-cancel');
  tap('#backups');await selectFile();tap('.backup-merge');
  const final=JSON.parse(localStorage.getItem(key));
  assert(final.tasks.length===2 && final.tasks[1].done && !el('dialog').open, 'backup-merge');
  tap('#backups');await selectFile();
  assert(el('.backup-merge').disabled && el('.backup-notice').textContent.includes('Skipped 2'), 'backup-repeat');
  tap('#close');
  const savedAfterRestore=localStorage.getItem(key);
  const send=value=>{el('#text').value=value;tap('#send')};
  send('Task summary');
  assert(el('#headline').textContent==='1 of 2 complete','summary-after-restore');
  tap('#extensions');
  const loadPack=async raw=>{
    const transfer=new DataTransfer();
    transfer.items.add(new File([raw],'workload.json',{type:'application/json'}));
    const field=el('.pack-file');
    field.files=transfer.files;
    await field.onchange();
  };
  await loadPack(manifest.replace('My workload','Confirm'));
  assert(el('.pack-apply').disabled && el('.pack-note').textContent.includes('taken'),'pack-guard');
  await loadPack(manifest);
  assert(el('.pack-preview').textContent.includes('Open tasks · 1'),'pack-preview');
  assert(el('dialog').scrollWidth <= el('dialog').clientWidth + 1,'pack-width');
  tap('.pack-apply');send('My workload');
  assert(el('#headline').textContent==='Open tasks · 1' && el('#info').textContent.includes('workload'),'pack-en');
  tap('#tr');send('İş yüküm');
  assert(el('#headline').textContent==='1 açık görev','pack-tr');
  tap('#examples');tap('.pack-example');
  assert(el('#text').value==='İş yüküm','pack-discovery');
  tap('#extensions');tap('.pack-disable');send('İş yüküm');
  assert(el('#info').textContent.includes('tanıyamadım'),'pack-off');
  assert(localStorage.getItem(key)===savedAfterRestore,'pack-preserves-items');
}

async function exercisePilot(){
  const el=id=>document.getElementById(id);
  const click=id=>el(id).click();
  const assert=(ok,label)=>{if(!ok)throw new Error(label)};
  const store=JSON.stringify(localStorage);
  const fits=()=>document.documentElement.scrollWidth<=innerWidth+1;
  assert(el('command').value.startsWith('Görev ekle') && fits(),'pilot-open');
  el('command').value='Görev ekle <b>demo</b>';click('submit');
  assert(!el('review').hidden && el('task').dataset.state==='empty','pilot-preview');
  assert(!el('changes').querySelector('b') && el('changes').textContent.includes('<b>'),'pilot-literal');
  el('compare').open=true;
  assert(el('comparison').textContent.includes('#12') && fits(),'spoken-demo');
  click('opposites');
  assert(el('comparison').dataset.result==='blocked' && !el('review').hidden,'opposites');
  el('first').value='Bana yirmi beş dakika sonra Mola';
  el('second').value='25 dakika sonra Mola';
  el('second').dispatchEvent(new Event('input',{bubbles:true}));
  assert(el('comparison').dataset.result==='matched' && fits(),'spoken-time');
  click('cancel');
  assert(el('task').dataset.state==='empty' && !el('entry').hidden,'pilot-cancel');
  click('submit');click('confirm');click('feedback');
  assert(el('report').open && !el('content').value.includes('<b>') && !el('content').value.includes('Mola'),'pilot-report');
  el('topic').value='recognition';el('topic').dispatchEvent(new Event('change'));
  assert(el('report').scrollWidth<=el('report').clientWidth+1,'report-width');
  const create=URL.createObjectURL,save=HTMLAnchorElement.prototype.click;
  let blob,name;
  try{
    URL.createObjectURL=value=>{blob=value;return create.call(URL,value)};
    HTMLAnchorElement.prototype.click=function(){name=this.download};
    click('download');
  }finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=save}
  assert(name.endsWith('.txt') && await blob.text()===el('content').value && el('content').value.endsWith('Topic = recognition'),'report-text');
  click('close');click('en');
  assert(el('command').value.startsWith('Rename task 1'),'pilot-language');
  assert(el('first').value.includes('Mola') && el('comparison').dataset.result==='matched','comparison-language');
  click('numbers');
  assert(el('first').value==='Complete task twelve' && fits(),'english-comparison');
  click('submit');click('confirm');
  assert(el('taskName').textContent==='Final rehearsal','pilot-rename');
  click('submit');click('confirm');click('submit');
  assert(el('score').textContent==='1 of 1 complete' && !el('finish').hidden && fits(),'pilot-complete');
  click('reset');
  assert(el('task').dataset.state==='empty' && el('command').value.startsWith('Add task'),'pilot-reset');
  assert(JSON.stringify(localStorage)===store,'pilot-isolation');
}


// Wait for File and Blob operations to finish instead of sampling a DOM snapshot.
async function check(browser, mode, target, width, manifest) {
  const page = await browser.newPage({viewport:{width, height:850}, reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push('unexpected network request');
  });
  let timer;
  try {
    await page.context().setOffline(true);
    if (mode === 'panel') await page.addInitScript(simulateSpeech);
    await page.goto(pathToFileURL(target).href);
    if (await page.evaluate(() => innerWidth) !== width) throw Error('width');
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('interaction timeout')), 30000);
    });
    await Promise.race([
      mode === 'panel' ? page.evaluate(exercisePanel, manifest) : page.evaluate(exercisePilot),
      timeout
    ]);
    if (mode !== 'panel') {
      await page.click('#submit');
      await page.click('#confirm');
      if (await page.getAttribute('#task','data-state') !== 'open') throw Error('pre-refresh');
    }
    await page.reload();
    if (mode === 'panel') {
      if (await page.locator('#tasks .row').count() !== 2) throw Error('refresh-persistence');
    } else if (await page.getAttribute('#task','data-state') !== 'empty') {
      throw Error('refresh-reset');
    }
    if (errors.length) throw Error(errors.join(', '));
    console.log('PASS Chrome · '+mode+' · '+width+'px · refresh · '+(mode==='panel'?'voice conflicts':'command comparison'));
  } catch (error) {
    throw new Error('Browser check '+mode+' at '+width+'px failed at '+error.message, {cause:error});
  } finally {
    clearTimeout(timer);
    await page.close();
  }
}

// Use a Web Audio signal as a stream. It is never routed to speakers or a physical mic.
function syntheticInput() {
  window.testInput = {mode:'tone', requests:0, streams:[]};
  Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
    value: async ({audio, video}) => {
      const fixture = window.testInput;
      fixture.requests++;
      if (audio !== true || video !== false) throw Error('constraints');
      if (fixture.mode === 'denied') throw new DOMException('test refusal','NotAllowedError');
      const ctx = new AudioContext();
      const source = ctx.createOscillator();
      const gain = ctx.createGain();
      const output = ctx.createMediaStreamDestination();
      gain.gain.value = fixture.mode === 'tone' ? 0.15 : 0;
      source.connect(gain);
      gain.connect(output);
      source.start();
      await ctx.resume();
      fixture.streams.push({ctx,stream:output.stream});
      return output.stream;
    }
  });
}

async function checkInput(browser, url, width, mode) {
  const page = await browser.newPage({viewport:{width, height:850}});
  const errors = [];
  const waitStatus = async status => {
    try {
      await page.getByText('input / '+status,{exact:true}).waitFor({timeout:11000});
    } catch {
      throw Error('Expected '+status+' but got '+await page.locator('#code').innerText()+' '+errors.join(' '));
    }
  };
  const checkClosed = async () => {
    const ended = await page.evaluate(async () => {
      const items=window.testInput.streams.splice(0);
      const closed = items.length===1 && items[0].stream.getAudioTracks()[0].readyState==='ended';
      for(const {ctx} of items)await ctx.close();
      return closed;
    });
    if (!ended) throw Error('Audio input was not released');
  };
  try {
    page.on('pageerror', error=>errors.push(error.message));
    page.on('request', req=>{
      const {origin,pathname,protocol}=new URL(req.url());
      if (protocol === 'data:' || protocol === 'file:') return;
      if (origin !== new URL(url).origin ||
          !['/level.html','/level.css','/input-meter.js','/level.js'].includes(pathname)) {
        errors.push('unexpected network request');
      }
    });
    if(url.startsWith('file:'))await page.context().setOffline(true);
    await page.addInitScript(syntheticInput);
    await page.goto(url);
    await waitStatus('ready');
    if (await page.evaluate(()=>window.testInput.requests!==0 || document.documentElement.scrollWidth>innerWidth+1))
      throw Error('Unexpected activity or overflow on open');
    await page.evaluate(value=>{window.testInput.mode=value},mode);
    await page.click('#toggle');
    await waitStatus('measuring');
    await page.click('#en');
    await waitStatus(mode==='tone' ? 'signal' : 'quiet');
    await checkClosed();
    if(await page.evaluate(()=>window.testInput.requests!==1 || document.documentElement.scrollWidth>innerWidth+1))
      throw Error('Language switch reopens mic or overflows');
    await page.click('#toggle');
    await waitStatus('measuring');
    await page.keyboard.press('Escape');
    await waitStatus('stopped');
    await checkClosed();
    await page.click('#toggle');
    await waitStatus('measuring');
    await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
    await waitStatus('stopped');
    await checkClosed();
    await page.evaluate(()=>{window.testInput.mode='denied'});
    await page.click('#toggle');
    await waitStatus('denied');
    await page.click('#tr');
    if ((await page.innerText('#status'))!=='Mikrofon izni yok') throw Error('language');
    if (errors.length) throw Error(errors.join(', '));
    console.log('PASS Chrome · input · '+width+'px · '+mode+' · release · cancel · pagehide · refusal');
  } finally {
    await page.close();
  }
}

// Simulated speech and a real browser download in a temporary profile.
async function checkVoice(browser,target,width,lang){
  const page=await browser.newPage({viewport:{width,height:820},acceptDownloads:true});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:'))errors.push('external request');
  });
  const go=()=>page.click('.check-go');
  const say=text=>page.evaluate(text=>{
    const mic=window.sessions.at(-1);
    mic.onresult({results:[[{transcript:text}]]});mic.onend();
  },text);
  const check=async expected=>{
    assert.ok((await page.textContent('.check-result')).includes(expected),expected);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'voice overflow');
  };
  const tr=lang==='tr';
  try{
    if(target.startsWith('file:'))await page.context().setOffline(true);
    await page.addInitScript(simulateSpeech);
    await page.goto(target);
    const original=await page.evaluate(()=>JSON.stringify(localStorage));
    assert.equal(await page.evaluate(()=>window.sessions.length),0);
    await check(tr?'tr-TR · 0/3':'en-US · 0/3');
    await go();await page.keyboard.press('Escape');
    await say('Delete task 1');
    await check('0/3 · stopped');
    await page.click('.check-restart');
    await go();await say(tr?'Saat kaç?':'What time is it?');
    await go();await page.evaluate(()=>window.sessions.at(-1).onerror({error:'network',message:'private'}));
    await check('1/3 · network');
    await go();await say(tr?'Görevlerimi göster':'List my tasks');
    await go();await say('Add task Private example');
    await check('2/3 · mismatch');
    await go();await say(tr?'Kaç görevim kaldı?':'How many tasks are left?');
    await check('3/3');
    assert.ok(await page.locator('.check-report summary').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Enter');
    const preview=await page.inputValue('.check-preview');
    assert.match(preview,/2 list \| passed \| attempts=2 \| last_error=network/);
    assert.match(preview,/3 count \| passed \| attempts=2 \| last_error=mismatch/);
    assert.doesNotMatch(preview,/private|example|stopped/i);
    await audit(page,'speech report '+lang);
    const [file]=await Promise.all([page.waitForEvent('download'),page.click('.check-download')]);
    assert.equal(await readFile(await file.path(),'utf8'),preview);
    const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
    assert.equal(file.suggestedFilename(),`Jarvis-Community-Voice-v${version}.txt`);
    await page.click('.check-restart');
    await go();
    await page.click(tr?'#en':'#tr');
    await say(tr?'Saat kaç?':'What time is it?');
    await check(tr?'en-US · 0/3':'tr-TR · 0/3');
    assert.equal(await page.inputValue('.check-preview'),'');
    assert.ok(await page.isHidden('.check-report'));
    // Move only this page's wall clock while the real deadline timer is still queued.
    await go();
    await page.evaluate(text=>{
      const now=Date.now;
      try{
        Date.now=()=>now()+18001;
        window.sessions.at(-1).onresult({results:[[{transcript:text}]]});
      }finally{Date.now=now}
    },tr?'What time is it?':'Saat kaç?');
    await check('0/3 · timeout');
    await page.click('.check-restart');
    // Capture just the recognition deadline in this disposable browser page.
    await page.evaluate(()=>{
      const original=window.setTimeout;
      window.setTimeout=function(fn,ms,...args){
        if(ms!==18000)return original.call(window,fn,ms,...args);
        window.setTimeout=original;
        window.expireRecognition=fn;
        return 0;
      };
    });
    await go();
    await page.evaluate(()=>{
      window.sessions.at(-1).abort=()=>{throw Error('PRIVATE')};
      window.expireRecognition();
    });
    await check('0/3 · timeout');
    await page.click('.check-report summary');
    const combined=await page.inputValue('.check-preview');
    assert.ok(combined.includes('last_error=timeout | stop_error=stop-unverified'));
    assert.doesNotMatch(combined,/PRIVATE/);
    const [report]=await Promise.all([page.waitForEvent('download'),page.click('.check-download')]);
    assert.equal(await readFile(await report.path(),'utf8'),combined);
    for(const failed of [true,false]){
      await go();
      await page.evaluate(failed=>{
        const mic=window.sessions.at(-1);
        if(failed)mic.abort=()=>{throw Error('PRIVATE DEVICE')};
        mic.onerror({error:'network',message:'PRIVATE NETWORK'});
      },failed);
      await say('PRIVATE RESULT');
      await check('0/3 · network');
      await page.click('.check-report summary');
      const network=await page.inputValue('.check-preview');
      assert.ok(network.includes('last_error=network'+(failed?' | stop_error=stop-unverified':'')+'\n'));
      assert.doesNotMatch(network,/PRIVATE|timeout/);
      const [txt]=await Promise.all([page.waitForEvent('download'),page.click('.check-download')]);
      assert.equal(await readFile(await txt.path(),'utf8'),network);
    }
    assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),original);
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome · voice · '+lang+' · '+width+'px · retries · private text excluded · TXT download · language reset');
  }finally{await page.close()}
}

const work = await mkdtemp(join(tmpdir(), 'jarvis-check-'));
let browser,server;
try {
  const dir = join(work, 'web');
  await cp(new URL('../web/',import.meta.url), dir, {recursive:true});
  const file = join(dir,'index.html');
  const pilot = join(dir,'pilot.html');
  const portable = join(work,'demo.html');
  await writeFile(portable, await buildPilot());
  const manifest = await readFile(new URL('../examples/workload.json',import.meta.url),'utf8');
  const chrome = process.env.CHROME_BIN ? {executablePath:process.env.CHROME_BIN} : {channel:'chrome'};
  browser = await chromium.launch({...chrome, headless:true});
  for (const [mode,target,width] of [
    ['panel',file,390], ['panel',file,1280], ['pilot',pilot,390],
    ['offline',portable,360], ['offline',portable,1280]
  ]) {
    await check(browser, mode, target, width, manifest);
  }
  await checkKeyboard(browser,file,portable);
  await checkPacks(browser,work,file,manifest);
  await checkWake(browser,work);
  await checkDocument(browser,work);
  await checkLocalText(browser,work);
  await checkChat(browser,work);
  const meter = join(work,'input.html');
  await writeFile(meter,await buildLevel());
  server = makeServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  await checkReschedule(browser,origin,work);
  await checkReminderAlerts(browser,origin);
  await checkReminderLists(browser,origin);
  await checkTaskReminders(browser,origin,work);
  await checkOptionalReminders(browser,origin,work);
  await checkReminderTimes(browser,origin,work);
  await checkPlanLoad(browser,origin,work);
  await checkWorkingDays(browser,origin,work);
  await checkWorkCalendar(browser,origin,work);
  await checkWorkload(browser,origin,work);
  await checkStepHistory(browser,origin,work);
  await checkStepReport(browser,origin,work);
  await checkLists(browser,origin,work);
  await checkComparison(browser,origin,work);
  await checkRestore(browser,origin);
  await checkNotes(browser,origin,work);
  await checkSavedPacks(chromium,chrome,work,origin);
  await checkProfiles(browser,origin,manifest);
  await checkModules(browser,origin,work);
  await checkSpaces(browser,origin,work);
  await checkRepeat(browser,origin,work);
  await checkSchedule(browser,origin,work);
  await checkBatch(browser,origin,work);
  await checkWork(browser,origin,work);
  await checkW01(browser,origin);
  await checkHistory(browser,origin,work);
  await checkReport(browser,origin,work);
  await checkCalendar(browser,origin,work);
  const voice=join(work,'voice.html');
  await writeFile(voice,await buildVoice());
  await checkVoice(browser,pathToFileURL(voice).href,360,'tr');
  await checkVoice(browser,origin+'/voice.html#en',1280,'en');
  const address = origin+'/level.html#en';
  await checkInput(browser, pathToFileURL(meter).href, 360, 'tone');
  await checkInput(browser, address, 1280, 'silent');
} finally {
  server?.close();
  await browser?.close();
  await rm(work,{recursive:true,force:true,maxRetries:4});
}
