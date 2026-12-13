const {test}=require('node:test');
const a=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const replies=require('../web/extensions.js');
const C=require('../web/commands.js');
const raw=fs.readFileSync(path.join(__dirname,'../examples/workload.json'),'utf8');
const change=fn=>{
  const file=JSON.parse(raw);fn(file.commands[0],file);
  return JSON.stringify(file);
};
const context={lang:'tr',open:2,done:1,scheduled:4,due:3};

test('Original task counts still work in both languages',()=>{
  a.deepEqual(replies('Jarvis, kaç görevim kaldı?',context),['2 açık görev','Tamamlanmamış görev sayısı']);
  a.equal(replies('tasks left',{lang:'en',open:1})[0],'1 open task');
  a.equal(replies.matchId('Kalan görevler'),'count');
});
test('Task summary reports correct percentages including an empty list',()=>{
  a.deepEqual(replies('Görev özeti',context),['1 / 3 tamamlandı','2 açık görev · %33 ilerleme']);
  a.deepEqual(replies('Task summary',{lang:'en'}),['0 of 0 complete','Open tasks · 0 · Progress 0%']);
  a.equal(replies('Görev özetimi göster',{done:1,open:1})[1],'1 açık görev · %50 ilerleme');
});
test('The example loads locally with both languages and a shared wake word',()=>{
  const r=replies.withPack(raw);
  a.equal(r.matchId('JARVİS, İŞ YÜKÜM!'),'workload');
  a.equal(r.matchId('  carvis:  is  yukumu goster...'),'workload');
  a.equal(r('İş yüküm',context)[1],'4 hatırlatıcı bekliyor. Zamanı gelen hatırlatıcı sayısı 3.');
  a.equal(r('show my workload',{...context,lang:'en'})[0],'Open tasks · 2');
  a.equal(r('İş yüküm',{...context,lang:'en'})[0],'Open tasks · 2');
  a.equal(r.matchId('Görev özeti'),'summary');
  a.equal(r.matchId('Kaç görevim kaldı?'),'count');
  a.equal(replies.matchId('İş yüküm'),undefined);
});
test('Unknown, partial, oversized and negative commands never run the pack',()=>{
  const r=replies.withPack(raw);
  for (const text of [null,{},'','İş yükümü gösterme','my workload and confirm',
    'show my workload later','my workload'+' '.repeat(301),'delete task 1','onayla','İptal et']){
    a.equal(r.matchId(text),undefined);
    a.equal(r(text,context),undefined);
  }
});
test('Aliases cannot override built-in or state-changing commands',()=>{
  for(const phrase of ['Onayla','Cancel','Jarvis, saat kaç?', 'İptal et!','Görev ekle kitap',
    'Görev 1 sil','Görevlerimi göster','Rename task 2 to report','5 dakika sonra prova',
    'GÖREV ÖZETİ','tasks left','Jarvis, How many tasks are left?', 'Ne yapabilirsin?']){
    a.throws(()=>replies.withPack(change(x=>{x.tr.phrases=[phrase]})),/conflict/);
  }
});
test('Duplicate names, aliases in another language and normalized duplicates are rejected',()=>{
  for(const edit of [
    x=>x.id='count',x=>x.id='time',x=>x.en.phrases.push('is yukUM!'),
    x=>x.tr.phrases.push('İş  yüküm?'),(x,p)=>p.commands.push({...x}),
    (x,p)=>p.commands.push({...x,id:'second'})
  ])a.throws(()=>replies.withPack(change(edit)),/conflict/);
});
test('Reject unrelated files, unknown fields, malformed text and unknown placeholders',()=>{
  for(const edit of [
    (x,p)=>p.format='other',(x,p)=>p.version='1',(x,p)=>p.version=2,
    (x,p)=>p.commands=[],(x,p)=>p.commands=Array(13).fill(x),
    x=>x.id='Bad id',x=>x.tr.phrases=[],x=>x.en.phrases=[null],
    x=>x.tr.phrases=['.'],x=>x.en.title=' ',x=>x.en.detail='x'.repeat(241),
    x=>x.en.title='{title}',x=>x.tr.title='{open + 1}',x=>x.en.detail='{open',
    x=>x.tr.detail='{__proto__}',x=>x.tr.detail='line\nbreak',x=>x.en.title='{{open}}',
    x=>x.tr.run='anything',x=>x.en=null,x=>x.url='anywhere',(x,p)=>p.other=[]
  ])a.throws(()=>replies.withPack(change(edit)));
  for(const text of [null,'', 'bad JSON','[]','{}',JSON.stringify(C.initial()),'{"__proto__":{}}'])a.throws(()=>replies.withPack(text));
  a.throws(()=>replies.withPack('ç'.repeat(40000)),/large/);
});
test('The whole pack fails if even one entry is invalid',()=>{
  a.throws(()=>replies.withPack(change((x,p)=>p.commands.push({id:'broken'}))));
  a.equal(replies('İş yüküm',context),undefined);
});
test('The formatter only consumes nonnegative integer counts',()=>{
  const entry=replies.withPack(change(x=>x.tr.detail='{open} {done} {total} {percent} {due} {scheduled} {reminders}'));
  const info=Object.freeze({...context,token:'private',tasks:['hidden']});
  a.equal(entry('İş yüküm',info)[1],'2 1 3 33 3 4 7');
  a.equal(entry('İş yüküm',{open:'private',done:-2,due:NaN,scheduled:1.2})[1],'0 0 0 0 0 0 0');
});
test('Modifying the returned preview cannot change matching or responses',()=>{
  const r=replies.withPack(raw);
  const list=r.entries('tr');list[0].phrases[0]='Sil';list[0].title='Sil';
  a.equal(r.matchId('Sil'),undefined);a.equal(r('İş yüküm',context)[0],'2 açık görev');
});
test('Decode UTF-8 with BOM. Reject oversized files before reading them',async()=>{
  a.equal((await replies.readFile(new Blob(['\ufeff'+raw]))).matchId('İş yüküm'),'workload');
  let accessed=false;
  await a.rejects(replies.readFile({size:65537,arrayBuffer(){accessed=true}}),/large/);
  a.equal(accessed,false);
  await a.rejects(replies.readFile(new Blob([new Uint8Array([255])])),/invalid/);
});

test('Two commands share a pack without leaking their responses into one another',()=>{
  const pack=replies.withPack(change((item,file)=>file.commands.push({
    id:'second',tr:{phrases:['İkinci rapor'],title:'{total} görev',detail:'%{percent}'},
    en:{phrases:['Second report'],title:'{total} tasks',detail:'{percent}%'}
  })));
  a.equal(pack.entries().length,2);
  a.deepEqual(pack('Second report',{...context,lang:'en'}),['3 tasks','33%']);
  a.equal(pack('İş yüküm',context)[0],'2 açık görev');
});
test('CLI validates the sample and rejects a different JSON format with no file contents in errors',()=>{
  const {spawnSync}=require('node:child_process');
  const run=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'../checks/extension.cjs'),...args],{encoding:'utf8'});
  const good=run();a.equal(good.status,0);a.match(good.stdout,/TR workload/);a.match(good.stdout,/EN workload/);
  const bad=run(path.join(__dirname,'../package.json'));
  a.equal(bad.status,1);a.equal(bad.stdout,'');a.match(bad.stderr,/ERROR · invalid/);
  a.doesNotMatch(bad.stderr,/jarvis-community|package.json/);
});
