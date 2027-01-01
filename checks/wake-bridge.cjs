'use strict';
const createWakeBridge=require('../web/wake-bridge.js');
const dialogue=require('../web/dialogue.js');
async function runChecks(factory) {
 const results=[];
 for(const language of ['tr','en']){
  let clock=0,release;
  const d=factory(()=>release===undefined?Promise.resolve():new Promise(r=>{release=r}));
  const x=createWakeBridge(d,language,()=>clock),tr=language==='tr';
  const word=tr?'Rüzgâr':'Wind',why=tr?'Neden?':'Why?';
  let n=0;
  const ok=(v,label)=>{if(!v)throw Error(language+' '+label);n++};
  const wake=()=>ok(x.capture()('Jarvis')==='wake','wake');
  const negatives=['','Jarvi','Jarviss','Jervis','jar vis','Jarvis Jarvis',tr?'Hello Jarvis':'Merhaba Jarvis',tr?'Jarvis dur':'Jarvis stop'];
  for(const q of negatives)ok(x.capture()(q)==='ignored','negative');
  ok(x.view().mode==='asleep','false wake');
  wake();ok(x.capture()('Jarvis')==='duplicate','duplicate');
  ok(x.view().metrics.approvals===0&&!x.approve(1),'no automatic listen');
  clock=9999;ok(x.view().mode==='ready','before expiry');
  clock++;ok(x.view().mode==='asleep'&&x.view().metrics.misses===1,'miss');
  wake();const put=x.approve(true);
  ok(put(word)&&!put('replay')&&!x.view().history.length,'draft only');
  ok(await x.send()==='reading','response');
  const late=x.completion();
  ok(x.interrupt()&&!late()&&x.view().mode==='ready','barge in');
  ok(await x.send(true)==='blocked','renew consent');
  ok(x.approve(true)(why)&&await x.send(true)==='reading','follow up');
  ok(x.view().history.at(-1).answer.includes(word),'context');
  const queued=x.capture();x.sleep();clock+=1500;
  ok(queued('Jarvis')==='stale'&&x.view().mode==='asleep','old wake');
  wake();const old=x.approve(true);const prior=x.view().metrics;x.change('work',language);
  ok(!old('late')&&!x.view().history.length&&!x.view().buffer,'profile reset');
  wake();ok(x.approve(true)(why),'work');
  ok(await x.send(true)==='reading'&&!x.view().history.at(-1).answer.includes(word),'isolation');
  ok(x.completion()()&&x.view().mode==='asleep','no restart');
  const counts=x.view().metrics;for(const k of Object.keys(counts))counts[k]+=prior[k];
  ok(counts.wakes===4&&counts.duplicates===1&&counts.misses===1,'counts');
  const y=createWakeBridge(factory(()=>new Promise(r=>{release=r})),language,()=>clock);
  y.capture()('Jarvis');const expire=y.approve(true);clock+=15000;
  ok(!expire('late')&&y.view().mode==='asleep','permission timeout');
  y.capture()('Jarvis');y.approve(true)(word);const pending=y.send();
  y.change('work',language);release();
  ok(await pending==='stale'&&!y.view().history.length,'delayed answer');
  results.push({language,checks:n,positive:counts.wakes,negatives:negatives.length,falseWake:0,duplicatesBlocked:counts.duplicates,deliberateMiss:counts.misses});
 }
 return results;
}

const run=()=>runChecks(wait=>dialogue.create({respond:async payload=>{await wait();return dialogue.answer(payload)}}));
module.exports=run;
if(require.main===module)run().then(rows=>console.log(JSON.stringify(rows))).catch(err=>{console.error(err);process.exitCode=1});
