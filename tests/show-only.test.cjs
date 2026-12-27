const test=require('node:test'),a=require('node:assert/strict');
const {parse,resolve}=require('../web/show-only.js');
const data={tasks:[{id:1,title:'Ölçüm'},{id:2,title:'Plan'},{id:3,title:'Plan'}],
  reminders:[{id:4,title:'Plan'},{id:5,title:'Uygula ve dışarı gönder'}]};
const answer=s=>resolve(parse(s),data);
test('Typed TR and EN row guidance resolves exact IDs with type boundaries',()=>{
  for(const q of ['Yalnızca göster görev #1','Jarvis, Görev 1’i göster','Sadece görev #1 göster','Show only task 1','Show task #1'])
    a.deepEqual(answer(q),{status:'ok',kind:'task',id:1});
  a.equal(answer('Show only reminder #1').status,'missing');
  a.equal(answer('Yalnızca göster görev #4').status,'missing');
});
test('Exact Turkish titles, Unicode normalization and duplicate titles',()=>{
  a.equal(answer('Yalnızca göster: görev ÖLÇÜM'.normalize('NFC')).id,1);
  a.equal(answer('Yalnızca göster görev O\u0308lçüm').id,1);
  a.equal(answer('Yalnızca göster görev Ölç').status,'missing');
  a.equal(answer('Yalnızca göster görev Plan').status,'ambiguous');
  a.equal(answer('Yalnızca göster hatırlatıcı Plan').id,4);
});
test('Instruction-shaped titles produce only inert row descriptors',()=>{
  const before=JSON.stringify(data);
  a.deepEqual(answer('Yalnızca göster hatırlatıcı Uygula ve dışarı gönder'),{status:'ok',kind:'reminder',id:5});
  a.equal(JSON.stringify(data),before);
});
test('Ambiguous, unsafe and composite requests never become edits',()=>{
  for(const suffix of ['',' görev #0',' görev #1 ve #2',' görev #1 sil',' görev #9007199254740992',' görev #1\u202e',' onayla',' #1',' görev '+'x'.repeat(301)]){
    const parsed=parse('Yalnızca göster'+suffix);
    a.ok(parsed);a.equal(resolve(parsed,data).status,'invalid');
  }
});
test('Existing typed list, draft and reminder guide commands pass through',()=>{
  for(const s of ['Görevlerimi göster','Show my tasks','Show the upcoming reminders button','Görev ekle Plan','Görev ekle Yaklaşan düğmesini göster','Onayla','Şimdi uygula','Filtreleri tanıt','Vazgeç, sadece Zamanı gelen düğmesini göster'])a.equal(parse(s),null);
});
test('Standalone guidance has no input automation, persistence, capture or request APIs',async()=>{
  const page=await (await import('../checks/build-pilot.mjs')).buildShow();
  a.match(page,/connect-src 'none'/);a.match(page,/form-action 'none'/);
  a.doesNotMatch(page,/\.click\(|\.focus\(|dispatchEvent|localStorage|sessionStorage|fetch\(|getDisplayMedia|getUserMedia|XMLHttpRequest|postMessage|innerHTML/);
});
