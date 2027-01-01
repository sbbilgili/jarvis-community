'use strict';
// Run local fixtures only. A successful run is never a physical acceptance.
const {spawnSync}=require('node:child_process');
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const reminders=require('./reminder-suite.cjs');
const checks=[
 ['schema',['checks/phase-a-version.cjs'],['shared schema tr','shared schema en']],
 ['approval',['checks/phase-a-evidence.cjs','--approval-only'],['PASS W01 tr','PASS W01 en','PASS W01 checks TR/EN']],
 ['wake',['checks/phase-a-evidence.cjs','--wake-only'],['PASS wake acceptance','PASS tr locks=false closed','PASS en locks=false closed']],
 ['history',['checks/phase-a-evidence.cjs','--history'],['PASS history TR/EN','PASS history tr locks=false','PASS history en locks=true']],
 ['both-full',['checks/phase-a-evidence.cjs','--both-full'],['PASS both-full TR/EN','PASS both-full tr locks=false','PASS both-full en locks=true']],
 ['staged',['checks/phase-a-evidence.cjs','--staged'],['PASS staged TR/EN','PASS staged tr locks=false first=local','PASS staged en locks=true first=idb']],
 ...reminders.groups,
 ['chain-restart',['checks/receipt-restart.cjs','chain'],['PASS chain tr','PASS chain en']],
 ['receipt-restart',['checks/receipt-restart.cjs'],['PASS repair tr local','PASS repair tr idb','PASS repair en local','PASS repair en idb']],
 ['local',['checks/phase-a-local.cjs'],['PASS W03 launcher','without recognition tr','without recognition en']],
 ['windows',['checks/run-windows-interruption.cjs'],['simulated verified restore PASS','PASS quota Beta=1 corrupt Gamma=1']],
 ['keyboard',['checks/phase-a-evidence.cjs','--keyboard'],['PASS offline keyboard TR/EN']],
 ['conversation',['checks/phase-a-evidence.cjs','--three-turn'],['PASS three-turn recovery TR/EN']],
 ['profiles',['checks/phase-a-evidence.cjs','--profile-voice'],['PASS double disconnect and profile isolation TR/EN']],
 ['recovery',['checks/accept-recovery.cjs'],['ACCEPTED 6/6 synthetic recovery scenarios']],
 ['controls',['checks/phase-a-controls.cjs'],['PASS controls total','W01 a retired','Permission refusal and silence','panel microphone stop status stop','Windows recovery /','Panel sound']]
];
const wanted=process.argv.slice(2).flatMap(id=>id==='reminders'?reminders.groups.map(g=>g[0]):[id]);
assert.ok(wanted.every(k=>checks.some(([id])=>id===k)),'Unknown group');
const failed=[];
console.log('LOCAL A',require('../package.json').version,process.version,process.platform);
for(const [id,args,markers] of checks){
 if(wanted.length&&!wanted.includes(id))continue;
 const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
 const out=result.stdout||'';
 process.stdout.write(out);
 if(result.status!==0||result.error||!(reminders.groups.some(g=>g[0]===id)?reminders.valid(id,out):markers.every(m=>out.includes(m)))){
   console.error('FAIL GROUP',id,result.signal||result.status,result.error||'',result.stderr||'');
   failed.push(id);
 }else console.log('PASS GROUP',id);
}
if(failed.length){console.error('RECHECK',failed.join(' '));process.exitCode=1}
else {
 const count=wanted.length?new Set(wanted).size:checks.length;
 console.log('PASS '+count+'/'+count+' offline groups. OPEN physical Windows W01-W08.');
}
