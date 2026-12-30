'use strict';
// Offline acceptance runner. Uses only the installed browser and test dependencies.
const {spawnSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const {chromium}=require('playwright-core');
const executable=process.env.CHROME_PATH||chromium.executablePath();
assert.ok(fs.existsSync(executable),'Set CHROME_PATH to an installed Chromium executable');
function run(...args){
  const r=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024,
    env:{...process.env,CHROME_PATH:executable}});
  if(r.error)throw r.error;
  if(r.status!==0){process.stderr.write(r.stdout+r.stderr);throw Error('Failed '+args.join(' '))}
  return r.stdout;
}
console.log('Jarvis Community',require('../package.json').version,'recovery acceptance',process.version);
run('checks/build-pilot.mjs');
const files=fs.readdirSync(path.join(root,'tests')).filter(x=>/^(backup|dated-restore|field-merge|identity-backup|main-recovery|merge-|merged-copy|paired-restore|portable-second|profile-recovery|profile-restore|receiver-|recovery|safe-restore|second-cycle|transfer-lab).*\.test\.cjs$/.test(x)).sort();
assert.ok(files.includes('portable-second.test.cjs')&&files.includes('transfer-lab.test.cjs'));
const unit=run('--test','--test-concurrency=2','--test-reporter=tap',...files.map(x=>'tests/'+x));
const total=Number(unit.match(/^# tests (\d+)/m)?.[1]);
assert.ok(total>0&&unit.includes('# pass '+total+'\n')&&/^# skipped 0$/m.test(unit));
console.log('PASS',total,'recovery checks in',files.length,'files');
let output='';
for(const flag of ['--only-a','--only-b']){
  const log=run('checks/run-receiver-mixed.cjs',flag);
  assert.match(log,/offline launches 360\/1280/);
  process.stdout.write(log);
  output+=log;
}
const cases={
  'profile-loss':'synthetic source profile removed',
  interruption:'second backup quota, mid-write rollback',
  conflict:'split note/reminder one commit',
  'stale-approval':'stale approval blocked after edit',
  corruption:'corrupt and truncated backups rejected',
  replay:'approval reset; one restore and no replay'
};
for(const [id,marker] of Object.entries(cases)){
  for(const k of ['A','B'])assert.ok(output.split(/\r?\n/).some(line=>line.startsWith('PASS '+k+' ')&&line.includes(marker)),id+' '+k);
  console.log('ACCEPTED',id,'A+B');
}
assert.match(output,/offline launches 360\/1280/);
console.log('ACCEPTED 6/6 synthetic recovery scenarios');
