'use strict';
// rc.243 baseline for the two modules that read these synthetic records.
// A future schema change needs separate readers and a migration fixture.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const C=require('../web/commands.js');
const sample=require('./windows-interruption.cjs').sample;
const reference={
  commands:'a09ed670d98e52c085dfdc467dfc82c40fb6845c4fc3ca256cf10343789a3475',
  backup:'81e8aee2e8068ef5652ca938f8d4c11f0ae142152ec139a41d2d9497474f502f'
};
for(const [file,expected] of Object.entries(reference)){
  const bytes=fs.readFileSync(require.resolve('../web/'+file+'.js'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),expected,'rc.243 compatibility needs review for '+file);
}
for(const lang of ['tr','en']){
  const open=raw=>{const s=JSON.parse(raw);assert.ok(C.valid(s));return s};
  const initial=open(sample),current=open(JSON.stringify(initial));
  const apply=(s,text)=>{
    const d=C.preview(s,C.parse(text));
    assert.equal(d.kind,'draft');
    const result=C.apply(s,d,5000);
    assert.equal(result.kind,'saved');
    assert.notEqual(C.apply(result.state,d,5000).kind,'saved');
    return result.state;
  };
  const edit=apply(current,lang==='tr'?'Görev ekle Pilot':'Add task Pilot');
  const updated=apply(edit,lang==='tr'?'2 saat sonra Pilot hatırlat':'Remind me in 2 hours to Pilot');
  const returned=open(JSON.stringify(updated));
  assert.deepEqual(returned,updated);
  assert.deepEqual(returned.workNotes,initial.workNotes);
  assert.deepEqual(returned.tasks.slice(0,-1),initial.tasks);
  assert.deepEqual(returned.reminders.slice(0,-1),initial.reminders);
  assert.equal(returned.tasks.filter(t=>t.title==='Pilot').length,1);
  assert.equal(returned.reminders.filter(t=>t.title==='Pilot').length,1);
  console.log('PASS rc.243 / candidate / rc.243 shared schema',lang,'tasks=2 notes=1 reminders=4 replay=0');
}
