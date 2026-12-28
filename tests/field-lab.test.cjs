'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createField,createWatch,createPocket}=require('../web/pocket-lab.js');
const jobs={
  home:{tripod:'08.15 · Sehpayı kontrol et',battery:'08.30 · Yedek pili kontrol et'},
  work:{mark:'10.00 · P-07 işaretini incele',sheet:'11.15 · Ölçü formunu denetle'}
};
function pair(f){
  const code=f.begin();
  assert.match(code,/^5\d{5}$/);
  const key=f.pair(code,true);
  assert.ok(key);
  assert.equal(f.state().code,null);
  assert.equal(f.pair(code,true),null);
  return key;
}
for(const reason of ['wrong','denied','timeout','disconnect','profile','replaced']){
  test('Field rejects invalid pairing after '+reason,()=>{
    const f=createField(),code=f.begin();
    if(reason==='timeout')f.advance(30000);
    if(reason==='disconnect'){f.link(false);f.link(true);}
    if(reason==='profile')f.change('work');
    if(reason==='replaced')assert.notEqual(f.begin(),code);
    assert.equal(f.pair(reason==='wrong'?'000000':code,reason!=='denied'),null);
    assert.equal(f.pair(code,true),null);
    assert.equal(f.state().paired,false);
    assert.deepEqual(f.list(null),[]);
    assert.equal(f.choose(null,'tripod'),null);
    assert.equal(f.screen.summary,null);
  });
}
for(const make of [createWatch,createPocket,createField]){
  test('Field refuses foreign sessions and grants from '+make.name,()=>{
    const f=createField(),other=make(),k=pair(f),j=other.pair(other.begin(),true);
    const foreign=other.choose(j,other.list(j)[0].id),local=f.choose(k,'tripod');
    assert.ok(local&&foreign);
    assert.equal(f.show(j,local,true),false);
    assert.equal(f.show(k,foreign,true),false);
    assert.equal(other.show(j,local,true),false);
    assert.equal(f.screen.summary,null);
    assert.ok(f.show(k,local,true));
    assert.equal(other.screen.summary,null);
  });
}
for(const profile of Object.keys(jobs))for(const [id,expected] of Object.entries(jobs[profile])){
  const opposite=profile==='home'?'work':'home';
  test('Field only selected task for five seconds '+id,()=>{
    const f=createField();f.change(profile);
    const k=pair(f);
    assert.deepEqual(f.list(k).map(x=>x.id),Object.keys(jobs[profile]));
    for(const other of Object.keys(jobs[opposite]))assert.equal(f.choose(k,other),null);
    const refused=f.choose(k,id);
    assert.equal(f.show(k,refused,1),false);
    assert.equal(f.show(k,refused,true),false);
    const expired=f.choose(k,id);
    f.advance(15000);
    assert.equal(f.show(k,expired,true),false);
    const replaced=f.choose(k,Object.keys(jobs[profile]).find(x=>x!==id));
    const fresh=f.choose(k,id);
    assert.equal(f.show(k,replaced,true),false);
    f.advance(14999);assert.equal(f.screen.summary,null);
    assert.ok(f.show(k,fresh,true));
    f.advance(4999);assert.equal(f.show(k,fresh,true),false);
    assert.equal(f.screen.summary,expected);
    f.advance(1);assert.equal(f.screen.summary,null);
    assert.equal(f.show(k,fresh,true),false);
  });
  for(const visible of [false,true])for(const event of ['lock','disconnect','profile','revoke']){
    test(`Field ${id} ${event} visible=${visible}`,()=>{
      const f=createField();f.change(profile);
      const k=pair(f),old=f.choose(k,id);
      assert.ok(old);
      if(visible)assert.ok(f.show(k,old,true));
      assert.equal(f.screen.summary,visible?expected:null);
      if(event==='lock')assert.ok(f.lock(k));
      if(event==='disconnect')assert.ok(f.link(false));
      if(event==='profile')assert.ok(f.change(opposite));
      if(event==='revoke')f.revoke();
      assert.equal(f.screen.summary,null);
      assert.equal(f.state().pending,false);
      assert.deepEqual(f.list(k),[]);
      assert.equal(f.show(k,old,true),false);
      let now=k;
      if(event==='lock')assert.ok(f.unlock(k,f.beginUnlock(k),true));
      else{
        if(event==='disconnect')assert.ok(f.link(true));
        if(event==='profile'){
          const second=pair(f);
          assert.equal(f.choose(second,id),null);
          assert.ok(f.change(profile));
        }
        now=pair(f);
        assert.equal(f.choose(k,id),null);
      }
      assert.equal(f.screen.summary,null);
      const next=f.choose(now,id);
      assert.equal(f.show(now,old,true),false);
      assert.equal(f.screen.summary,null);
      assert.ok(f.show(now,next,true));
      assert.equal(f.screen.summary,expected);
    });
  }
}

for(const profile of Object.keys(jobs))for(const [id,original] of Object.entries(jobs[profile])){
  for(const mode of ['edit','replace','both'])for(const visible of [false,true]){
    test(`Field offline ${mode} for ${id}, visible=${visible}`,()=>{
      const f=createField();
      f.change(profile);
      const code=f.begin(),key=f.pair(code,true),before=f.list(key);
      const index=before.findIndex(r=>r.id===id),grant=f.choose(key,id);
      assert.ok(grant);
      if(visible)assert.ok(f.show(key,grant,true));
      assert.equal(f.screen.summary,visible?original:null);
      assert.deepEqual(f.source(),[]);
      assert.ok(f.link(false));
      assert.equal(f.screen.summary,null);
      assert.equal(f.state().pending,false);
      assert.deepEqual(f.list(key),[]);
      assert.equal(f.begin(),null);
      const old=f.source()[index];
      assert.equal(old.id,id);
      assert.equal(f.update({...old},'edit'),false);
      if(mode!=='replace'){
        assert.ok(f.update(old,'edit'));
        assert.equal(f.source()[index].id,id);
        assert.equal(f.update(old,'replace'),false);
      }
      if(mode!=='edit')assert.ok(f.update(f.source()[index],'replace'));
      const last=f.source()[index];
      assert.equal(last.label,before[index].label);
      assert.equal(last.id===id,mode==='edit');
      assert.equal(f.show(key,grant,true),false);
      assert.equal(f.screen.summary,null);
      assert.ok(f.link(true));
      assert.equal(f.update(last,'replace'),false);
      assert.deepEqual(f.source(),[]);
      assert.equal(f.pair(code,true),null);
      assert.equal(f.choose(key,last.id),null);
      assert.equal(f.screen.summary,null);
      const fresh=pair(f);
      assert.equal(f.state().pending,false);
      assert.deepEqual(f.list(fresh)[1-index],before[1-index]);
      assert.deepEqual(f.list(fresh)[index],last);
      if(mode!=='edit')assert.equal(f.choose(fresh,id),null);
      assert.equal(f.show(fresh,grant,true),false);
      const current=f.choose(fresh,last.id);
      assert.ok(current);
      assert.equal(f.show(fresh,grant,true),false);
      assert.equal(f.show(key,current,true),false);
      assert.equal(f.screen.summary,null);
      assert.ok(f.show(fresh,current,true));
      const prefix=mode==='edit'?'Güncelleme 1':mode==='replace'?'Yeni görev 1':'Yeni görev 2';
      const variants={
        tripod:['Sehpa kilitlerini incele','Sehpa ayaklarını kontrol et'],
        battery:['Pil seviyesini kontrol et','Yedek pili çantaya koy'],
        mark:['P-08 işaretini incele','P-09 işaretini incele'],
        sheet:['Form tarihini kontrol et','Form numarasını kontrol et']
      };
      assert.equal(f.screen.summary,prefix+' · '+variants[id][mode==='edit'?0:1]);
      assert.notEqual(f.screen.summary,original);
      assert.equal(f.show(fresh,current,true),false);
      f.advance(5000);assert.equal(f.screen.summary,null);
    });
  }
}
test('Field rejects stale source edits across profile, offline cycles and revoke',()=>{
  const f=createField();
  f.link(false);
  const home=f.source()[0];
  f.change('work');
  assert.equal(f.update(home,'replace'),false);
  const work=f.source()[0];
  f.change('home');
  assert.equal(f.update(home,'edit'),false);
  assert.equal(f.update(work,'edit'),false);
  const row=f.source()[0];
  f.link(true);f.link(false);
  assert.equal(f.update(row,'replace'),false);
  const final=f.source()[0];
  f.revoke();
  assert.equal(f.update(final,'replace'),false);
  assert.deepEqual(f.source(),[]);
});
