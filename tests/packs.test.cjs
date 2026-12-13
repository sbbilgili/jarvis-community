const {test}=require('node:test');
const a=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {join}=require('node:path');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const registry=require('../web/extensions.js');
const commands=require('../web/commands.js');
const file=name=>join(__dirname,'..','examples',name+'.json');
const first=readFileSync(file('workload'),'utf8');
function command(id,phrase='Example '+id){
  return {id,tr:{phrases:['Deneme '+id],title:'{open} açık',detail:'%{percent}'},
    en:{phrases:[phrase],title:'{open} open',detail:'{percent}%'}};
}
const encode=(...items)=>JSON.stringify({format:'jarvis-community-replies',version:1,commands:items});
const second=encode(command('brief'),command('totals'));
const pair=()=>registry.withPacks([first,second]);

test('Two v1 packs compose into a snapshot and preserve the current language and built-ins',()=>{
  const base=registry.withPack(first),combined=base.addPack(registry.withPack(second));
  a.deepEqual(combined.packs(),[{id:'workload',ids:['workload']},{id:'brief',ids:['brief','totals']}]);
  a.equal(combined.matchId('Jarvis, İŞ YÜKÜM!'),'workload');
  a.deepEqual(combined('Example totals',{open:3,done:1}),['3 açık','%25']);
  a.deepEqual(combined('Deneme brief',{lang:'en',open:1,done:1}),['1 open','50%']);
  a.equal(combined.matchId('Tasks left'),'count');
  a.equal(base.matchId('Example totals'),undefined);a.equal(registry.packs().length,0);
});
test('Package summaries and entry copies are independent of internal identifiers',()=>{
  const all=pair(),list=all.packs();
  list[0].id='edited';list[1].ids[0]='other';list.pop();
  all.entries('tr')[0].phrases.length=0;
  a.deepEqual(all.packs()[1],{id:'brief',ids:['brief','totals']});
  a.equal(all.matchId('İş yüküm'),'workload');
});
test('Disable removes exactly one package including its secondary commands',()=>{
  const all=pair(),single=all.withoutPack('brief');
  a.equal(single.matchId('Example brief'),undefined);
  a.equal(single.matchId('Deneme totals'),undefined);
  a.equal(single.matchId('My workload'),'workload');
  a.equal(single.withoutPack('workload').matchId('Task summary'),'summary');
  a.equal(all.matchId('Deneme totals'),'totals');
  for(const name of ['totals',null,'not-installed'])a.throws(()=>all.withoutPack(name),/missing/);
});
test('A phrase collision across languages rejects the entire new pack',()=>{
  const base=registry.withPack(first);
  const collision=registry.withPack(encode(command('new-one'),command('late','Jarvis, IS  YUKUM!')));
  a.throws(()=>base.addPack(collision),/conflict/);
  a.equal(base.matchId('Example new-one'),undefined);a.equal(base.matchId('My workload'),'workload');
});
test('A new package cannot shadow an existing secondary ID or a command in a different pack',()=>{
  const r=pair();
  a.throws(()=>r.addPack(registry.withPack(encode(command('totals')))),/conflict/);
  const invalid=registry.withPack(encode(command('brief','My workload')));
  a.throws(()=>r.addPack(invalid,{replace:true}),/conflict/);
  a.equal(r.matchId('Example totals'),'totals');
});
test('An explicit replacement changes only the identified pack and drops old aliases',()=>{
  const r=pair(),update=registry.withPack(encode(command('brief','Today report')));
  a.throws(()=>r.addPack(update),/conflict/);
  a.throws(()=>r.addPack(update,{replace:'yes'}),/conflict/);
  const next=r.addPack(update,{replace:true});
  a.equal(next.matchId('Today report'),'brief');
  a.equal(next.matchId('Example totals'),undefined);a.equal(next.matchId('Example brief'),undefined);
  a.equal(next.matchId('My workload'),'workload');a.equal(r.matchId('Example brief'),'brief');
  a.throws(()=>registry.addPack(update,{replace:true}),/missing/);
});
test('Package limit applies to additions, permits an update and frees a slot after removal',()=>{
  a.equal(registry.maxPacks,6);
  const raw=Array.from({length:7},(_,n)=>encode(command('pack-'+n)));
  const r=registry.withPacks(raw.slice(0,6));
  const seventh=registry.withPack(raw[6]);
  a.throws(()=>registry.withPacks(raw),/limit/);a.throws(()=>r.addPack(seventh),/limit/);
  a.equal(r.addPack(registry.withPack(raw[1]),{replace:true}).packs().length,6);
  a.equal(r.withoutPack('pack-1').addPack(seventh).matchId('Deneme pack-6'),'pack-6');
});
test('Reject malformed batches, combined registries and objects pretending to be packs',()=>{
  const all=pair();
  for(const value of [null,[],123,'string',[first,'bad'],[first,first]])a.throws(()=>registry.withPacks(value));
  for(const fake of [null,registry,all,{entries(){throw Error('unexpected')}}])a.throws(()=>all.addPack(fake),/invalid/);
});
test('Speech alternatives referring to different packs cannot be accepted as a single action',()=>{
  const r=pair();
  a.equal(commands.resolveSpeech(['My workload','Example totals'],r.matchId).code,'ambiguous');
  a.equal(commands.resolveSpeech(['Example totals','Deneme totals'],r.matchId).kind,'accepted');
});
test('The CLI checks multiple files together without printing partial success on a conflict',()=>{
  const cli=join(__dirname,'../checks/extension.cjs');
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
  const bad=run(file('workload'),file('workload'));
  a.equal(bad.status,1);a.equal(bad.stdout,'');a.match(bad.stderr,/ERROR · conflict/);
  a.doesNotMatch(bad.stderr,/workload|\.json/);
  const ok=run(file('workload'),file('day-review'));
  a.equal(ok.status,0);a.match(ok.stdout,/TR workload/);a.match(ok.stdout,/EN day-review/);
  a.match(ok.stdout,/OK · 2/);
});
test('The day review template combines progress and reminders without reading task text',()=>{
  const both=registry.withPacks([first,readFileSync(file('day-review'),'utf8')]);
  const counts={open:3,done:7,due:2,scheduled:5,get tasks(){throw Error('private')},get chat(){throw Error('private')}};
  a.deepEqual(both('Gün sonu',counts),['7 / 10 tamamlandı','İlerleme %70 · 3 açık görev · Zamanı gelen hatırlatıcılar 2']);
  a.deepEqual(both('Daily review',{open:0,done:0,due:0,lang:'en'}),['0 / 0 complete','Progress 0% · Open tasks 0 · Reminders due 0']);
});
test('Standalone builder is self-contained, reproducible and cannot access storage, speech, tasks or a provider',async()=>{
  const {buildBuilder}=await import('../checks/build-pilot.mjs');
  const page=await buildBuilder();
  a.equal(page,await buildBuilder());a.match(page,/connect-src 'none'/);a.match(page,/MIT License/);
  a.ok(page.includes('v'+require('../package.json').version));
  a.doesNotMatch(page,/localStorage|sessionStorage|indexedDB|fetch\(|getUserMedia|MediaRecorder|<script src|innerHTML|\/api\/|XMLHttpRequest|sendBeacon|SpeechRecognition|eval\(/);
  const parts=[...page.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  a.equal(parts.length,4);
  for(const [, ,body] of parts)a.ok(page.includes("'sha256-"+createHash('sha256').update(body).digest('base64')+"'"));
});
