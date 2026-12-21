const {test}=require('node:test');
const a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const match=(text,language='tr',final=true)=>require('../web/wake.js')({text,language,final});
test('Wake: Turkish direct addresses and both capital I variants',()=>{
  for(const s of ['Jarvis','JARVİS!','JARVIS','Hey, Jarvis?','Merhaba Jarvis.','  merhaba,   JarviS  ','JARVI\u0307S'])a.equal(match(s),true,s);
});
test('Wake: English greetings and explicit language boundaries',()=>{
  for(const s of ['Jarvis','Hey Jarvis','Hello, Jarvis!','HELLO JARVIS?'])a.equal(match(s,'en'),true,s);
  a.equal(match('Merhaba Jarvis','en'),false);a.equal(match('Hello Jarvis'),false);
});
test('Wake: mentions and quotations stay idle',()=>{
  for(const s of ['Jarvis hakkında konuşalım','“Jarvis”','Jarvis dedi','Jarvis’in','Say Jarvis','Jarvis is ready','"Hey Jarvis"','Not Jarvis']) {
    for(const lang of ['tr','en'])a.equal(match(s,lang),false,s);
  }
});
test('Wake: no command, confirmation or repeated phrase is accepted',()=>{
  for(const s of ['Jarvis, sil','Jarvis onaylıyorum','Hey Jarvis, yes','Jarvis! Jarvis','Jarvis. Delete','Jarvis\n','Jarvis;']) {
    for(const lang of ['tr','en'])a.equal(match(s,lang),false,s);
  }
});
test('Wake: incomplete results and invalid input fail closed',()=>{
  const detect=require('../web/wake.js');
  for(const input of [null,{},'Jarvis',{text:'Jarvis',language:'tr'}, {text:'Jarvis',language:'tr',final:1}])a.equal(detect(input),false);
  for(const s of [null,42,{},['Jarvis'],'','   ',' '.repeat(100)+'Jarvis'])a.equal(match(s),false);
  a.equal(match('Jarvis','fr'),false);a.equal(match('Jarvis','en',false),false);
});
test('Wake: reject hidden characters, lookalikes and markup',()=>{
  for(const s of ['Jarvis\u200b','Jar\u0000vis','Jarvіs','Jarvis\u202e','Ｊａｒｖｉｓ','<b>Jarvis</b>','Jarvis<svg>','Jarvis2'])a.equal(match(s),false,s);
});
test('Wake: a match leaves no activation behind',()=>{
  for(let i=0;i<100;i++){
    a.equal(match('Jarvis'),true);a.equal(match('Jarvis nasıl çalışır?'),false);
  }
});
test('Wake: portable page is reproducible and isolated',async()=>{
  const {buildWake}=await import('../checks/build-pilot.mjs');
  const html=await buildWake();
  a.equal(await buildWake(),html);
  a.ok(html.includes(JSON.parse(readFileSync(join(__dirname,'../package.json'))).version));
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/<script[^>]+src=|getUserMedia|SpeechRecognition|speechSynthesis|localStorage|sessionStorage|fetch\(|XMLHttpRequest|WebSocket|JarvisCommands|innerHTML/);
});
