const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {spawnSync} = require('node:child_process');
const tool = path.join(__dirname,'../checks/vosk-preflight.cjs');
const tr = 'vosk-model-small-tr-0.3', en = 'vosk-model-small-en-us-0.15';

function fixture(t, name=tr) {
  const root = fs.mkdtempSync(path.join(tmpdir(),'private-ön kontrol-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const model = path.join(root,name), env = path.join(root,'venv');
  const put = (dir,files) => {
    for (const file of files) {
      const dest = path.join(dir,file);
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      fs.writeFileSync(dest,'synthetic fixture only');
    }
  };
  put(env,['pyvenv.cfg','Scripts/python.exe','Lib/site-packages/vosk/__init__.py','Lib/site-packages/vosk/libvosk.dll']);
  put(model,name===tr ? ['final.mdl','mfcc.conf','HCLG.fst'] :
    ['am/final.mdl','conf/model.conf','conf/mfcc.conf','graph/HCLr.fst','graph/Gr.fst']);
  return {root,model,env};
}

test('Vosk preflight: both layouts pass only a structural check', t=>{
  const check = require(tool);
  for (const [lang,name,layout] of [['tr',tr,'legacy'],['en',en,'modern']]) {
    const {model,env} = fixture(t,name);
    assert.deepEqual(check(lang,model,env),{language:lang,layout,issues:[],status:'structure-only'});
  }
});
test('Vosk preflight: wrong language and unsupported codes fail before probing',t=>{
  const {model,env} = fixture(t);
  const check = require(tool);
  for (const code of ['en','fr','__proto__']) assert.equal(check(code,model,env).status,'blocked');
});
test('Vosk preflight: partial graphs and empty runtime binaries are reported separately',t=>{
  const {model,env} = fixture(t,en);
  fs.rmSync(path.join(model,'graph/Gr.fst'));
  fs.truncateSync(path.join(env,'Lib/site-packages/vosk/libvosk.dll'));
  assert.deepEqual(require(tool)('en',model,env).issues,['model-graph','vosk-library']);
});
test('Vosk preflight: directories cannot substitute for files, incomplete modern layout cannot fall back',t=>{
  const {model,env} = fixture(t);
  fs.mkdirSync(path.join(model,'am'));
  fs.rmSync(path.join(env,'Scripts/python.exe'));
  fs.mkdirSync(path.join(env,'Scripts/python.exe'));
  const {issues} = require(tool)('tr',model,env);
  assert.ok(issues.includes('model-acoustic'));
  assert.ok(issues.includes('python'));
});
test('Vosk preflight: never follow a linked ancestor, model subfolder or environment',t=>{
  const {model,env,root} = fixture(t,en);
  const check = require(tool);
  const link = (from,to)=>fs.symlinkSync(from,to,process.platform==='win32'?'junction':'dir');
  link(root,path.join(root,'alias'));
  assert.equal(check('en',path.join(root,'alias',en),env).status,'blocked');
  link(env,path.join(root,'alias-env'));
  assert.equal(check('en',model,path.join(root,'alias-env')).status,'blocked');
  fs.renameSync(path.join(model,'graph'),path.join(root,'outside'));
  link(path.join(root,'outside'),path.join(model,'graph'));
  assert.equal(check('en',model,env).status,'blocked');
});
test('Vosk preflight: reject missing, relative, traversal and network paths',t=>{
  const {model,env} = fixture(t);
  const check = require(tool);
  for (const location of [undefined,'','.',env+path.sep+'..'+path.sep+'venv','//server/share','\\\\server\\share',env+'-absent']) {
    assert.equal(check('tr',model,location).status,'blocked');
  }
});
test('Vosk preflight: fixed metadata probes only, no reads, execution or directory enumeration',t=>{
  const {model,env} = fixture(t);
  const check = require(tool);
  const calls = [];
  const stat = fs.lstatSync;
  t.mock.method(fs,'lstatSync',p=>{calls.push(p);return stat(p);});
  for (const name of ['readFileSync','readdirSync','writeFileSync']) t.mock.method(fs,name,()=>assert.fail(name));
  const result = check('tr',model,env);
  assert.equal(result.status,'structure-only');
  assert.ok(calls.length>0);
  for (const p of calls) assert.ok([model,env].some(dir=>p===dir || dir.startsWith(p+path.sep) || p.startsWith(dir+path.sep)));
});
test('Vosk preflight: CLI output protects local paths, and returns nonzero for missing inputs',t=>{
  const {model,env} = fixture(t);
  for (const args of [['tr',model,env],['tr',model,env+'-absent'],[],['tr',model,env,'extra']]) {
    const r=spawnSync(process.execPath,[tool,...args],{encoding:'utf8'});
    assert.equal(r.stderr,'');
    assert.ok(!r.stdout.includes('private'));
    const valid=args.length===3 && args[2]===env;
    assert.equal(r.status,valid?0:1);
    assert.equal(JSON.parse(r.stdout).status,valid?'structure-only':'blocked');
  }
});
