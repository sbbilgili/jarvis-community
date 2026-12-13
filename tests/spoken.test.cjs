const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js');
const replies=require('../web/extensions.js');

test('Spoken Turkish cardinals from 1 through 99 match task numbers and minutes',()=>{
  const units='- bir iki üç dört beş altı yedi sekiz dokuz'.split(' ');
  const tens='- on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split(' ');
  for(let id=1;id<=99;id++){
    const words=[tens[Math.floor(id/10)],units[id%10]].filter(w=>w!=='-').join(' ');
    a.deepEqual(C.parse('Görev '+words+' tamamla'),{kind:'done',id},words);
    a.deepEqual(C.parse(words+' dakika sonra Mola'),{kind:'remind',title:'Mola',seconds:id*60},words);
  }
});
test('English numbers 1–99 work with spaces and hyphens without modifying the title',()=>{
  const small='- one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const tens='- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  for(let id=1;id<=99;id++){
    const words=id<20?small[id]:tens[Math.floor(id/10)]+(id%10?' '+small[id%10]:'');
    a.deepEqual(C.parse('Complete task '+words),{kind:'done',id},words);
    const hyphenated=words.replace(' ','-');
    a.deepEqual(C.parse('Rename task '+hyphenated+' to Çay 2'),{kind:'rename',id,title:'Çay 2'},words);
    a.deepEqual(C.parse('Remind me in '+words+' seconds to Call 42'),{kind:'remind',title:'Call 42',seconds:id},words);
  }
});
test('Turkish inflections refer to the displayed ID, including after prior deletions',()=>{
  const tails=['biri','ikiyi','üçü','dördü','beşi','altıyı','yediyi','sekizi','dokuzu'];
  for(const [i,name] of tails.entries()){
    a.deepEqual(C.parse('Görev on '+name+' bitir'),{kind:'done',id:11+i});
  }
  a.deepEqual(C.parse('Görev kırk dördün adını İşyeri Çizimi olarak değiştir.'),{kind:'rename',id:44,title:'İşyeri Çizimi'});
  a.deepEqual(C.parse('Görev on ikinin adını İstanbul olarak değiştir.'),{kind:'rename',id:12,title:'İstanbul'});
  a.deepEqual(C.parse('Görev doksanı yeniden aç'),{kind:'reopen',id:90});
  a.deepEqual(C.parse('Görev #102’yi tamamla'),{kind:'done',id:102});
  const state={...C.initial(),nextId:14,tasks:[{id:12,title:'A',done:false},{id:13,title:'B',done:false}]};
  const d=C.preview(state,C.parse('Görev on ikiyi tamamla'));
  a.equal(d.id,12);a.equal(state.tasks[0].done,false);
  a.deepEqual(C.apply(state,d).state.tasks.map(t=>t.done),[true,false]);
  a.equal(C.preview(state,C.parse('Görev biri sil')).code,'missing');
});
test('Typed numeric forms, command prefixes, wording and title accents are preserved',()=>{
  a.deepEqual(C.parse('Jarvis, bana yirmi beş dakika sonra Çizimi gözden geçir hatırlat.'),
    {kind:'remind',title:'Çizimi gözden geçir',seconds:1500});
  a.deepEqual(C.parse('Görev 1 adını Adı saklı olarak değiştir'),{kind:'rename',id:1,title:'Adı saklı'});
  a.deepEqual(C.parse('Görev iki adını İsmini sor olarak değiştir'),{kind:'rename',id:2,title:'İsmini sor'});
  a.deepEqual(C.parse('Rename task one to to do'),{kind:'rename',id:1,title:'to do'});
  a.deepEqual(C.parse('Görev 102’nin adını İŞ PLANI olarak değiştir'),{kind:'rename',id:102,title:'İŞ PLANI'});
  a.deepEqual(C.parse('görev 7yi sil'),{kind:'remove',id:7});
  a.deepEqual(C.parse('2. görevi tamamla'),{kind:'done',id:2});
});
test('Malformed numbers, negations and unsupported combinations never select an ID or duration',()=>{
  for(const text of ['Görev on iki silme','Görev yirmi üçü tamamlama','Görev bir iki sil',
    'Görev 0 sil','Görev on two bitir','Delete task minus','Delete task twenty one hundred',
    'Complete task 9007199254740992','Complete task one two','Complete task 23.1',
    'Delete task twenty-','On beş dakika sonra su içmeyi hatırlatma','Remind me in twenty üç minutes to leave',
    'Görev on ikinin adını Belge olarak değiştirme']){
    a.equal(C.parse(text).kind,'error',text);
  }
});
test('Speech agreement compares exact operation, target, text and duration',()=>{
  for(const [first,...others] of [
    ['Görev on ikiyi tamamla','Görev 12’yi tamamla','Complete task twelve'],
    ['Yirmi beş dakika sonra Mola','25 dakika sonra Mola'],
    ['İptal et','Vazgeçtim','Cancel'],['Onayla','Onaylıyorum','Confirm'],
    ['Görev özeti','Task summary'],['Saat kaç?','Time']
  ]){
    a.deepEqual(C.resolveSpeech([first,...others],replies.matchId),{kind:'accepted',text:first});
  }
  for(const choices of [
    ['Onayla','Onaylama'], ['Confirm','Cancel'],['İptal et','Onayla'],['Confirm',''],
    ['Delete task one','Delete task two'],['Complete task one','Delete task one'],
    ['Add task Şeker','Add task Seker'],['10 dakika sonra X','10 saniye sonra X'],
    ['Görev özeti','Kaç görevim kaldı?'],['Unknown','Confirm'],['Confirm','I confirm','Unknown'],
    ['Complete task one',null]
  ]){
    a.deepEqual(C.resolveSpeech(choices,replies.matchId),{kind:'error',code:'ambiguous'});
  }
  a.equal(C.resolveSpeech([]).code,'no-speech');
  a.equal(C.resolveSpeech([' ','Confirm']).code,'no-speech');
});
test('Packs cannot mask new number commands and only their own aliases agree',()=>{
  const pack=require('../examples/workload.json');
  const reply=replies.withPack(JSON.stringify(pack));
  const first=pack.commands[0].tr.phrases[0], second=pack.commands[0].en.phrases[0];
  a.equal(C.resolveSpeech([first,second],reply.matchId).kind,'accepted');
  a.equal(C.resolveSpeech([first,'Onayla'],reply.matchId).code,'ambiguous');
  const changed=structuredClone(pack);
  changed.commands[0].tr.phrases=['Görev on ikiyi tamamla'];
  a.throws(()=>replies.withPack(JSON.stringify(changed)),/conflict/);
});
