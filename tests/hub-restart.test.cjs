const test=require('node:test'),a=require('node:assert/strict');
const {create}=require('../web/scene-hub.js');
const tick=(g,n=4)=>{for(let i=0;i<n;i++)g.tick()};
const row=(g,id)=>g.view().rows.find(b=>b.id===id);
const run=g=>{const p=g.preview();a.ok(p);a.ok(g.approve(p,true));return p};
const counts=g=>g.view().rows.map(b=>[b.sends,b.effects]);
function lose(g,id,action){
 const key=g.view().tasks.find(t=>t.id===id&&t.action===action).key;
 a.ok(g.loseNext(key));const p=run(g);tick(g);
 a.equal(row(g,id).status,'uncertain');return p;
}
for(const scene of ['reading','cinema']){
 for(const [id,action] of [['A','color'],['B','brightness'],['A','transition']]){
  const other=id==='A'?'B':'A';
  test(scene+' '+action+' five restarts and no duplicate',()=>{
    let g=create(scene);g.online(other,false);
    const original=lose(g,id,action),before=counts(g);
    for(let i=0;i<5;i++){
      const old=g;g=old.restart();
      a.equal(old.approve(original,true),null);a.equal(old.tick(),null);
      a.equal(old.restart(),null);a.equal(old.takeover(id,90),null);
      a.equal(g.approve(original,true),false);tick(g,15);
      a.equal(g.preview(),null);a.deepEqual(counts(g),before);
    }
    a.equal(g.reconcile(other,true),false);a.equal(g.reconcile(id,1),false);
    g.online(id,false);a.equal(g.reconcile(id,true),false);
    g.online(id,true);a.equal(g.reconcile(id,true),true);
    a.equal(g.reconcile(id,true),false);a.deepEqual(counts(g),before);
    g.online(other,true);a.deepEqual(counts(g),before);
    const p=g.preview();a.ok(p.items.every(x=>x.action!==action));
    a.equal(g.approve(original,true),false);a.ok(g.approve(p,true));tick(g);
    a.equal(g.view().outcome,'complete');a.deepEqual(counts(g),[[2,2],[1,1]]);
  });
  for(const when of ['before','after','same-value'])test(scene+' '+action+' user '+when,()=>{
    let g=create(scene);const old=lose(g,id,action);
    const level=when==='same-value'?row(g,id).level:75;
    if(when!=='after')g.takeover(id,level);
    g=g.restart();if(when==='after')g.takeover(id,level);
    const n=counts(g);g=g.restart();g.online(id,false);g.online(id,true);
    a.equal(g.reconcile(id,true),false);a.equal(g.approve(old,true),false);
    a.equal(row(g,id).status,'manual');a.equal(row(g,id).level,level);
    a.equal(g.preview(),null);a.deepEqual(counts(g),n);
  });
  test(scene+' '+action+' revocation is final',()=>{
    let g=create(scene);lose(g,id,action);g.revoke(id);g=g.restart();
    a.equal(g.online(id,true),false);a.equal(g.reconcile(id,true),false);
    a.equal(row(g,id).status,'revoked');a.equal(g.preview(),null);
  });
 }
 for(const n of [0,1,2,3])test(scene+' interrupted transition at '+n,()=>{
    let g=create(scene);const old=run(g);tick(g,n);
    const before=counts(g),level=row(g,'A').level;
    g=g.restart();tick(g,6);
    a.equal(g.preview(),null);a.equal(g.approve(old,true),false);
    a.deepEqual(counts(g),before);a.equal(row(g,'A').level,level);
    a.ok(g.reconcile('A',true));a.deepEqual(counts(g),before);
    const p=g.preview();a.deepEqual(p.items.map(x=>x.action),['transition']);
    a.equal(p.items[0].from,level);a.ok(g.approve(p,true));tick(g);
    a.equal(g.view().complete,2);a.equal(row(g,'B').sends,1);
    a.equal(g.view().tasks.find(t=>t.action==='color').sends,1);
 });
 for(const id of ['A','B'])test(scene+' missing '+id+' requires fresh consent, preserve manual sibling',()=>{
   let g=create(scene);const other=id==='A'?'B':'A';
   g.online(id,false);const p=run(g);tick(g);g.takeover(other);
   g.online(id,true);const q=g.preview();g=g.restart();
   a.equal(g.approve(p,true),false);a.equal(g.approve(q,true),false);
   a.equal(row(g,id).sends,0);
   const fresh=run(g);a.ok(fresh.items.every(x=>x.id===id));tick(g);
   a.equal(row(g,other).level,75);a.equal(row(g,other).status,'manual');
   a.equal(row(g,id).status,'confirmed');a.equal(g.view().complete,1);
 });
}
test('receiver report cannot be treated as consent',()=>{
 let g=create();lose(g,'A','color');g=g.restart();
 const t=g.view().tasks[0];a.equal(g.approve(t,true),false);
 a.equal(g.reconcile('A',true),true);a.equal(g.approve(t,true),false);
 a.equal(g.view().outcome,'partial');
});
test('completed scene never reopens on restart',()=>{
 let g=create();run(g);tick(g);g=g.restart();
 a.equal(g.preview(),null);a.equal(g.view().outcome,'complete');
 a.equal(g.loseNext('reading/A/color'),false);
});
test('late old approval cannot displace a new plan',()=>{
 let g=create();const original=g.preview();g=g.restart();
 const p=g.preview();a.equal(g.approve(original,true),false);a.ok(g.approve(p,true));tick(g);
 a.equal(g.view().complete,2);
});
test('one applied and one interrupted action reconcile independently',()=>{
 let g=create();g.loseNext('reading/B/brightness');run(g);tick(g,2);g=g.restart();
 const before=counts(g);a.ok(g.reconcile('A',true));a.ok(g.reconcile('B',true));
 a.deepEqual(counts(g),before);const p=run(g);a.equal(p.items.length,1);tick(g);
 a.equal(g.view().complete,2);a.equal(row(g,'B').sends,1);
});
