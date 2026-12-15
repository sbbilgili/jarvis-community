// The exercise is bundled exactly like the download. Only the test page gets fake devices.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {simulateConversation} from './talk.mjs';
import {audit} from './keyboard.mjs';

export async function checkVoicePractice(browser,folder){
  for(const [lang,width] of [['tr',360],['en',1280]]){
    const name='guided voice · '+lang+' · '+width+'px';
    const p=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
    const errors=[];
    p.setDefaultTimeout(6000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')});
    try{
      await p.addInitScript(simulateConversation);
      await p.addInitScript(()=>{
        window.permission=new EventTarget();
        window.permission.state='granted';
        Object.defineProperty(navigator,'permissions',{configurable:true,value:{
          query:async()=>{window.queries=(window.queries||0)+1;return window.permission}
        }});
      });
      await p.clock.install();
      await p.context().setOffline(true);
      await p.goto(pathToFileURL(join(folder,'talk.html')).href);
      const click=id=>p.click('#'+id),count=()=>p.evaluate(()=>window.inputs.length);
      const speak=text=>p.evaluate(value=>window.sayToChat(value),text);
      const stopped=async()=>{assert.ok(await p.isHidden('#stopPractice'));assert.ok(await p.isVisible('#simulate'))};
      const start=async()=>{await click('withMic');await click('startPractice')};
      const tr=lang==='tr',lines=tr?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
      if(!tr)await click('en');
      assert.equal(await p.getAttribute('#single','aria-pressed'),'true');
      await p.fill('.chat-input','Draft');
      await click('guided');await click('simulate');
      await p.clock.runFor(12500);await stopped();
      assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);assert.equal(await count(),0);
      await click('single');assert.equal(await p.inputValue('.chat-input'),'Draft');
      await click('guided');await click('withMic');
      assert.equal(await p.getAttribute(':focus','id'),'cancelPractice');
      await audit(p,name+' consent');await p.keyboard.press('Enter');await stopped();assert.equal(await count(),0);
      await click('withMic');await p.check('#practiceRead');await click('startPractice');
      for(const [i,line] of lines.entries()){
        assert.equal(await count(),i+1);
        await p.evaluate(text=>window.inputs.at(-1).onresult({results:[[{transcript:text}]]}),line);
        assert.equal(await p.evaluate(()=>window.outputs.length),i);
        await p.evaluate(()=>window.inputs.at(-1).onend());
        assert.equal(await p.evaluate(()=>window.outputs.length),i+1);
        assert.ok(await p.evaluate(()=>window.outputs.at(-1).voice.localService));
        if(i===0)await audit(p,name+' stop');
        assert.equal(await count(),i+1);
        await p.evaluate(()=>window.outputs.at(-1).onend());await p.clock.runFor(650);
      }
      await stopped();assert.equal(await count(),3);
      assert.ok((await p.textContent('#practiceLog')).includes(tr?'iki çatıyı':'rooftops'));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await audit(p,name+' results');
      console.log('PASS Chrome · '+name+' · offline simulation, separate consent, 3 replies, local voice, draft, axe');
      await start();await p.keyboard.press('Escape');await speak(lines[0]);await stopped();
      await start();await speak('Onaylıyorum');await stopped();assert.equal(await p.locator('#practiceLog strong').count(),0);
      await start();await speak(lines[0]);
      await p.evaluate(()=>{permission.state='denied';permission.dispatchEvent(new Event('change'))});
      await p.clock.runFor(3000);await stopped();assert.equal(await count(),6);
      await p.evaluate(()=>{permission.state='granted';permission.dispatchEvent(new Event('change'))});
      await start();await p.evaluate(()=>window.dispatchEvent(new Event('offline')));await stopped();
      assert.ok(await p.evaluate(()=>window.inputs.at(-1).cancelled));
      await start();await p.clock.runFor(18100);await stopped();
      await start();await click('stopPractice');await speak(lines[0]);await stopped();
      await start();await p.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
      });
      await stopped();await start();await click(tr?'en':'tr');await speak(lines[0]);
      assert.ok(await p.isHidden('#practice'));assert.equal(await p.inputValue('.chat-input'),'');
      await p.clock.runFor(61500);
      assert.equal(await count(),11);
      await p.reload();assert.equal(await count(),0);assert.equal(await p.getAttribute('#single','aria-pressed'),'true');
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · stop, late input, mismatch, revocation, disconnect, timeout, visibility, F5');

      if(!tr)await click('en');
      await click('guided');
      const text=()=>p.inputValue('#timingText');
      const optIn=async()=>{
        assert.equal(await p.isChecked('#practiceTiming'),false);
        await p.focus('#practiceTiming');await p.keyboard.press('Space');
        assert.ok(await p.isChecked('#practiceTiming'));
      };
      const empty=async()=>{
        assert.ok(await p.isHidden('#timingReport'));assert.equal(await text(),'');
      };
      await click('simulate');await click('stopPractice');await empty();
      await optIn();await click('simulate');await empty();
      await p.clock.runFor(12500);
      const sample=await text();
      assert.match(sample,/mode=simulation/);assert.match(sample,/completed=3\/3/);
      assert.equal(await count(),0);assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);
      await click('timingSummary');await audit(p,name+' local timing report');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const [file]=await Promise.all([p.waitForEvent('download'),click('timingSave')]);
      assert.match(file.suggestedFilename(),/^Jarvis-Community-Practice-v[\d.]+\.txt$/);
      assert.equal(await readFile(await file.path(),'utf8'),sample);
      await click('timingClear');await empty();
      assert.equal(await p.getAttribute(':focus','id'),'practiceTiming');
      await optIn();await click('withMic');await click('cancelPractice');await empty();
      assert.equal(await count(),0);
      console.log('PASS Chrome · '+name+' · optional timings, offline, keyboard, review, download, clear, axe');

      await optIn();await start();
      for(const line of lines.slice(0,2)){await speak(line);await p.clock.runFor(2500)}
      assert.equal(await count(),3);
      await p.evaluate(()=>{
        const mic=window.inputs.at(-1);
        mic.onresult({results:[[{transcript:'PRIVATE FINAL'}]]});mic.onstart();
      });
      assert.match(await p.textContent('#practiceStatus'),tr?/Tanıma kapanıyor/:/Waiting for recognition/);
      await p.clock.runFor(18100);await stopped();
      const failure=await text();
      assert.ok(failure.includes('mode=microphone | language='+lang));
      assert.match(failure,/completed=2\/3 \| turn=3 \| phase=closing/);
      assert.match(failure,/result=input-timeout/);
      assert.doesNotMatch(failure,/PRIVATE|Güneş|Solar|Örnek|example|rooftops|çatıyı/i);
      assert.equal(await p.locator('#practiceLog strong').count(),2);
      await p.evaluate(()=>window.inputs.at(-1).onend());
      await p.clock.runFor(65000);assert.equal(await text(),failure);
      assert.equal(await count(),3);await audit(p,name+' missing end');

      await optIn();await click('withMic');await empty();
      await p.check('#practiceRead');await click('startPractice');await speak(lines[0]);
      await p.clock.runFor(60500);await stopped();
      assert.match(await text(),/readout=local[\s\S]+completed=0\/3[\s\S]+phase=speaking[\s\S]+result=timeout/);
      await optIn();await start();await p.evaluate(()=>window.dispatchEvent(new Event('offline')));
      assert.match(await text(),/result=offline/);
      await optIn();await start();await p.evaluate(()=>{
        permission.state='denied';permission.dispatchEvent(new Event('change'));
      });
      assert.match(await text(),/result=permission-lost/);
      await click('single');await empty();
      await p.reload();await empty();
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · third turn, missing end, late event, readout limit, offline, permission, privacy');

      if(!tr)await click('en');
      await click('guided');
      const rows=()=>p.locator('#practiceLog strong').allTextContents();
      const expired=async()=>{
        await stopped();assert.ok(await p.isHidden('#retryTurn'));assert.ok(await p.isHidden('#startPractice'));
      };
      await optIn();await click('simulateBreak');await p.clock.runFor(9600);
      await stopped();assert.match(await text(),/result=no-speech/);
      const first=await rows();assert.equal(first.length,2);
      assert.equal(await p.getAttribute(':focus','id'),'retryTurn');
      await audit(p,name+' retry');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await optIn();await p.focus('#retryTurn');await p.keyboard.press('Enter');
      await p.clock.runFor(3800);await expired();
      assert.deepEqual((await rows()).slice(1),first);
      assert.match(await text(),/retry_from=3 \| completed_before=2 \| timing=segment/);
      assert.match(await text(),/completed=3\/3[\s\S]*result=complete/);
      assert.equal(await count(),0);assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · silent interruption, retry by keyboard, preserved replies, segment report, axe');

      await optIn();await start();
      for(const line of lines.slice(0,2)){await speak(line);await p.clock.runFor(2500)}
      await p.evaluate(()=>window.inputs.at(-1).onresult({results:[[{transcript:'PRIVATE FINAL'}]]}));
      await p.clock.runFor(18100);await stopped();
      assert.ok(await p.isVisible('#retryTurn'));assert.equal(await count(),3);
      assert.equal(await p.isChecked('#practiceTiming'),false);
      await click('retryTurn');await empty();
      assert.equal(await p.getAttribute(':focus','id'),'cancelPractice');
      assert.equal(await p.isChecked('#practiceRead'),false);
      await p.clock.runFor(1000);assert.equal(await count(),3);
      await click('startPractice');assert.equal(await count(),4);
      await p.evaluate(value=>window.sayToChat(value,2),lines[2]);
      assert.deepEqual(await rows(),first);
      await speak(lines[2]);await p.clock.runFor(2000);
      await expired();await empty();assert.equal((await rows()).length,3);
      assert.equal(await count(),4);
      const missSecond=async()=>{
        await start();await speak(lines[0]);await p.clock.runFor(2500);await speak('PRIVATE MISMATCH');
        await stopped();assert.ok(await p.isVisible('#retryTurn'));
      };
      await missSecond();await click('retryTurn');await click('cancelPractice');await expired();
      await missSecond();await click('retryTurn');await click('startPractice');
      await speak('PRIVATE AGAIN');await expired();assert.equal((await rows()).length,1);
      await missSecond();await click('retryTurn');await p.clock.runFor(58000);await expired();
      await missSecond();await p.keyboard.press('Escape');await expired();
      await missSecond();await p.evaluate(()=>window.dispatchEvent(new Event('offline')));await expired();
      await missSecond();await click('retryTurn');
      await p.evaluate(()=>{permission.state='denied';permission.dispatchEvent(new Event('change'))});
      await expired();assert.equal(await count(),17);
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · renewed consent, stale result, no chain, expiry, escape, offline, revocation');
    }finally{await p.close()}
  }
}
