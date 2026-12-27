const test=require('node:test'),a=require('node:assert/strict');
const keys=require('../web/keymap.js'),{create}=require('../web/input-lab.js');
const mode='keyboard',layouts=['tr-Q','tr-F','en-US'];
const tr='çÇ ğĞ ıI iİ öÖ şŞ üÜ',symbols=' !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
function begin(g,op='apply'){
  const p=g.preview(g.grant(mode,'A',op),mode);
  return g.confirm(p,mode,true);
}
function commit(g,t){
  for(let j=0;j<161;j++){
    const step=g.step(t);
    if(step==='ready')return g.finish(t,mode);
    if(step!=='pending')return step;
  }
  throw Error('unterminated');
}
function empty(g){
  const v=g.view();a.deepEqual(v.panels.map(p=>p.keyboard),['','']);a.equal(v.effects,0);a.deepEqual(v.held,[]);
}
test('same physical positions yield different letters',()=>{
  for(const [key,expected] of Object.entries({KeyQ:'qfq',KeyW:'wgw',KeyE:'eğe',KeyI:'ıni',KeyS:'sis',KeyR:'rır',KeyA:'aua',KeyC:'cvc',KeyV:'vcv',Semicolon:'şy;'})){
    a.equal(layouts.map(l=>keys.decode(l,key)).join(''),expected);
  }
  a.equal(keys.decode('tr-Q','Quote','Shift'),'İ');a.equal(keys.decode('tr-F','KeyS','Shift'),'İ');
  a.equal(keys.decode('tr-Q','KeyI','Shift'),'I');a.equal(keys.decode('tr-F','KeyR','Shift'),'I');
  a.equal(keys.decode('en-US','KeyI','Shift'),'I');
  a.equal(keys.decode('en-US','Digit2','Shift'),'@');
  a.equal(keys.decode('tr-Q','KeyQ','AltGr'),'@');a.equal(keys.decode('tr-F','KeyQ','AltGr'),'@');
  a.equal(keys.decode('tr-F','KeyH','AltGr'),'₺');a.equal(keys.decode('tr-Q','KeyT','AltGr'),'₺');
});
for(const layout of layouts){
  test(layout+' exact punctuation, LF, CR, CRLF and separate undo',()=>{
    const raw='abcIZ 123\r\n'+symbols+'\rDEF\n',g=create();
    a.ok(g.configure(layout,'draft',raw));
    const k=keys.compile(layout,raw);
    a.equal(k.strokes.filter(x=>x.code==='LineBreak').length,3);
    a.ok(k.strokes.every(x=>!x.code.includes('Enter')));
    a.equal(commit(g,begin(g)),'verified');
    a.deepEqual(g.view().panels.map(p=>p.keyboard),['abcIZ 123\n'+symbols+'\nDEF\n','']);
    const t=begin(g,'undo');a.equal(g.finish(t,mode),'undone');a.equal(g.finish(t,mode),'blocked');
    a.equal(g.view().panels[0].keyboard,'');
  });
  test(layout+' Enter, NumpadEnter, hotkeys and invisible control codes fail',()=>{
    for(const code of ['Enter','NumpadEnter','Tab','Escape','ControlLeft'])a.equal(keys.decode(layout,code),null);
    for(const mod of ['Ctrl','Meta','Ctrl+Alt','Shift+Enter'])a.equal(keys.decode(layout,'KeyA',mod),null);
    for(const text of ['abc\0d','a\tb','a\u2028b','a\u2029b','a\u202Eb','a\u200bb','x'.repeat(161),'x\n'.repeat(6),'  ','a😀']){
      const g=create();a.equal(g.configure(layout,'draft',text),false);a.equal(begin(g),null);empty(g);
    }
    a.ok(keys.compile(layout,'a'.repeat(160)));
  });
  for(const field of ['other','message','secret','draft2']){
    test(layout+' blocks '+field+' before and during typing',()=>{
      const g=create();a.equal(g.configure(layout,field,'A\nB'),false);a.equal(begin(g),null);
      g.configure(layout,'draft','A\nB');const t=begin(g);a.equal(g.step(t),'pending');
      g.configure(layout,field,'A\nB');a.equal(g.finish(t,mode),'blocked');empty(g);
    });
  }
  test(layout+' no partial write on Enter, no replay',()=>{
    const g=create();g.configure(layout,'draft','@X\nY');
    const t=begin(g);a.equal(g.step(t),'pending');
    a.equal(g.rejectEnter(),'blocked');a.equal(g.step(t),'blocked');a.equal(g.finish(t,mode),'blocked');empty(g);
    const t2=begin(g);a.equal(commit(g,t2),'verified');a.equal(g.finish(t2,mode),'blocked');a.equal(g.view().effects,1);
  });
}
for(const layout of ['tr-Q','tr-F']){
  test(layout+' preserves Turkish case and canonical combinations',()=>{
    const g=create();g.configure(layout,'draft',tr.normalize('NFD')+' ₺ €');
    a.equal(commit(g,begin(g)),'verified');a.equal(g.view().panels[0].keyboard,tr+' ₺ €');
  });
}
test('unsupported US input is refused as a whole',()=>{
  for(const c of 'çÇğĞıİöÖşŞüÜ₺€'){
    const g=create();a.equal(g.configure('en-US','draft','Start '+c+' end'),false);a.equal(begin(g),null);empty(g);
  }
});
for(const event of ['takeover','blur','profile','actor','move','role','reopen','switch','modal','sensitive','submit','external-edit','revoked','emergency']){
  test('mid-buffer '+event+' discards all characters and releases modifiers',()=>{
    const g=create();g.configure('tr-F','draft','a@X');const t=begin(g);a.equal(g.step(t),'pending');
    a.deepEqual(g.view().held,['AltGr','KeyQ']);g.simulate(event,mode);
    a.deepEqual(g.view().released.slice(-2),['KeyQ','AltGr']);
    a.equal(g.finish(t,mode),'blocked');empty(g);
  });
}
test('changed layout, changed text and premature publication invalidate grant',()=>{
  for(const args of [['tr-F','draft','ABC'],['tr-Q','draft','AaB'],null]){
    const g=create();g.configure('tr-Q','draft','ABC');const t=begin(g);
    g.step(t);if(args)g.configure(...args);
    a.equal(g.finish(t,mode),'blocked');empty(g);
  }
});
test('approval does not cross modes or survive expiry',()=>{
  let n=0;const g=create(()=>n);g.configure('tr-Q','draft','AA');
  const k=g.grant(mode,'A','apply');a.equal(g.preview(k,'mouse'),null);a.equal(g.preview(k,mode),null);
  const t=begin(g);g.step(t);n=30000;a.equal(g.step(t),'blocked');empty(g);
});
test('offline bundle excludes host input, submit and capture bridges',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildKeyboard();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/getDisplayMedia|getUserMedia|clipboard|localStorage|sessionStorage|\.click\(|fetch\(|WebSocket|<form|<iframe|eval\(|dispatchEvent|sendInput|requestSubmit|\.submit\(/i);
});
