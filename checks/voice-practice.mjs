// The exercise is bundled exactly like the download. Only the test page gets fake devices.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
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
    }finally{await p.close()}
  }
}
