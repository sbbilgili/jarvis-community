'use strict';
const a=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const fixture=require('../web/restore-session.js').fixture();
const backup=require('../web/backup.js');
const origin='https://jarvis.invalid';
const html=`<!doctype html><meta charset="utf-8"><title>Jarvis · test</title>
<button disabled id="inspect">Önizle</button><button disabled id="edit">Notu değiştir</button>
<label><input disabled type="checkbox" id="consent">Onay</label>
<button disabled id="save">Geri yükle</button><button id="cancel">İptal</button>
<div id="status"></div><pre id="summary"></pre><p id="warning"></p>`+
 ['commands.js','spaces.js','backup.js','restore-session.js','receipt-review.js','tab-restore.js'].map(n=>
 '<script>'+fs.readFileSync(path.join(__dirname,n==='tab-restore.js'?'':'../web',n),'utf8')+'</script>').join('');
const wait=(p,s)=>p.waitForFunction(state=>document.getElementById('status').textContent===state,s,{polling:15});
const click=(p,k)=>p.click('#'+k);
const snapshot=p=>p.evaluate(()=>window.snapshot());
async function review(p){
 await click(p,'inspect');await wait(p,'preview');
 a.ok(await p.isDisabled('#save'));await click(p,'consent');
 a.ok(await p.isEnabled('#save'));
}
async function clean(p){
 a.ok(await p.isDisabled('#save'));a.equal(await p.isChecked('#consent'),false);
 a.equal(await p.textContent('#summary'),'');
}
function expected(edited){
 const state=structuredClone(fixture.current);
 if(edited){state.workNotes[0].text='Giriş güney kapısından';state.revision++}
 const diff=backup.compare(state,fixture.file,'work');
 return (edited?diff.reviewIndependent():diff.reviewSelected([])).apply(state);
}
async function intercept(context,errors){
 await context.route('**/*',route=>{
   if(route.request().url().split('#')[0]!==origin+'/'){errors.push('unexpected request');return route.abort()}
   return route.fulfill({contentType:'text/html',body:html,headers:{
    'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'",
    'Permissions-Policy':'geolocation=(), camera=(), microphone=()'}});
 });
}
module.exports={origin,fixture,wait,click,snapshot,review,clean,expected,intercept};
