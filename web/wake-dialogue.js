'use strict';
(()=>{
const get=id=>document.getElementById(id);
const d=JarvisDialogue.create({respond:payload=>new Promise(resolve=>setTimeout(()=>resolve(JarvisDialogue.answer(payload)),700))});
const x=JarvisWakeBridge(d);
let put,feedback='';
const t=(a,b)=>get('language').value==='tr'?a:b;
function clear(){feedback='';put=null;get('text').value='';get('context').checked=false;get('keyword').value='Jarvis'}
function render(){
 const v=x.view(),s=v.mode;
 const state={asleep:t('Uykuda','Asleep'),ready:t('Onay bekliyor','Awaiting approval'),listening:t('Tek mesaj izni','One message allowed'),draft:t('Taslak','Draft'),waiting:t('Yanıt bekleniyor','Waiting'),reading:t('Okuma provası','Simulated playback')};
 get('state').dataset.mode=v.enabled?s:'off';
 const label=v.enabled?state[s]:t('Kapalı','Off');
 if(get('state').textContent!==label)get('state').textContent=label;
 get('toggle').textContent=v.enabled?t('Uyandırmayı kapat','Disable wake'):t('Uyandırmayı aç','Enable wake');
 get('go').disabled=!v.enabled;
 if(s!=='asleep')feedback='';
 get('feedback').textContent=feedback;
 get('checks').textContent=t('Yerel metin provası · Mikrofon ve ağ kapalı','Local text exercise · Microphone and network off');
 get('permit').disabled=s!=='ready';get('draft').disabled=get('text').disabled=s!=='listening';
 get('send').disabled=s!=='draft';get('stop').disabled=!['reading','waiting'].includes(s);
 if(s!=='listening'){put=null;get('text').value=''}
 get('log').textContent=v.history.map(r=>r.question+' → '+r.answer).join('\n')+'\n'+v.buffer+'\n'+t('Uyanma / tekrar / süre aşımı','Wake / duplicate / expiry')+' · '+[v.metrics.wakes,v.metrics.duplicates,v.metrics.misses].join(' / ');
}
function reset(){
 clear();x.change(get('profile').value,get('language').value);document.documentElement.lang=get('language').value;
 const labels={title:['Uyandırma ve konuşma','Wake and conversation'],help:['Yalnız metin. Jarvis ile uyandır, 10 saniyede onay ver. 15 saniyede konu girip taslak oluştur. Gönder, sözünü kes ve yeniden izin ver. Bağlamı seçerek “Neden?” yaz.','Text only. Wake with Jarvis, approve within 10 seconds and draft a topic within 15 seconds. Send, interrupt, grant permission again and ask “Why?” with context enabled.'],cue:['Uyandırma ifadesi','Wake phrase'],go:['Tetikle','Trigger'],permit:['Bir kez izin ver','Approve once'],message:['Örnek söz','Simulated speech'],draft:['Taslak oluştur','Draft'],send:['Gönder','Send'],remember:['Son üç turu kullan','Include last three turns'],stop:['Sözünü kes','Interrupt'],sleep:['Uyut','Sleep']};
 for(const [id,pair] of Object.entries(labels))get(id).textContent=t(...pair);
 render();
}
get('language').onchange=get('profile').onchange=reset;
get('toggle').onclick=()=>{clear();x.enable(!x.view().enabled);render()};
get('go').onclick=()=>{const r=x.capture()(get('keyword').value);feedback=r==='ignored'?t('İfade tanınmadı.','Phrase ignored.'):r==='duplicate'?t('Tekrar engellendi.','Duplicate ignored.'):'';render()};
get('permit').onclick=e=>{if(e.isTrusted&&!document.hidden){put=x.approve(true);render()}};
get('draft').onclick=()=>{put?.(get('text').value);render()};
get('send').onclick=async e=>{if(!e.isTrusted||document.hidden)return;const p=x.send(get('context').checked);render();if(await p==='reading'){const done=x.completion();setTimeout(()=>{done();render()},4000)}render()};
get('stop').onclick=()=>{x.interrupt();render()};
get('sleep').onclick=()=>{clear();x.sleep();render()};
document.onvisibilitychange=()=>{if(document.hidden){clear();x.sleep();render()}};
window.onpagehide=reset;reset();setInterval(render,250);

})();
