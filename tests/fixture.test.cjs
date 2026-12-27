const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const {create}=require('../web/fixture-session.js');
function setup(){
  let time=0;
  const live={pid:42,started:99,window:20,generation:1,child:21,profile:1,visible:true,enabled:true,clear:true};
  const obs={source:{...live},id:101,role:'button',intent:'preview',sensitive:false};
  const g=create(()=>time),start=()=>g.begin(live,true,true),finish=t=>g.accept(t,obs,live,true,true);
  return {g,live,obs,start,finish,tick:n=>time=n};
}
for(const key of ['pid','started','window','generation','child','profile','visible','enabled','clear']){
  test('fixture revokes on '+key+' change in observation or live view',()=>{
    for(const state of ['obs','live','shown']){
      const {g,live,obs,start,finish}=setup(),ticket=start();
      if(state==='shown')a.equal(finish(ticket),true);
      const obj=state==='obs'?obs.source:live;
      obj[key]=obj[key]===true?false:obj[key]+1;
      a.equal(finish(ticket),false);a.equal(g.poll(live,true,true),'off');
    }
  });
}
test('fixture indicator and stop are mandatory throughout',()=>{
  for(const args of [[true,false],[false,true]]){
    const {g,live,obs,start,finish}=setup();
    a.equal(g.begin(live,...args),null);
    a.equal(g.accept(start(),obs,live,...args),false);
    a.equal(finish(start()),true);a.equal(g.poll(live,...args),'off');
  }
});
test('fixture rejects sensitive, wrong role, intent or ID',()=>{
  for(const change of [{sensitive:true},{id:102},{role:'edit'},{intent:'send'}]){
    const {obs,start,finish}=setup();Object.assign(obs,change);
    a.equal(finish(start()),false);
  }
});
test('fixture expiry and rollback',()=>{
  for(const n of [-1,1000,Infinity]){
    const {tick,start,finish}=setup(),t=start();tick(n);a.equal(finish(t),false);
  }
  const {tick,g,live,start,finish}=setup();a.equal(finish(start()),true);
  tick(12000);a.equal(g.poll(live,true,true),'off');
});
test('fixture replay, revoke, replacement',()=>{
  const {g,start,finish}=setup(),t=start();g.stop();a.equal(finish(t),false);
  const old=start(),current=start();a.equal(finish(old),false);a.equal(finish(current),true);a.equal(finish(current),false);
});
test('Windows simulation excludes reader, UIA draft has no desktop traversal or actions',()=>{
  const read=name=>fs.readFileSync(require.resolve('../windows/fixture/'+name),'utf8');
  a.doesNotMatch(read('build.cmd')+read('fixture.cpp'),/uia_readonly|IUIAutomation|CoCreateInstance|SendInput|EnumWindows|SetWindowsHookEx/i);
  const src=read('uia_readonly.cpp');
  a.match(src,/ElementFromHandle\(child/);a.match(src,/get_CurrentIsPassword/);
  a.doesNotMatch(src,/GetRootElement|InvokePattern|SetFocus|FindAll|SendInput|CurrentName|CurrentValue|CurrentHelpText/);
});
