// Deterministic browser audio doubles. No microphone, speaker or provider is used.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildTalk} from './build-pilot.mjs';
import {audit} from './keyboard.mjs';

export function simulateConversation(){
  window.inputs=[];
  window.outputs=[];
  window.sayToChat=(text,index=window.inputs.length-1)=>{
    const session=window.inputs[index];
    session.onresult({results:[[{transcript:text}]]});
    session.onend();
  };
  window.SpeechRecognition=class {
    start(){window.inputs.push(this);this.onstart()}
    abort(){this.cancelled=true;this.onerror({error:'aborted'});this.onend()}
  };
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
    getVoices:()=>[{lang:'tr-TR',localService:false},{lang:'en-GB',localService:true},{lang:'tr-TR',localService:true}],
    speak:line=>window.outputs.push(line),
    cancel:()=>window.outputs.at(-1)?.onerror()
  }});
}

export async function checkTalk(browser,work){
  const path=join(work,'talk.html');
  await writeFile(path,await buildTalk());
  for(const [lang,width] of [['tr',360],['en',1280]]){
    const page=await browser.newPage({viewport:{width,height:860}});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request')});
    try{
      await page.addInitScript(simulateConversation);
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(path).href);
      if(lang==='en')await page.click('#en');
      const tr=lang==='tr',input=page.locator('.chat-input');
      const controls=selector=>page.locator('.chat-'+selector);
      const click=selector=>controls(selector).click();
      const messages=controls('answer');
      const starts=()=>page.evaluate(()=>window.inputs.length);
      assert.equal(await starts(),0);
      await click('mic');assert.equal(await starts(),0);
      assert.ok(await page.evaluate(()=>document.activeElement.matches('.chat-deny')));
      await audit(page,'voice chat consent '+lang);
      await page.keyboard.press('Enter');
      assert.ok(await controls('consent').isHidden());
      await click('mic');await click('allow');
      await page.evaluate(()=>window.inputs.at(-1).onerror({error:'not-allowed'}));
      assert.equal(await starts(),1);assert.ok(await input.isEditable());
      await controls('auto').check();
      const lines=tr?['Güneş enerjisi','Örnek ver','Özetle']:['Solar energy','Give an example','Summarize'];
      for(const [n,text] of lines.entries()){
        await click('mic');
        if(n===0){
          assert.equal(await starts(),1);
          await click('allow');
        }
        assert.equal(await starts(),n+2);
        assert.ok(await controls('send').isDisabled());
        await page.evaluate(value=>window.sayToChat(value),text);
        assert.equal(await input.inputValue(),text);
        assert.equal(await messages.count(),n);
        assert.equal(await page.evaluate(()=>window.outputs.length),n);
        await click('send');
        await messages.nth(n).waitFor();
        const answer=await messages.nth(n).textContent();
        assert.ok(answer.includes(lines[0]));
        const spoken=await page.evaluate(()=>window.outputs.map(line=>[line.text,line.voice.localService,line.lang]));
        assert.equal(spoken.length,n+1);assert.ok(spoken[n][0].includes(lines[0]));
        assert.equal(spoken[n][1],true);assert.equal(spoken[n][2],tr?'tr-TR':'en-GB');
        assert.equal(await starts(),n+2);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      }
      assert.match(await messages.last().textContent(),tr?/iki çatıyı/:/rooftops/);
      await click('play');await click('play');
      assert.equal(await page.evaluate(()=>window.outputs.length),4);
      await page.keyboard.press('Escape');
      await audit(page,'voice chat reply '+lang);
      await click('mic');await page.keyboard.press('Escape');
      await page.evaluate(()=>window.sayToChat('Late input'));
      assert.equal(await input.inputValue(),'');
      await click('mic');
      await page.click(tr?'#en':'#tr');
      await page.evaluate(()=>window.sayToChat('Old language'));
      assert.equal(await input.inputValue(),'');assert.equal(await messages.count(),0);
      assert.ok(await page.evaluate(()=>window.inputs.at(-1).cancelled));
      await input.fill('PRIVATE');
      await click('mic');await click('allow');
      const beforeDialog=await starts();
      let warning;
      page.once('dialog',async dialog=>{warning=dialog.message();await dialog.dismiss()});
      await page.click(tr?'#tr':'#en');
      assert.match(warning,tr?/Earlier speech results/:/Önceki ses sonucu/);
      assert.doesNotMatch(warning,/PRIVATE/);
      assert.ok(await page.evaluate(()=>window.inputs.at(-1).cancelled));
      await page.evaluate(()=>window.sayToChat('Late result'));
      assert.equal(await input.inputValue(),'PRIVATE');assert.equal(await starts(),beforeDialog);
      const alert=page.locator('#captureWarning');
      assert.ok(await alert.isHidden());
      await click('mic');
      const startsBeforeFailure=await starts();
      await page.evaluate(()=>{window.inputs.at(-1).abort=()=>{throw Error('SECRET')}});
      await page.keyboard.press('Escape');
      assert.ok(await alert.isVisible());
      assert.match(await alert.innerText(),tr?/Microphone status could not be verified/:/Mikrofonun durumu doğrulanamadı/);
      assert.doesNotMatch(await alert.innerText(),/PRIVATE|SECRET/);
      await page.evaluate(()=>window.sayToChat('Late after failed stop'));
      assert.equal(await input.inputValue(),'PRIVATE');assert.equal(await starts(),startsBeforeFailure);
      await page.click('#guided');assert.ok(await alert.isVisible());
      assert.doesNotMatch(await page.innerText('#practiceStatus'),/Mic off|Mikrofon kapalı/i);
      await audit(page,'capture warning '+lang);

      await page.reload();
      assert.equal(await starts(),0);assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
      // Resolve the fake provider, then clear after the model but before the
      // panel gets to render. Only the second request may speak.
      const handoff=await page.evaluate(async language=>{
        const root=document.createElement('div'),queue=[];
        document.body.append(root);
        const panel=JarvisChatPanel.mount(root,{language,voice:JarvisChatVoice,autoRead:true,
          respond:()=>new Promise(resolve=>queue.push(resolve))});
        const get=key=>root.querySelector('.chat-'+key);
        const send=text=>{
          panel.input.value=text;
          return get('form').onsubmit(new Event('submit'));
        };
        const old=send('First');
        queue[0]('Old answer');await Promise.resolve();
        get('reset').click();
        const fresh=send('Second');await old;
        const pending=[panel.input.value,panel.input.disabled,get('log').children.length,outputs.length];
        queue[1]('Current answer');await fresh;
        const answer=get('answer').lastChild.textContent;
        get('log').addEventListener('focus',()=>panel.clear(),{once:true});
        panel.input.focus();
        const cleared=send('Third');queue[2]('Cleared on focus');await cleared;
        const result={pending,answer,spoken:outputs.map(line=>line.text),mics:inputs.length,
          cleared:get('log').hidden&&get('play').hidden};
        panel.dispose();root.remove();return result;
      },lang);
      assert.deepEqual(handoff,{pending:['Second',true,0,0],answer:'Current answer',
        spoken:['Current answer'],mics:0,cleared:true});
      console.log('PASS Chrome · mock provider reset before render and during focus · '+lang);
      assert.deepEqual(errors,[]);
      console.log('PASS Chrome · voice chat · '+lang+' · '+width+'px · consent, 3 turns, local playback, Escape, language reset, axe');
    }finally{await page.close()}
  }
}
