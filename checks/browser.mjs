// Runs an isolated copy of the file-mode app in real Chrome with synthetic speech.
// No browser profile, microphone permission, package install or API key is needed.
import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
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
  try {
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
    document.body.dataset.check = 'pass';
  } catch (error) {
    document.body.dataset.check = 'fail';
    document.body.dataset.step = error.message;
  }
}

const work = await mkdtemp(join(tmpdir(), 'jarvis-check-'));
try {
  const dir = join(work, 'web');
  await cp(new URL('../web/',import.meta.url), dir, {recursive:true});
  const file = join(dir,'index.html');
  const manifest=await readFile(new URL('../examples/workload.json',import.meta.url),'utf8');
  const argument=JSON.stringify(manifest).replaceAll('<','\\u003c');
  const html = (await readFile(file,'utf8'))
    .replace('<head>', () => '<head><script>(' + simulateSpeech.toString() + ')()</script>')
    .replace('</body>', () => '<script>(' + exercisePanel.toString() + ')(' + argument + ')</script></body>');
  await writeFile(file, html);
  for (const width of [390,1280]) {
    const {stdout} = await promisify(execFile)(process.env.CHROME_BIN || 'google-chrome', [
      '--headless', '--disable-background-networking', '--no-first-run', '--disable-extensions',
      '--no-default-browser-check', '--disable-sync', '--disable-gpu',
      '--user-data-dir=' + join(work,'profile-'+width), '--window-size='+width+',850',
      '--virtual-time-budget=5000','--dump-dom',pathToFileURL(file).href
    ],{timeout:30000,maxBuffer:2*1024*1024});
    if (!stdout.includes('data-check="pass"')) {
      const step=stdout.match(/data-step="([^"]{1,120})"/)?.[1] || 'page did not complete';
      throw new Error('Browser check at '+width+'px failed at '+step);
    }
    console.log('PASS Chrome, requested width '+width+'px, simulated speech, local backup and extensions');
  }
} finally {
  await rm(work,{recursive:true,force:true,maxRetries:4});
}
