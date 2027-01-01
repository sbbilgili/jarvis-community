const {test}=require('node:test');
const a=require('node:assert/strict');
const {groups,valid}=require('../checks/reminder-suite.cjs');
test('Reminder suite covers 14 distinct groups and 62 language runs',()=>{
 a.equal(groups.length,14);
 a.equal(new Set(groups.map(g=>g[0])).size,14);
 a.equal(groups.reduce((n,g)=>n+g[2].length,0),62);
});
test('Reminder suite rejects duplicates, missing languages and a false replay result',()=>{
 const output=['tr','en'].map(l=>'CUT '+l+' verified=1 visible=pending writes=0 receipt=1\nPASS verify-result-crash '+l+' abort disk=3 freshApproval=false old=0 new=1 replay=0').join('\n');
 const check=s=>valid('verify-result-crash',s);
 a.ok(check(output));
 for(const bad of [output+ '\n'+output,output.replaceAll(' en ',' tr '),output.replace('replay=0','replay=1'),output.replace('visible=pending','visible=verified')])a.ok(!check(bad));
});
test('Wrong lock mode or winner cannot satisfy a race check',()=>{
 const out=['tr','en'].flatMap(l=>['dismiss','postpone'].map(t=>'PASS race '+l+' '+t+' normal winner='+t+' locks=true writes=1 stale=0 old=0 new='+Number(t==='postpone')+' replay=0')).join('\n');
 a.ok(valid('race-restart',out));
 a.ok(!valid('race-restart',out.replace('locks=true','locks=false')));
 a.ok(!valid('race-restart',out.replace('winner=dismiss','winner=postpone')));
});
