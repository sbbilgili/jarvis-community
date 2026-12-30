'use strict';
// Bound memory use by loading the DOM fixture in short, separate processes.
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const groups=[
 ['ui','Opening backups|Files with unsupported formats|A later file selection|A closed dialog ignores a pending read|Concurrent tab changes reject pending imports|A quota error leaves the original|English restore keeps|Overdue imports appear|Workspace backup UI rejects|Conflicts disable normal import|An optional-only import'],
 ['ui','Permission refusal and silence|A voice draft survives permission refusal|panel microphone stop status|Microphone fallback|A stalled microphone'],
 ['ui','Windows recovery|Written add'],
 ['ui','Panel sound|Keyboard recovery'],
 ['ui','Reconnect approval|Retire pre-disconnect'],
 ['ui','Voice profile'],
 ['work-review','W01 ']
];
let count=0;
for(const [file,pattern] of groups){
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-name-pattern='+pattern,'tests/'+file+'.test.cjs'],{cwd:require('node:path').join(__dirname,'..'),encoding:'utf8'});
 const out=r.stdout||'';
 process.stdout.write(out);
 assert.equal(r.status,0,r.signal||r.stderr);
 assert.match(out,/^# skipped 0$/m);
 const names=[...out.matchAll(/^ok \d+ - (.+)$/gm)].map(x=>x[1]);
 for(const part of pattern.split('|'))assert.ok(names.some(s=>s.includes(part)),part);
 count+=names.length;
}
console.log('PASS controls total',count);
