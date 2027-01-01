'use strict';
const groups=[
 ['creation-damage',['checks/receipt-restart.cjs','creation-damage'],['PASS damage tr','PASS damage en']],
 ['verify-result-crash',['checks/receipt-restart.cjs','verify-result-crash'],['tr','en'].map(l=>'PASS verify-result-crash '+l+' abort')],
 ['verify-close',['checks/receipt-restart.cjs','verify-close'],['localfull','abort'].flatMap(t=>['tr','en'].map(l=>'PASS verify-close '+l+' '+t))],
 ['verify-create',['checks/receipt-restart.cjs','verify-create'],['localfull','abort'].flatMap(t=>['tr','en'].map(l=>'PASS verify-create '+l+' '+t))],
 ['recreate-crash',['checks/receipt-restart.cjs','recreate-crash'],['localfull','abort','before','after','flush'].flatMap(t=>['tr','en'].map(l=>'PASS recreate '+l+' '+t))],
 ['recovery-replace',['checks/receipt-restart.cjs','recovery-replace'],['PASS replace tr dismiss','PASS replace tr postpone','PASS replace en dismiss','PASS replace en postpone']],
 ['recovery-edit',['checks/receipt-restart.cjs','recovery-edit'],['PASS edit tr dismiss','PASS edit tr postpone','PASS edit en dismiss','PASS edit en postpone']],
 ['recovery-close',['checks/receipt-restart.cjs','recovery-close'],['PASS handoff tr dismiss','PASS handoff tr postpone','PASS handoff en dismiss','PASS handoff en postpone']],
 ['pair-recovery',['checks/receipt-restart.cjs','pair-recovery'],['PASS pair tr dismiss','PASS pair tr postpone','PASS pair en dismiss','PASS pair en postpone']],
 ['double-crash',['checks/receipt-restart.cjs','double-crash'],['PASS double tr dismiss','PASS double tr postpone','PASS double en dismiss','PASS double en postpone']],
 ['decision-crash',['checks/receipt-restart.cjs','decision-crash'],['PASS decision tr dismiss','PASS decision tr postpone','PASS decision en dismiss','PASS decision en postpone']],
 ['race-close',['checks/receipt-restart.cjs','race-close'],['before','after'].flatMap(c=>['tr','en'].flatMap(l=>['dismiss','postpone'].map(t=>'PASS race '+l+' '+t+' '+c)))],
 ['race-idb',['checks/receipt-restart.cjs','race-idb'],['tr dismiss normal winner=dismiss locks=false','tr postpone normal winner=postpone locks=false','en dismiss normal winner=dismiss locks=false','en postpone normal winner=postpone locks=false']],
 ['race-restart',['checks/receipt-restart.cjs','race'],['PASS race tr dismiss','PASS race tr postpone','PASS race en dismiss','PASS race en postpone']],
];
function valid(id,output){
 const group=groups.find(g=>g[0]===id);
 if(!group)return false;
 const rows=output.split(/\r?\n/).filter(line=>line.startsWith('PASS '));
 if(rows.length!==group[2].length)return false;
 return group[2].every(marker=>{
   const prefix=id==='race-idb'?'PASS race '+marker:marker;
   const hits=rows.filter(row=>row.startsWith(prefix+' '));
   if(hits.length!==1)return false;
   const line=hits[0];
   if(id==='creation-damage')return line.endsWith(' invalid=3 valid=1 unchanged=1');
   const [,kind,lang,target,phase]=line.split(' ');
   if(kind==='race'){
     const winner=phase==='before'?(target==='dismiss'?'postpone':'dismiss'):target;
     if(!line.includes(' winner='+winner+' locks='+(id==='race-restart')+' writes=1 stale=0 '))return false;
     if(id!=='race-close'&&phase!=='normal')return false;
     return line.endsWith(' old=0 new='+Number(winner==='postpone')+' replay=0');
   }
   if(id==='verify-close'&&!output.includes('HANDOFF '+lang+' '+target+' held=1 queued=1 closed=1 acquired=1'))return false;
   if(id==='verify-result-crash'&&!output.includes('CUT '+lang+' verified=1 visible=pending writes=0 receipt=1'))return false;
   const single=['pair','handoff','double','decision'].includes(kind)?target==='postpone':true;
   return line.endsWith(' old=0 new='+Number(single)+' replay=0');
 });
}
module.exports={groups,valid};
