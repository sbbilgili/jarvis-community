import assert from 'node:assert/strict';
function synthetic(lang){
  localStorage.setItem('jarvis.community.lang',lang);
  const key='jarvis.community.v1.tasks',set=Storage.prototype.setItem;
  const s=window.probe={mics:[],lines:[],writes:0,timers:[]};
  Storage.prototype.setItem=function(k,v){
    if(this===localStorage&&k===key)s.writes++;
    return set.call(this,k,v);
  };
  window.SpeechRecognition=class{
    start(){s.mics.push(this);this.onstart()}
    abort(){this.onend()}
  };
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  Object.defineProperty(window,'speechSynthesis',{value:Object.assign(new EventTarget(),{
    getVoices:()=>[{lang:lang==='tr'?'tr-TR':'en-US',localService:true}],
    speak(line){s.lines.push(line);line.onstart()},
    cancel(){s.lines.at(-1)?.onerror()}
  })});
  const timer=window.setTimeout;
  window.setTimeout=(f,ms,...args)=>{
    if(ms>=15000){s.timers.push(f);return -s.timers.length}
    return timer(f,ms,...args);
  };
}
export async function checkKeyboard(browser,origin){
  for(const lang of ['tr','en']){
    const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:840},reducedMotion:'reduce'});
    const errors=[];
    try{
      await ctx.addInitScript(synthetic,lang);
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(90000);
      const click=selector=>p.locator(selector).evaluate(el=>{el.focus();el.click()});
      const task=lang==='tr'?'Görev ekle Güncel':'Add task Güncel';
      const key='jarvis.community.v1.tasks';
      for(const mode of ['network','offline','unfinished','typed']){
        await p.goto(origin+'/');
        if(mode==='network'||mode==='offline'){
          await click('#microphone');await click('#dialog .actions .primary');
          await p.evaluate(mode=>{
            if(mode==='offline')window.dispatchEvent(new Event('offline'));
            else probe.mics[0].onerror({error:'network'});
          },mode);
        }else{
          await click('#sound');await p.evaluate(()=>probe.lines[0].onend());
          await click('#clock');
          if(mode==='unfinished')await p.evaluate(()=>probe.timers.at(-1)());
          else await p.fill('#text',task);
        }
        assert.equal(await p.evaluate(()=>document.activeElement.id),'text');
        await p.fill('#text',task);
        await p.press('#text','Enter');
        const preview=await p.textContent('#info');
        assert.match(preview,/Güncel/);
        await p.evaluate(lang=>{
          const m=probe.mics[0];
          if(m){
            for(const transcript of [lang==='tr'?'Onayla':'Confirm','Add task OLD'])m.onresult({results:[[{transcript}]]});
            m.onend();
          }
          for(const l of probe.lines){l.onend();l.onerror();l.onstart()}
          for(const timer of probe.timers)timer();
          window.oldApprove=document.getElementById('confirm').onclick;
        },lang);
        assert.equal(await p.textContent('#info'),preview);
        assert.equal(await p.evaluate(()=>probe.writes),0);
        await click('#confirm');
        await p.evaluate(()=>{oldApprove();oldApprove()});
        assert.equal(await p.evaluate(()=>probe.writes),1);
        await p.reload();
        const state=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.deepEqual(state.tasks.map(t=>t.title),['Güncel']);
        assert.equal(state.revision,1);
        assert.deepEqual(await p.evaluate(()=>[probe.writes,probe.mics.length,probe.lines.length]),[0,0,0]);
        await p.evaluate(k=>localStorage.removeItem(k),key);
        console.log('PASS',lang,mode,'late=0 before=0 writes=1 reload=1');
      }
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
}

// Both speech interfaces are replaced before any panel code runs.
export async function checkReconnect(browser,origin){
  for(const lang of ['tr','en']){
    const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:840},reducedMotion:'reduce'});
    const errors=[];
    try{
      await ctx.addInitScript(synthetic,lang);
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(120000);
      await p.goto(origin+'/');
      const actual=await p.evaluate(lang=>{
        const el=id=>document.getElementById(id),mic=()=>el('microphone').click();
        const yes=lang==='tr'?'Onayla':'Confirm',add=lang==='tr'?'Görev ekle ':'Add task ';
        const permit=()=>document.querySelector('#dialog .actions .primary');
        const signal=name=>window.dispatchEvent(new Event(name));
        const reconnect=()=>{signal('online');signal('online')};
        const fire=(m,transcript)=>m.onresult({results:[[{transcript}]]});
        const verify=(ok,label)=>{if(!ok)throw Error(label)};
        mic();const first=permit();first.click();
        const old=probe.mics[0];
        signal('offline');mic();verify(!el('dialog').open,'offline consent');
        reconnect();first.click();verify(probe.mics.length===1,'automatic restart');
        mic();const interrupted=permit();signal('offline');reconnect();
        interrupted.click();verify(!el('dialog').open&&probe.mics.length===1,'late consent');
        mic();const cancelled=permit();document.querySelector('#dialog .actions .secondary').click();
        mic();first.click();cancelled.click();interrupted.click();
        verify(el('dialog').open&&probe.mics.length===1,'stale dialog');
        const allow=permit();allow.click();allow.click();
        verify(probe.mics.length===2,'new consent');
        const current=probe.mics[1];
        fire(old,add+'OLD');old.onerror({error:'network'});old.onend();
        verify(el('draft').hidden,'stale preview');
        fire(current,add+'Yeni');
        const info=el('info').textContent;
        verify(!el('draft').hidden&&info.includes('Yeni'),'missing preview');
        fire(old,yes);fire(current,yes);fire(old,add+'OLD');reconnect();
        verify(el('info').textContent===info&&!el('draft').hidden&&!probe.writes,'stale approval');
        const duplicate=el('confirm').onclick;
        el('confirm').click();duplicate();fire(old,yes);reconnect();
        return [probe.mics.length,probe.writes,probe.lines.length];
      },lang);
      assert.deepEqual(actual,[2,1,0]);
      await p.reload();
      const state=await p.evaluate(()=>[JSON.parse(localStorage.getItem('jarvis.community.v1.tasks')),probe.mics.length,probe.writes]);
      assert.deepEqual(state[0].tasks.map(t=>t.title),['Yeni']);
      assert.equal(state[0].revision,1);
      assert.deepEqual(state.slice(1),[0,0]);
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,'auto=0 stale=0 before=0 writes=1 reload=1');
    }finally{await ctx.close()}
  }
}

// Three completed spoken commands, with a keyboard detour after the second.
// Use the same page and profile until the final persistence check.
export async function checkThreeTurns(browser,origin){
  for(const lang of ['tr','en']){
    const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:840},reducedMotion:'reduce'});
    const errors=[];
    try{
      await ctx.addInitScript(synthetic,lang);
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(120000);
      await p.goto(origin+'/');
      const snapshot=await p.evaluate(lang=>{
        const tr=lang==='tr',add=tr?'Görev ekle ':'Add task ',yes=tr?'Onayla':'Confirm';
        const $=id=>document.getElementById(id),go=()=>$('microphone').click();
        const grant=()=>document.querySelector('#dialog .actions .primary');
        const signal=name=>window.dispatchEvent(new Event(name));
        const say=(mic,transcript)=>mic.onresult({results:[[{transcript}]]});
        const verify=(ok,label)=>{if(!ok)throw Error(label)};
        const shown=()=>[$('headline').textContent,$('info').textContent,$('draft').hidden,$('text').value].join('|');
        const silent=()=>verify(!probe.writes&&!localStorage.getItem('jarvis.community.v1.tasks'),'premature save');
        $('sound').click();probe.lines[0].onend();
        go();const initial=grant();initial.click();
        const first=probe.mics[0];say(first,tr?'Saat kaç':'What time is it');
        const answer=probe.lines.at(-1);
        verify(answer!==probe.lines[0]&&answer.text.includes($('headline').textContent)&&$('draft').hidden,'turn 1');
        answer.onend();
        go();const second=probe.mics[1];say(second,add+'Eski');
        verify(!$('draft').hidden&&$('info').textContent.includes('Eski'),'turn 2');
        const expired=$('confirm').onclick,oldLine=probe.lines.at(-1);
        verify(oldLine.text.includes('Eski'),'readout');
        go();const interrupted=probe.mics[2];
        signal('offline');go();
        verify(probe.mics.length===3&&!$('draft').hidden,'disconnect');
        const late=()=>{
          for(const m of [first,second,interrupted]){
            say(m,yes);say(m,add+'OLD');m.onend();m.onerror({error:'network'});
          }
          for(const line of [answer,oldLine]){line.onstart();line.onerror();line.onend()}
        };
        const before=shown();expired();late();verify(before===shown(),'old audio after loss');silent();
        $('cancel').click();
        window.retired={expired,initial,late};
        return probe.mics.length;
      },lang);
      assert.equal(snapshot,3);
      await p.fill('#text',lang==='tr'?'Görev ekle Yeni':'Add task Yeni');
      await p.press('#text','Enter');
      await p.evaluate(lang=>{
        const $=id=>document.getElementById(id),go=()=>$('microphone').click();
        const {expired,initial,late}=window.retired;
        const verify=(ok,label)=>{if(!ok)throw Error(label)};
        const grant=()=>document.querySelector('#dialog .actions .primary');
        const before=$('info').textContent;
        verify(!$('draft').hidden&&before.includes('Yeni'),'typed preview');
        const typed=$('confirm').onclick;
        expired();late();
        verify(!probe.writes&&before===$('info').textContent,'stale changes in keyboard mode');
        $('cancel').click();
        for(let n=0;n<2;n++)window.dispatchEvent(new Event('online'));
        initial.click();verify(probe.mics.length===3,'automatic resume');
        go();const cancelled=grant();document.querySelector('#dialog .actions .secondary').click();
        go();initial.click();cancelled.click();
        verify($('dialog').open&&probe.mics.length===3,'stale consent');
        const fresh=grant();fresh.click();fresh.click();
        verify(probe.mics.length===4,'new consent');
        late();
        const last=probe.mics.at(-1);
        last.onresult({results:[[{transcript:lang==='tr'?'Görev ekle Yeni':'Add task Yeni'}]]});
        verify(!$('draft').hidden&&$('info').textContent===before,'turn 3 identical preview');
        const final=$('confirm').onclick;
        expired();typed();late();
        last.onresult({results:[[{transcript:lang==='tr'?'Onayla':'Confirm'}]]});
        for(const timeout of [...probe.timers])timeout();
        verify(!$('draft').hidden&&$('info').textContent===before&&!probe.writes,'before final');
        $('confirm').click();final();typed();expired();late();
        verify(probe.writes===1&&probe.mics.length===4&&$('draft').hidden,'single write');
      },lang);
      await p.reload();
      const [saved,mics,writes]=await p.evaluate(()=>[JSON.parse(localStorage.getItem('jarvis.community.v1.tasks')),probe.mics.length,probe.writes]);
      assert.deepEqual(saved.tasks.map(t=>t.title),['Yeni']);
      assert.deepEqual([saved.revision,mics,writes],[1,0,0]);
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,'turns=3 interrupted=1 keyboard=1 auto=0 before=0 writes=1 reload=1');
    }finally{await ctx.close()}
  }
}

// Defer the synthetic device's start until after a second disconnect.
// The panel's profile selector performs a real page reload in the same tab.
export async function checkProfileVoice(browser,origin){
  for(const lang of ['tr','en'])for(const target of ['personal','work']){
    const ctx=await browser.newContext({viewport:{width:lang==='tr'?360:1280,height:840},reducedMotion:'reduce'});
    const source=target==='work'?'personal':'work';
    const errors=[];
    try{
      await ctx.addInitScript(synthetic,lang);
      await ctx.addInitScript(source=>{
        const key='jarvis.community.v1.context';
        if(sessionStorage.getItem(key)===null)sessionStorage.setItem(key,source+':editor');
      },source);
      const p=await ctx.newPage();
      p.setDefaultTimeout(120000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(origin+'/');
      const key=id=>'jarvis.community.v1.'+(id==='work'?'work.':'')+'tasks';
      const keys=[key(source),key(target)];
      const record=await p.evaluate(({keys,lang})=>{
        const $=id=>document.getElementById(id),click=id=>$(id).click();
        const grant=()=>document.querySelector('#dialog .actions .primary');
        const signal=name=>window.dispatchEvent(new Event(name));
        const say=(m,transcript)=>m.onresult({results:[[{transcript}]]});
        const verify=(ok,msg)=>{if(!ok)throw Error(msg)};
        const add=lang==='tr'?'Görev ekle ':'Add task ',yes=lang==='tr'?'Onayla':'Confirm';
        click('microphone');grant().click();
        const first=probe.mics[0];say(first,add+'OLD');
        verify(!$('draft').hidden&&$('info').textContent.includes('OLD'),'first draft');
        const stale=$('confirm').onclick;
        signal('offline');signal('online');
        click('microphone');const old=grant();
        // The app grant is accepted, the device permission is still pending.
        window.SpeechRecognition.prototype.start=function(){probe.mics.push(this)};
        old.click();const delayed=probe.mics[1];
        verify(!!delayed,'delayed device');
        signal('offline');signal('online');signal('online');
        delayed.onstart();say(delayed,yes);say(first,yes);stale();old.click();
        verify(probe.mics.length===2&&!$('draft').hidden,'automatic restart or draft loss');
        click('profiles');verify(!$('dialog').open,'must resolve draft before switching');
        click('cancel');click('profiles');
        delayed.onstart();say(delayed,add+'OLD');delayed.onerror({error:'network'});stale();
        verify(!!document.querySelector('.profile-apply'),'profile selector');
        return keys.map(k=>localStorage.getItem(k));
      },{keys,lang});
      assert.deepEqual(record,[null,null]);
      await p.locator('.profile-'+target).evaluate(el=>el.click());
      await Promise.all([p.waitForEvent('load'),p.locator('.profile-apply').evaluate(el=>el.click())]);
      await p.evaluate(({keys,target,lang})=>{
        const $=id=>document.getElementById(id);
        const verify=(ok,label)=>{if(!ok)throw Error(label)};
        verify(sessionStorage.getItem('jarvis.community.v1.context')===target+':editor','wrong target');
        verify(!probe.mics.length&&!probe.lines.length&&$('draft').hidden&&!$('text').value&&!$('info').textContent.includes('OLD'),'profile leak');
        const set=Storage.prototype.setItem;
        probe.counts=[0,0];
        Storage.prototype.setItem=function(k,v){
          if(this===localStorage&&keys.includes(k))probe.counts[keys.indexOf(k)]++;
          return set.call(this,k,v);
        };
        const grant=()=>document.querySelector('#dialog .actions .primary');
        const ask=()=>$('microphone').click();
        ask();const cancelled=grant();document.querySelector('#dialog .actions .secondary').click();
        ask();cancelled.click();verify($('dialog').open&&!probe.mics.length,'missing new permission');
        grant().click();verify(probe.mics.length===1,'expected one start');
        const current=probe.mics[0],say=transcript=>current.onresult({results:[[{transcript}]]});
        say(lang==='tr'?'Görev ekle Yeni':'Add task Yeni');say(lang==='tr'?'Onayla':'Confirm');
        verify(!$('draft').hidden&&$('info').textContent.includes('Yeni')&&keys.every(k=>!localStorage.getItem(k)),'early write');
        const save=$('confirm').onclick;
        $('confirm').click();save();save();
      },{keys,target,lang});
      await p.waitForFunction(k=>!!localStorage.getItem(k),keys[1]);
      if(target==='work')await p.evaluate(k=>navigator.locks.request(k,()=>{}),keys[1]);
      assert.deepEqual(await p.evaluate(()=>probe.counts),[0,1]);
      await p.reload();
      const [src,dst,mics,open]=await p.evaluate(([a,b])=>[localStorage.getItem(a),JSON.parse(localStorage.getItem(b)),probe.mics.length,!document.getElementById('draft').hidden],keys);
      assert.deepEqual([src,dst.revision,dst.tasks.map(t=>t.title),mics,open],[null,1,['Yeni'],0,false]);
      assert.deepEqual(errors,[]);
      console.log('PASS',lang,source,'->',target,'drops=2 auto=0 stale=0 source=0 target=1 reload=1');
    }finally{await ctx.close()}
  }
}
