// Runs an isolated copy of the file-mode app in real Chrome with synthetic speech.
// Test-only driver. No microphone permission, persistent profile or API key is needed.
import {chromium} from 'playwright-core';
import {buildPilot} from './build-pilot.mjs';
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
  click('cancel');
  assert(el('task').dataset.state==='empty' && !el('entry').hidden,'pilot-cancel');
  click('submit');click('confirm');click('feedback');
  assert(el('report').open && !el('content').value.includes('<b>'),'pilot-report');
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
    console.log('PASS Chrome · '+mode+' · '+width+'px · refresh');
  } catch (error) {
    throw new Error('Browser check '+mode+' at '+width+'px failed at '+error.message, {cause:error});
  } finally {
    clearTimeout(timer);
    await page.close();
  }
}

const work = await mkdtemp(join(tmpdir(), 'jarvis-check-'));
let browser;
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
} finally {
  await browser?.close();
  await rm(work,{recursive:true,force:true,maxRetries:4});
}
