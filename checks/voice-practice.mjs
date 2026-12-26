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
      await click('guided');await click('startTyping');
      for(const line of lines){
        assert.equal(await p.evaluate(()=>document.activeElement.id),'typedWords');
        assert.ok(await p.isHidden('#resumeVoice'));
        await p.fill('#typedWords',line);
        await p.keyboard.press('Enter');
      }
      await stopped();
      assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);assert.equal(await count(),0);
      console.log('PASS Chrome · '+name+' · keyboard from turn one');
      const expectFocus=async id=>assert.equal(await p.evaluate(()=>document.activeElement.id),id);
      await expectFocus('startTyping');
      await p.keyboard.press('Enter');await expectFocus('typedWords');
      await p.keyboard.press('Tab');await expectFocus('sendWords');
      await p.keyboard.press('Tab');await expectFocus('stopPractice');
      await p.keyboard.press('Enter');await stopped();await expectFocus('startTyping');
      await p.keyboard.press('Enter');await expectFocus('typedWords');
      await p.clock.fastForward(61000);await stopped();await expectFocus('startTyping');
      assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);assert.equal(await count(),0);
      console.log('PASS Chrome · '+name+' · keyboard restart focus');
      const denyWithoutMic=async()=>{
        await click('simulateDenial');await p.clock.runFor(1200);
        await expectFocus('typeInstead');
        assert.ok(await p.isHidden('#retryTurn')&&await p.isHidden('#writing'));
        assert.match(await p.textContent('#practiceStatus'),tr?/Simülasyon/:/Simulation/);
      };
      await denyWithoutMic();await p.keyboard.press('Escape');await stopped();
      await denyWithoutMic();await p.clock.fastForward(60000);await stopped();
      assert.ok(await p.isHidden('#retryBox'));
      await denyWithoutMic();await p.keyboard.press('Enter');
      for(const line of lines){
        await expectFocus('typedWords');assert.ok(await p.isHidden('#resumeVoice'));
        await p.fill('#typedWords',line);await p.keyboard.press('Enter');
      }
      await stopped();assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries||0]),[0,0,0]);
      console.log('PASS Chrome · '+name+' · simulated first denial offline');
      await click('simulate');
      await p.clock.runFor(12500);await stopped();
      assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);assert.equal(await count(),0);
      await p.check('#waitForChoice');await click('simulate');await p.clock.runFor(8000);
      assert.equal(await p.locator('#practiceLog strong').count(),1);
      const clock=p.locator('#turnTime');
      assert.ok(await clock.isVisible());
      assert.equal(await clock.getAttribute('role'),'timer');
      assert.equal(await clock.getAttribute('aria-live'),'off');
      assert.match(await clock.textContent(),tr?/^Kalan süre · [0-9]+ sn$/:/^Time left · [0-9]+ s$/);
      const before=Number((await clock.textContent()).match(/[0-9]+/)[0]);
      await p.clock.runFor(2000);
      assert.ok(Number((await clock.textContent()).match(/[0-9]+/)[0])<=before-2);
      await audit(p,name+' manual turn choice');
      await click('continueTurn');await p.clock.runFor(8000);
      assert.equal(await p.locator('#practiceLog strong').count(),2);
      await click('writeInstead');assert.ok(await clock.isHidden());await p.fill('#typedWords',lines[2]);await click('sendWords');
      await stopped();assert.equal(await count(),0);
      assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.equal(await p.isChecked('#waitForChoice'),false);
      // Change wall time without firing timers, then deliver a resume signal.
      for(const event of ['focus','pageshow']){
        await p.check('#waitForChoice');await click('simulate');await p.clock.runFor(5000);
        assert.ok(await clock.isVisible());
        await p.clock.setSystemTime(new Date(await p.evaluate(()=>Date.now()+61000)));
        await p.evaluate(type=>window.dispatchEvent(new Event(type)),event);
        await stopped();assert.ok(await clock.isHidden());
        assert.ok(await p.isHidden('#continueTurn'));
        assert.match(await p.innerText('#practiceStatus'),/60/);
        assert.equal(await count(),0);
      }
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
      const {version}=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'));
      assert.equal(file.suggestedFilename(),`Jarvis-Community-Practice-v${version}.txt`);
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
      const retryClock=p.locator('#retryTime');
      assert.ok(await retryClock.isVisible());
      assert.equal(await retryClock.getAttribute('role'),'timer');
      assert.equal(await retryClock.getAttribute('aria-live'),'off');
      assert.match(await retryClock.textContent(),tr?/^Kalan süre · [0-9]+ sn$/:/^Time left · [0-9]+ s$/);
      const retrySeconds=async()=>Number((await retryClock.textContent()).match(/[0-9]+/)[0]);
      const retryStart=await retrySeconds();
      assert.ok(retryStart>0&&retryStart<=51);
      await p.clock.runFor(1100);
      assert.ok(await retrySeconds()<retryStart);
      assert.equal(await p.getAttribute(':focus','id'),'retryTurn');
      await audit(p,name+' retry');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await optIn();await p.focus('#retryTurn');await p.keyboard.press('Enter');
      await p.clock.runFor(3800);await expired();
      assert.ok(await retryClock.isHidden());
      console.log('PASS Chrome · '+name+' · retry countdown and focus');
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

      await p.reload();if(!tr)await click('en');
      await click('guided');
      const field=p.locator('#typedWords');
      const totals={wrongTurn:0,afterStop:0,duplicates:0};
      const expectProgress=async n=>{
        const actual=await rows();
        const expected=lines.slice(0,n).map((s,i)=>(i+1)+' · '+s).reverse();
        totals.duplicates+=actual.length-new Set(actual).size;
        totals.wrongTurn+=actual.filter((s,i)=>s!==expected[i]).length;
        assert.deepEqual(actual,expected);
      };
      const type=async s=>{await field.fill(s);await field.press('Enter')};
      const changePermission=state=>p.evaluate(value=>{
        permission.state=value;permission.dispatchEvent(new Event('change'));
      },state);
      const loseSecond=async()=>{
        await changePermission('granted');await start();await speak(lines[0]);await p.clock.runFor(2500);
        await p.evaluate(value=>{
          const mic=window.inputs.at(-1);
          mic.onresult({results:[[{transcript:value}]]});
        },lines[1]);
        await changePermission('denied');await stopped();
        assert.ok(await p.evaluate(()=>window.inputs.at(-1).cancelled));
        assert.ok(await p.isHidden('#retryTurn'));await expectProgress(1);
        await click('typeInstead');
        await p.evaluate(()=>window.inputs.at(-1).onend());
        await expectProgress(1);
      };
      await optIn();await click('simulateLoss');await p.clock.runFor(5300);
      assert.match(await text(),/completed=1\/3[\s\S]+result=permission-lost/);
      assert.equal(await p.getAttribute(':focus','id'),'typeInstead');
      await optIn();await click('typeInstead');await empty();
      assert.equal(await p.getAttribute(':focus','id'),'typedWords');
      assert.ok(await p.isHidden('#resumeVoice'));
      const writerClock=p.locator('#writingTime');
      assert.ok(await writerClock.isVisible());assert.ok(await clock.isHidden());
      assert.equal(await writerClock.getAttribute('role'),'timer');
      assert.equal(await writerClock.getAttribute('aria-live'),'off');
      assert.match(await writerClock.textContent(),tr?/^Kalan süre · [0-9]+ sn$/:/^Time left · [0-9]+ s$/);
      const writerSeconds=async()=>Number((await writerClock.textContent()).match(/[0-9]+/)[0]);
      const initialSeconds=await writerSeconds();
      assert.ok(initialSeconds<=55&&initialSeconds>0);
      await field.fill('draft');await p.clock.runFor(2100);
      assert.ok(await writerSeconds()<=initialSeconds-2);
      assert.equal(await field.inputValue(),'draft');
      assert.equal(await p.getAttribute(':focus','id'),'typedWords');
      await audit(p,name+' writing');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      for(const value of ['','PRIVATE','<b>PRIVATE</b>',lines[2]]){
        await type(value);await expectProgress(1);
      }
      await type(lines[1]);await expectProgress(2);assert.equal(await field.inputValue(),'');
      await type(lines[1]);await expectProgress(2);
      await field.fill(lines[2]);await click('sendWords');await expired();await expectProgress(3);
      assert.match(await text(),/mode=keyboard[\s\S]+completed=3\/3[\s\S]+result=complete/);
      assert.doesNotMatch(await text(),/PRIVATE|Güneş|Solar|Örnek|example|Özet|Summarize/i);
      assert.equal(await field.inputValue(),'');
      assert.equal(await p.evaluate(()=>window.queries||0),0);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);assert.equal(await count(),0);
      assert.ok(await writerClock.isHidden());
      console.log('PASS Chrome · '+name+' · typing countdown, focus and draft');
      console.log('PASS Chrome · '+name+' · private keyboard continuation without devices, wrong turn, duplicate, axe');

      await loseSecond();await click('resumeVoice');
      assert.ok(await field.isVisible());assert.equal(await count(),2);
      await type(lines[1]);await expectProgress(2);
      await changePermission('granted');await p.clock.runFor(1000);
      assert.equal(await count(),2);assert.ok(await p.isHidden('#startPractice'));
      await click('resumeVoice');await p.waitForSelector('#startPractice');
      assert.equal(await p.getAttribute(':focus','id'),'cancelPractice');
      assert.equal(await count(),2);await click('startPractice');assert.equal(await count(),3);
      await p.evaluate(value=>window.sayToChat(value,1),lines[1]);
      await expectProgress(2);await speak(lines[2]);await p.clock.runFor(2000);
      await expectProgress(3);await expired();assert.equal(await count(),3);
      await loseSecond();await changePermission('granted');await click('resumeVoice');
      await p.waitForSelector('#startPractice');await changePermission('denied');
      assert.ok(await p.isHidden('#startPractice'));assert.ok(await p.isHidden('#retryTurn'));
      assert.ok(await p.isVisible('#typeInstead'));assert.ok(await field.isHidden());
      await changePermission('granted');await p.clock.runFor(1000);
      assert.equal(await count(),5);await click('typeInstead');
      assert.ok(await p.isHidden('#resumeVoice'));await expectProgress(1);
      await type(lines[1]);await type(lines[2]);await expired();await expectProgress(3);
      assert.equal(await count(),5);
      console.log('PASS Chrome · '+name+' · lost permission, discarded final, typing, fresh consent, return to voice');

      await loseSecond();await changePermission('granted');
      await p.evaluate(()=>{
        navigator.permissions.query=()=>new Promise(resolve=>{window.release=()=>resolve(window.permission)});
      });
      await click('resumeVoice');await field.fill('PRIVATE EDIT');
      await p.evaluate(()=>window.release());assert.equal(await field.inputValue(),'PRIVATE EDIT');
      await type(lines[1]);await expectProgress(2);
      await click('resumeVoice');await click('stopPractice');await expired();
      const stoppedAt=await count();
      await p.evaluate(value=>{window.release();window.sayToChat(value)},lines[2]);
      await p.clock.runFor(61000);await expired();await expectProgress(2);
      totals.afterStop+=await count()-stoppedAt;
      assert.equal(await field.inputValue(),'');assert.ok(await field.isHidden());
      await click('simulateLoss');await p.clock.runFor(5300);await click('typeInstead');
      await field.fill('PRIVATE EDIT');await p.clock.runFor(55000);await expired();
      assert.equal(await field.inputValue(),'');await expectProgress(1);
      assert.deepEqual(totals,{wrongTurn:0,afterStop:0,duplicates:0});
      console.log('Keyboard checks '+lang+' '+JSON.stringify(totals));
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · edit during permission check, stop, late grant, deadline, no replay');

      // No audio device, provider or permission query in the public rehearsal.
      await p.reload();if(!tr)await click('en');
      await click('guided');await optIn();
      const outputLoss=async()=>{
        await click('simulateOutput');await p.clock.runFor(6400);await stopped();
        await expectProgress(2);
        assert.ok(await p.isHidden('#retryTurn'));
        assert.equal(await p.getAttribute(':focus','id'),'typeInstead');
      };
      await outputLoss();
      assert.match(await text(),/mode=simulation[\s\S]+completed=1\/3[\s\S]+result=playback[\s\S]+retained_text=2\/3/);
      assert.doesNotMatch(await text(),/Güneş|Solar|Örnek|example|Özet|Summarize/i);
      const kept=await p.locator('#practiceLog > div').allTextContents();
      await audit(p,name+' retained reply');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await optIn();await click('typeInstead');await empty();
      assert.ok(await p.isHidden('#resumeVoice'));
      assert.equal(await p.getAttribute(':focus','id'),'typedWords');
      await type(lines[1]);await expectProgress(2);
      await type(lines[2]);await expectProgress(3);await expired();
      assert.deepEqual((await p.locator('#practiceLog > div').allTextContents()).slice(1),kept);
      assert.match(await text(),/mode=keyboard[\s\S]+retry_from=3[\s\S]+completed=3\/3[\s\S]+result=complete/);
      await outputLoss();await p.keyboard.press('Escape');await p.clock.runFor(800);
      assert.ok(await p.isHidden('#typeInstead'));await expectProgress(2);
      await outputLoss();await p.clock.runFor(54000);
      assert.ok(await p.isHidden('#typeInstead'));await expectProgress(2);
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries||0]),[0,0,0]);
      console.log('PASS Chrome · '+name+' · written finish after simulated readout loss, escape, expiry, axe');

      // Real DOM with fake recognition and synthesis. The old completion must
      // not open another mic while the user considers the next written prompt.
      const failSecond=async missing=>{
        await optIn();await click('withMic');await p.check('#practiceRead');await click('startPractice');
        await speak(lines[0]);await p.evaluate(()=>outputs.at(-1).onend());
        await p.clock.runFor(650);
        if(missing)await p.evaluate(()=>{speechSynthesis.getVoices=()=>[]});
        await speak(lines[1]);
        if(!missing)await p.evaluate(()=>outputs.at(-1).onerror());
        await stopped();await expectProgress(2);
        assert.match(await text(),missing?/result=no-voice/:/result=playback/);
        assert.match(await text(),/retained_text=2\/3/);
        assert.ok(await p.isVisible('#typeInstead'));assert.ok(await p.isHidden('#retryTurn'));
        await p.evaluate(()=>{outputs.at(-1).onend();outputs.at(-1).onerror()});
        await p.clock.runFor(700);
      };
      await failSecond(false);
      assert.equal(await count(),2);await click('typeInstead');
      await click('resumeVoice');await p.waitForSelector('#startPractice');
      assert.equal(await p.getAttribute(':focus','id'),'cancelPractice');
      assert.equal(await count(),2);assert.equal(await p.isChecked('#practiceRead'),false);
      await click('startPractice');assert.equal(await count(),3);
      await speak(lines[2]);await p.clock.runFor(2000);await expectProgress(3);
      await failSecond(true);assert.equal(await count(),5);
      await click('typeInstead');await click('stopPractice');
      await p.evaluate(()=>{outputs.at(-1).onend();outputs.at(-1).onerror()});
      await p.clock.runFor(61000);await expectProgress(2);await expired();
      totals.afterStop+=await count()-5;
      assert.deepEqual(totals,{wrongTurn:0,afterStop:0,duplicates:0});
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('Retained reply counters · '+lang+' · '+JSON.stringify(totals));
      console.log('PASS Chrome · '+name+' · failed readout, fresh mic consent, missing voice and late callbacks');

      await p.reload();if(!tr)await click('en');
      await click('guided');
      const waitingReport=async (signal,reason)=>{
        await expired();assert.ok(await p.isHidden('#typeInstead'));
        const report=await text();
        assert.match(report,/phase=speaking/);assert.ok(report.includes('result='+reason));
        assert.deepEqual(report.match(/readout_start=\w+/g),['readout_start='+signal]);
        assert.doesNotMatch(report,/Güneş|Solar|Örnek|example|Özet|Summarize|rooftops|çatıyı/i);
        return report;
      };
      const waitExample=async id=>{
        assert.equal(await p.locator('#readoutExamples').evaluate(el=>el.open),false);
        await p.focus('#readoutSummary');await p.keyboard.press('Enter');
        await click(id);await p.clock.runFor(1600);
        await empty();await expectProgress(1);
      };
      await waitExample('simulateNoStart');await click('stopPractice');await empty();
      await optIn();await waitExample('simulateNoStart');await p.keyboard.press('Escape');
      const noStart=await waitingReport('unreported','stopped');
      assert.match(noStart,/mode=simulation.*readout=off/);
      const hint=await p.textContent('#timingHint');
      await optIn();await waitExample('simulateNoEnd');await p.clock.runFor(59000);
      const noEnd=await waitingReport('reported','timeout');
      assert.match(noEnd,/mode=simulation.*readout=off/);
      assert.notEqual(await p.textContent('#timingHint'),hint);
      await expectProgress(1);await audit(p,name+' missing readout end');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries||0]),[0,0,0]);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · silent readout examples, opt-in, escape, expiry, no devices, axe');

      // The first reply's callbacks must never supply the next reply's start.
      const beginReadout=async()=>{
        await optIn();await click('withMic');await p.check('#practiceRead');await click('startPractice');
        await speak(lines[0]);await p.evaluate(()=>{outputs.at(-1).onstart();outputs.at(-1).onstart()});
      };
      await beginReadout();await p.clock.runFor(30000);await empty();assert.equal(await count(),1);
      await p.evaluate(()=>outputs[0].onend());await p.clock.runFor(650);await speak(lines[1]);
      await p.evaluate(()=>{outputs[0].onstart();outputs[0].onend();outputs[0].onerror()});
      await p.clock.runFor(30000);
      const missing=await waitingReport('unreported','timeout');
      assert.match(missing,/readout=local[\s\S]+completed=1\/3 \| turn=2/);
      await expectProgress(2);assert.equal(await count(),2);
      await beginReadout();await click('stopPractice');
      const interrupted=await waitingReport('reported','stopped');
      assert.match(interrupted,/completed=0\/3 \| turn=1/);
      await p.evaluate(()=>{for(const line of outputs){line.onstart();line.onend();line.onerror()}});
      await p.clock.runFor(61000);await expectProgress(1);assert.equal(await text(),interrupted);
      totals.afterStop+=await count()-3;
      assert.deepEqual(totals,{wrongTurn:0,afterStop:0,duplicates:0});
      assert.deepEqual(await p.evaluate(()=>[outputs.length,localStorage.length,sessionStorage.length]),[3,0,0]);
      assert.deepEqual(errors,[]);
      console.log('Readout wait counters · '+lang+' · '+JSON.stringify(totals));
      console.log('PASS Chrome · '+name+' · delayed local readout, per-turn start, stop, late callbacks, privacy');

      await p.reload();if(!tr)await click('en');
      await click('guided');
      const write=p.locator('#writeInstead');
      const writingAt=async n=>{
        await empty();await expectProgress(n);assert.ok(await write.isHidden());
        assert.equal(await p.getAttribute(':focus','id'),'typedWords');
        assert.ok((await p.textContent('#writingLabel')).includes(lines[n]));
        assert.ok(await p.isHidden('#resumeVoice'));
      };
      const handoffReport=async (mode,n)=>{
        await expired();await expectProgress(3);
        const report=await text();
        assert.ok(report.includes('mode='+mode));
        assert.deepEqual(report.match(/readout_skipped=\d \| keyboard_from=\d/g),
          ['readout_skipped='+n+' | keyboard_from='+(n+1)]);
        assert.match(report,/completed=3\/3[\s\S]+result=complete/);
        assert.doesNotMatch(report,/retry_from|PRIVATE|Güneş|Solar|Örnek|example|Özet|Summarize/i);
      };
      await click('simulate');await p.clock.runFor(1600);
      assert.ok(await write.isHidden());await click('stopPractice');
      await optIn();await waitExample('simulateNoStart');
      assert.equal(await write.textContent(),tr?'Okumayı bırak ve yaz':'Stop reading and type');
      await write.focus();await p.keyboard.press('Enter');await writingAt(1);
      await type(lines[0]);await expectProgress(1);
      await type(lines[1]);await writingAt(2);
      await type(lines[2]);await handoffReport('simulation',1);
      await waitExample('simulateNoEnd');
      await write.evaluate(button=>{button.click();button.click()});await writingAt(1);
      await field.fill('PRIVATE DRAFT');await p.keyboard.press('Escape');
      await expired();await empty();assert.equal(await field.inputValue(),'');
      await optIn();await waitExample('simulateNoEnd');await p.clock.runFor(30000);
      await write.click();await writingAt(1);await field.fill('PRIVATE DRAFT');
      await p.clock.runFor(30000);await expired();await expectProgress(1);
      assert.match(await text(),/result=timeout/);assert.doesNotMatch(await text(),/PRIVATE/);
      assert.equal(await field.inputValue(),'');
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries||0]),[0,0,0]);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · skip simulated readout, keyboard only, double press, escape, original deadline');

      // Cancellation can synchronously fire an error. Stale handlers for turn
      // one must also stay inert while the same control offers turn two.
      await p.evaluate(()=>{
        const cancel=speechSynthesis.cancel;
        window.cancellations=0;speechSynthesis.cancel=()=>{window.cancellations++;cancel()};
      });
      await optIn();await click('withMic');await p.check('#practiceRead');await click('startPractice');
      assert.ok(await write.isHidden());await speak(lines[0]);assert.ok(await write.isVisible());
      await write.evaluate(button=>{window.oldWrite=button.onclick.bind(button)});
      await p.evaluate(()=>{outputs[0].onstart();outputs[0].onend()});
      // The same target remains available until the next listening turn.
      assert.ok(await write.isVisible());await p.clock.runFor(650);
      assert.ok(await write.isHidden());await speak(lines[1]);
      await p.evaluate(()=>{outputs[1].onstart();window.oldWrite()});
      assert.ok(await write.isVisible());await expectProgress(2);
      await audit(p,name+' switch readout to typing');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      const queries=await p.evaluate(()=>window.queries);
      await write.click();await writingAt(2);
      assert.equal(await p.evaluate(()=>window.cancellations),1);
      await p.evaluate(()=>{
        window.oldWrite();
        for(const line of outputs){line.onstart();line.onend();line.onerror()}
      });
      await p.clock.runFor(700);await writingAt(2);
      await type(lines[2]);await handoffReport('microphone',2);
      await p.clock.runFor(61000);await expectProgress(3);
      totals.afterStop+=await count()-2;
      assert.deepEqual(await p.evaluate(()=>[outputs.length,window.queries,window.cancellations]),[2,queries,1]);
      await beginReadout();
      for(const line of lines.slice(1)){
        await p.evaluate(()=>outputs.at(-1).onend());await p.clock.runFor(650);await speak(line);
      }
      assert.ok(await write.isHidden());await p.evaluate(()=>outputs.at(-1).onstart());
      assert.ok(await write.isHidden());await click('stopPractice');await expired();await expectProgress(3);
      await start();await speak(lines[0]);await p.clock.runFor(2500);await speak('PRIVATE MISMATCH');
      await click('retryTurn');await p.check('#practiceRead');await click('startPractice');
      await speak(lines[1]);await p.evaluate(()=>outputs.at(-1).onstart());
      assert.ok(await write.isHidden());await click('stopPractice');await expired();await expectProgress(2);
      await empty();
      assert.deepEqual(totals,{wrongTurn:0,afterStop:0,duplicates:0});
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      await beginReadout();
      const beforeGap=await count();
      await p.evaluate(()=>{outputs.at(-1).onstart();outputs.at(-1).onend()});
      await write.evaluate(button=>button.click());
      await p.clock.runFor(700);await writingAt(1);
      assert.equal(await count(),beforeGap);
      await type(lines[1]);await type(lines[2]);await expired();await expectProgress(3);
      assert.match(await text(),/after_pause=true \| keyboard_from=2/);
      assert.doesNotMatch(await text(),/readout_skipped/);
      assert.deepEqual(errors,[]);
      console.log('Readout handoff counters · '+lang+' · '+JSON.stringify(totals));
      console.log('PASS Chrome · '+name+' · cancel active readout once, stale callbacks, no mic return, final turn, axe');

      await p.reload();if(!tr)await click('en');
      await click('guided');
      const lostInput=async mode=>{
        await expired();await expectProgress(1);assert.ok(await p.isVisible('#typeInstead'));
        const report=await text();
        assert.ok(report.includes('mode='+mode));
        assert.match(report,/completed=1\/3 \| turn=2 \| phase=closing/);
        assert.match(report,/result=offline/);
        assert.doesNotMatch(report,/PRIVATE|Güneş|Solar|Örnek|example|Özet|Summarize/i);
      };
      await optIn();await click('simulateOffline');await p.clock.runFor(5500);
      await lostInput('simulation');await audit(p,name+' second input offline');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await optIn();await click('typeInstead');await writingAt(1);
      await type(lines[2]);await expectProgress(1);await type(lines[1]);await writingAt(2);
      await type(lines[2]);await expired();await expectProgress(3);
      assert.match(await text(),/mode=keyboard[\s\S]+retry_from=2[\s\S]+result=complete/);
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries||0]),[0,0,0]);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · silent connection loss, discard pending input, private keyboard finish, axe');

      // Keep the file isolated even when the browser context reconnects.
      // Signal each transition explicitly too, as local pages can miss network
      // events. Repeated notifications must not restart recognition.
      await p.route(/^https?:/,route=>route.abort());
      const network=async offline=>{
        await p.context().setOffline(offline);
        await p.evaluate(down=>window.dispatchEvent(new Event(down?'offline':'online')),offline);
      };
      await network(false);await optIn();await start();await speak(lines[0]);await p.clock.runFor(2500);
      await p.evaluate(()=>inputs[1].onresult({results:[[{transcript:'PRIVATE PENDING'}]]}));
      await network(true);await lostInput('microphone');
      assert.ok(await p.evaluate(()=>inputs[1].cancelled));
      await network(false);await p.evaluate(()=>inputs[1].onend());await lostInput('microphone');
      await click('typeInstead');await p.evaluate(value=>sayToChat(value,1),lines[1]);
      await p.clock.runFor(700);await expectProgress(1);
      await type(lines[1]);await type(lines[2]);await expired();await expectProgress(3);
      totals.afterStop+=await count()-2;

      await beginReadout();await write.evaluate(button=>{window.oldWrite=button.onclick.bind(button)});
      await network(true);await expired();assert.match(await text(),/result=offline/);
      await network(false);await p.evaluate(()=>{window.oldWrite();outputs[0].onend()});
      await p.clock.runFor(700);await expired();await expectProgress(1);
      assert.ok(await field.isHidden());assert.ok(await p.isHidden('#typeInstead'));
      totals.afterStop+=await count()-3;
      await beginReadout();await write.click();await writingAt(1);await field.fill('PRIVATE DRAFT');
      const beforeReconnect=await p.evaluate(()=>window.queries);
      await network(true);assert.equal(await field.inputValue(),'PRIVATE DRAFT');
      await network(false);await p.evaluate(()=>outputs[1].onend());await p.clock.runFor(700);
      await writingAt(1);assert.equal(await field.inputValue(),'PRIVATE DRAFT');
      await type(lines[1]);await type(lines[2]);await handoffReport('microphone',1);
      assert.deepEqual(await p.evaluate(()=>[inputs.length,outputs.length,window.queries]),[4,2,beforeReconnect]);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · pending recognition, reconnect before and after keyboard handoff, stale click');

      // Keep the field empty until the delayed grant arrives. Typing during
      // the query would invalidate it independently of the offline event.
      await loseSecond();await changePermission('granted');
      await p.evaluate(()=>{
        const query=navigator.permissions.query;
        navigator.permissions.query=()=>new Promise(resolve=>{
          navigator.permissions.query=query;
          window.lateGrant=()=>resolve(window.permission);
        });
      });
      const prior=await count(),checks=await p.evaluate(()=>window.queries);
      await click('resumeVoice');await network(true);await network(false);
      await p.evaluate(()=>window.lateGrant());await p.clock.runFor(700);
      assert.ok(await field.isVisible());assert.ok(await p.isHidden('#startPractice'));
      assert.equal(await count(),prior);assert.equal(await p.evaluate(()=>window.queries),checks);
      await click('resumeVoice');await p.waitForSelector('#startPractice');
      assert.equal(await p.evaluate(()=>window.queries),checks+1);assert.equal(await count(),prior);
      await click('startPractice');assert.equal(await count(),prior+1);
      await speak(lines[1]);await p.clock.runFor(2500);await speak(lines[2]);await p.clock.runFor(2000);
      await expired();await expectProgress(3);
      await loseSecond();await changePermission('granted');await click('resumeVoice');
      await p.waitForSelector('#startPractice');
      const atConsent=await count();
      await network(true);await network(false);
      assert.ok(await p.isHidden('#startPractice'));assert.ok(await field.isHidden());
      await click('typeInstead');await writingAt(1);
      await click('stopPractice');await expired();assert.equal(await count(),atConsent);
      await loseSecond();await field.fill('PRIVATE DRAFT');await p.clock.runFor(30000);
      const beforeExpiry=await count();
      await network(true);await network(false);assert.equal(await field.inputValue(),'PRIVATE DRAFT');
      await p.clock.runFor(28000);await expired();await expectProgress(1);
      assert.equal(await field.inputValue(),'');assert.ok(await field.isHidden());
      totals.afterStop+=await count()-beforeExpiry;
      assert.deepEqual(totals,{wrongTurn:0,afterStop:0,duplicates:0});
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('Offline counters · '+lang+' · '+JSON.stringify(totals));
      console.log('PASS Chrome · '+name+' · stale grant after reconnect, fresh consent, draft, original deadline');
      // Deliver retired callbacks deliberately after a fresh writer has opened.
      await loseSecond();await changePermission('granted');
      const delayPermission=()=>p.evaluate(()=>{
        const query=navigator.permissions.query;
        navigator.permissions.query=()=>new Promise((resolve,reject)=>{
          navigator.permissions.query=query;
          window.resolvePracticeGrant=()=>resolve(window.permission);
          window.denyReturn=error=>error?reject(Error('simulated')):resolve({state:'denied'});
        });
      });
      await delayPermission();await click('resumeVoice');
      await p.evaluate(()=>{
        const oldInput=document.getElementById('typedWords').oninput;
        const oldSend=document.getElementById('sendWords').onclick;
        const grant=window.resolvePracticeGrant,mic=inputs.at(-1);
        window.retiredWriter=()=>{
          grant();mic.onresult({results:[[{transcript:'STALE'}]]});mic.onend();
          oldInput();oldSend();
        };
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
        window.dispatchEvent(new Event('focus'));
      });
      await stopped();assert.ok(await field.isHidden());
      await loseSecond();await changePermission('granted');
      const beforeLate=await count();
      await delayPermission();await click('resumeVoice');
      assert.ok(await p.isDisabled('#resumeVoice'));
      await p.evaluate(()=>window.retiredWriter());
      assert.ok(await p.isDisabled('#resumeVoice'));
      await field.fill(lines[1]);await network(true);
      const offlineHint=await p.textContent('#writingHint');
      await p.evaluate(()=>{window.resolvePracticeGrant();window.retiredWriter()});
      await p.clock.runFor(100);
      assert.equal(await field.inputValue(),lines[1]);
      assert.equal(await p.textContent('#writingHint'),offlineHint);
      assert.ok(await p.isDisabled('#resumeVoice'));assert.ok(await p.isHidden('#startPractice'));
      await expectProgress(1);assert.equal(await count(),beforeLate);
      await click('stopPractice');assert.equal(await field.inputValue(),'');
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · tab return, stale mic and writer, current draft preserved');
      // Resolve the second turn's permission check only after the third draft exists.
      await network(false);await loseSecond();await changePermission('granted');
      const atSecond=await count();
      await delayPermission();await click('resumeVoice');
      await p.evaluate(()=>{
        const input=document.getElementById('typedWords');
        const oldKey=input.onkeydown,oldInput=input.oninput,oldSend=document.getElementById('sendWords').onclick;
        window.finishSecond=()=>{
          const key=new KeyboardEvent('keydown',{key:'Enter',cancelable:true});
          oldKey(key);oldInput();oldSend();window.resolvePracticeGrant();
          return key.defaultPrevented;
        };
      });
      await type(lines[1]);await expectProgress(2);await field.fill(lines[2]);
      assert.equal(await p.evaluate(()=>window.finishSecond()),false);
      assert.equal(await field.inputValue(),lines[2]);
      await network(true);await field.fill('?');await field.press('Enter');
      const correction=tr?/İfade eşleşmedi/:/No match/;
      const offlineText=tr?/Bağlantı kesildi/:/Offline/;
      const hintNow=()=>p.textContent('#writingHint');
      assert.match(await hintNow(),offlineText);assert.match(await hintNow(),correction);
      assert.ok(await p.isDisabled('#resumeVoice'));
      await network(false);await expectProgress(2);
      assert.match(await hintNow(),correction);assert.doesNotMatch(await hintNow(),offlineText);
      assert.equal(await field.inputValue(),'?');assert.equal(await count(),atSecond);
      await field.fill(lines[2]);assert.doesNotMatch(await hintNow(),correction);
      console.log('PASS Chrome · '+name+' · offline correction and reconnect');
      await field.evaluate(input=>{
        const event=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});
        Object.defineProperty(event,'keyCode',{value:229});
        if(!input.dispatchEvent(event))throw Error('IME Enter was consumed');
      });
      await p.clock.runFor(100);await expectProgress(2);
      assert.equal(await field.inputValue(),lines[2]);assert.ok(await p.isHidden('#startPractice'));
      assert.equal(await count(),atSecond);
      await field.press('Enter');await expectProgress(3);await stopped();
      assert.equal(await count(),atSecond);
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · third draft, delayed second grant, IME Enter, single submit');
      // Simulate a suspended page. Deliver the grant before any focus event.
      await loseSecond();await changePermission('granted');
      const startsBeforeSleep=await count();
      await delayPermission();await click('resumeVoice');
      await p.clock.setSystemTime(new Date(await p.evaluate(()=>Date.now()+61000)));
      await p.evaluate(async()=>{window.resolvePracticeGrant();await Promise.resolve()});
      await expired();await expectProgress(1);assert.equal(await count(),startsBeforeSleep);
      await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await p.clock.runFor(61000);await expired();await expectProgress(1);
      assert.equal(await count(),startsBeforeSleep);
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · expired grant before focus');
      for(const error of [false,true]){
        await loseSecond();await changePermission('granted');
        const beforeReturn=await count();
        await delayPermission();await click('resumeVoice');
        if(error)await field.fill('draft');
        await p.clock.setSystemTime(new Date(await p.evaluate(()=>Date.now()+61000)));
        await p.evaluate(async failed=>{window.denyReturn(failed);await Promise.resolve()},error);
        await expired();await expectProgress(1);
        assert.equal(await field.inputValue(),'');assert.ok(await field.isHidden());
        await p.evaluate(()=>window.dispatchEvent(new Event('focus')));
        await p.clock.runFor(61000);await expired();await expectProgress(1);
        assert.equal(await count(),beforeReturn);
      }
      assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · expired denial and query failure before focus');
      await p.reload();if(!tr)await click('en');
      await click('guided');await start();await p.clock.runFor(6000);
      await p.evaluate(()=>window.inputs[0].onerror({error:'not-allowed'}));
      await expectFocus('typeInstead');
      assert.ok(await p.isHidden('#writing')&&await p.isHidden('#withMic'));
      await p.clock.runFor(4000);await p.keyboard.press('Enter');
      assert.ok(parseInt((await p.textContent('#writingTime')).match(/\d+/)[0])<=50);
      for(const line of lines){
        assert.ok(await p.isHidden('#resumeVoice'));
        await p.fill('#typedWords',line);await p.keyboard.press('Enter');
      }
      await stopped();await expectFocus('startTyping');
      assert.equal(await p.locator('#practiceLog strong').count(),3);
      assert.equal(await count(),1);assert.equal(await p.evaluate(()=>window.queries),1);
      assert.equal(await p.evaluate(()=>window.outputs.length),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · first denial keyboard handoff');
    }finally{await p.close()}

    const offline=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
    try{
      offline.setDefaultTimeout(6000);
      offline.on('pageerror',e=>errors.push(e.message));
      offline.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')});
      await offline.addInitScript(()=>{
        for(const key of ['SpeechRecognition','webkitSpeechRecognition'])
          Object.defineProperty(window,key,{value:undefined});
        window.queries=0;
        Object.defineProperty(navigator,'permissions',{value:{
          query:async()=>{window.queries++;return {state:'denied'}}
        }});
      });
      await offline.context().setOffline(true);
      await offline.goto(pathToFileURL(join(folder,'talk.html')).href);
      const tr=lang==='tr';
      if(!tr)await offline.click('#en');
      assert.ok((await offline.textContent('#topic')).includes(tr?'yaz':'Type'));
      await offline.click('#guided');
      const focused=()=>offline.evaluate(()=>document.activeElement.id);
      assert.equal(await focused(),'startTyping');
      assert.ok(await offline.isDisabled('#withMic'));
      assert.ok(await offline.isHidden('#writing'));
      assert.ok((await offline.textContent('#practiceStatus')).includes(tr?'Yazıyla başla':'Start typing'));
      await offline.keyboard.press('Enter');
      for(const line of tr?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize']){
        assert.equal(await focused(),'typedWords');
        await offline.fill('#typedWords',line);await offline.keyboard.press('Enter');
      }
      assert.equal(await offline.locator('#practiceLog strong').count(),3);
      assert.equal(await focused(),'startTyping');
      await offline.keyboard.press('Enter');assert.equal(await focused(),'typedWords');
      assert.equal(await offline.evaluate(()=>window.queries),0);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · '+name+' · no recognition keyboard path');
    }finally{await offline.close()}
  }
}
