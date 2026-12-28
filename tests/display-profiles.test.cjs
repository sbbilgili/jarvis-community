'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDisplays}=require('../web/displays-lab.js');
const teams={home:['desk','watch'],work:['pocket','field']};
const jobs={home:['walk','read'],work:['team','plan']};
const summaries={walk:'08.00 · Parkta yürüyüş',read:'20.00 · Kitap oku',
  team:'09.30 · Toplantıya katıl',plan:'14.00 · Planı incele'};
function pair(h,id){
  assert.ok(h.begin(id));
  assert.ok(h.pair(id,h.state(id).code,true));
}
function empty(h){
  assert.deepEqual(h.status(),{target:null,task:null,pending:false,remaining:0});
  assert.equal(h.recovery(),null);
  for(const c of Object.values(h.clients)){
    assert.deepEqual(c.view(),{profile:h.profile(),target:null,task:null,pending:false,takeover:null});
  }
  for(const id of Object.values(teams).flat())assert.equal(h.summary(id),null);
}
for(const start of Object.keys(teams)){
  const other=start==='home'?'work':'home';
  for(const source of teams[start]){
    test('Reject interrupted pairing on '+source,()=>{
      const h=createDisplays(start);
      assert.ok(h.begin(source));
      const code=h.state(source).code;
      h.switchProfile(other);
      assert.equal(h.pair(source,code,true),false);
      h.switchProfile(start);
      assert.equal(h.state(source).code,null);
      assert.equal(h.pair(source,code,true),false);
      pair(h,source);empty(h);
    });
    for(const target of teams[other])for(const task of jobs[start])
    for(const phase of ['pending','visible','handoff'])for(const sender of ['mobile','desktop']){
      test(`Split ${source} via ${target}, ${task} ${phase} from ${sender}`,()=>{
        const h=createDisplays(start),old=h.clients;
        for(const id of teams[start])pair(h,id);
        const receiver=sender==='mobile'?'desktop':'mobile';
        const g=h.select(source,task),a=old[sender].prepare(source,g,true),b=old[receiver].prepare(source,g,true);
        assert.ok(a&&b);
        if(phase==='visible')assert.ok(old[sender].receive(a));
        if(phase==='handoff')old[sender].loseReply(a);
        assert.equal(h.summary(source),phase==='pending'?null:summaries[task]);
        const loss=h.recovery();
        assert.equal(!!loss,phase==='handoff');
        assert.ok(h.switchProfile(other));empty(h);
        for(const id of teams[start]){
          assert.equal(h.state(id),null);
          assert.equal(h.begin(id),false);
          assert.equal(h.select(id,task),null);
        }
        for(const id of teams[other])pair(h,id);
        const interim=h.clients;
        assert.equal(h.select(target,task),null);
        const job=jobs[other][0],second=h.select(target,job);
        assert.ok(second);
        const queued=interim.mobile.prepare(target,second,true);
        assert.ok(queued);
        for(const c of [old,interim]){
          assert.equal(c[sender].receive(a),false);
          assert.equal(c[receiver].receive(b),false);
          assert.equal(c[receiver].takeOver(loss,true),false);
        }
        assert.equal(h.approve(target,g,true),false);
        assert.equal(h.summary(target),null);
        assert.ok(h.approve(target,second,true));
        assert.equal(h.summary(target),summaries[job]);
        assert.ok(h.switchProfile(start));empty(h);
        for(const id of teams[start])assert.ok(h.active(id));
        assert.equal(h.approve(source,g,true),false);
        assert.equal(h.select('',task),null);
        assert.equal(h.select(source,''),null);
        assert.equal(h.select(source,job),null);
        empty(h);
        const fresh=h.select(source,task);
        assert.ok(fresh&&fresh!==g);
        for(const c of [old,interim,h.clients]){
          assert.equal(c[sender].receive(a),false);
          assert.equal(c[receiver].receive(b),false);
          assert.equal(c.mobile.receive(queued),false);
          assert.equal(c[receiver].takeOver(loss,true),false);
        }
        assert.equal(h.select(source,task,old.mobile),null);
        assert.equal(old[sender].prepare(source,fresh,true),null);
        assert.equal(h.clients[sender].prepare(source,fresh,false),null);
        assert.equal(h.summary(source),null);
        assert.equal(h.displayCount(),0);
        assert.ok(h.approve(source,fresh,true));
        assert.equal(h.approve(source,fresh,true),false);
        for(const id of Object.values(teams).flat())
          assert.equal(h.summary(id),id===source?summaries[task]:null);
        h.advance(5000);empty(h);
      });
    }
  }
}

for(const start of Object.keys(teams)){
  const other=start==='home'?'work':'home';
  for(const source of teams[start])for(const target of teams[other])
  for(const phase of ['pending','visible','handoff'])for(const sender of ['desktop','mobile'])
  for(const roundTrip of [false,true]){
    test(`Offline ${source} via ${target} ${phase} from ${sender} return=${roundTrip}`,()=>{
      const h=createDisplays(other);
      for(const id of teams[other])pair(h,id);
      h.switchProfile(start);
      for(const id of teams[start])pair(h,id);
      const old=h.clients,receiver=sender==='desktop'?'mobile':'desktop';
      const g=h.select(source,jobs[start][0]);
      const a=old[sender].prepare(source,g,true),b=old[receiver].prepare(source,g,true);
      assert.ok(a&&b);
      if(phase==='visible')assert.ok(old[sender].receive(a));
      if(phase==='handoff')old[sender].loseReply(a);
      const handle=h.recovery();
      assert.equal(!!handle,phase==='handoff');
      assert.equal(h.summary(source),phase==='pending'?null:summaries[jobs[start][0]]);
      assert.ok(h.mobileLink(false));
      const link=h.notice('link'),profile=h.notice('profile');
      assert.equal(link.value,false);assert.equal(profile.value,start);
      assert.ok(h.switchProfile(other));
      assert.equal(h.clients.mobile.view(),null);
      assert.equal(h.summary(source),null);
      const intermediate=h.clients;
      const pending=h.select(target,jobs[other][1],intermediate.desktop);
      const delayed=intermediate.desktop.prepare(target,pending,true);
      assert.ok(delayed);
      if(roundTrip)assert.ok(h.switchProfile(start));
      const disconnected=h.clients.mobile,last=h.notice('profile');
      assert.ok(h.mobileLink(true));
      const cur=h.clients,now=h.profile(),id=roundTrip?source:target,job=jobs[now][0];
      function reverse(){
        const state=h.status(),view=cur.mobile.view(),count=h.displayCount();
        for(const n of [profile,link,profile,link,last]){
          assert.equal(h.deliverNotice(n),false);
          assert.deepEqual(cur.mobile.view(),view);
          assert.deepEqual(h.status(),state);
          assert.equal(h.displayCount(),count);
        }
      }
      reverse();
      assert.deepEqual(cur.mobile.view(),{profile:now,target:null,task:null,pending:false,takeover:null});
      for(const device of Object.values(teams).flat())assert.equal(h.summary(device),null);
      const fresh=h.select(id,job);
      assert.ok(fresh);
      const packet=cur.mobile.prepare(id,fresh,true);
      assert.ok(packet);
      reverse();
      assert.equal(h.select(id,jobs[now][1],disconnected),null);
      assert.equal(h.select(id,jobs[now][1],old.mobile),null);
      assert.equal(cur.desktop.receive(delayed),false);
      for(const c of [old,cur]){
        assert.equal(c[sender].receive(a),false);
        assert.equal(c[receiver].receive(b),false);
        assert.equal(c[receiver].takeOver(handle,true),false);
      }
      assert.equal(h.approve(source,g,true),false);
      assert.equal(h.recovery(),null);
      assert.equal(h.displayCount(),0);
      assert.ok(cur.mobile.receive(packet));
      h.advance(4999);reverse();
      assert.equal(cur.mobile.receive(packet),false);
      assert.equal(h.displayCount(),1);
      for(const device of Object.values(teams).flat())
        assert.equal(h.summary(device),device===id?summaries[job]:null);
      h.advance(1);empty(h);
    });
  }
}

for(const start of Object.keys(teams)){
  const other=start==='home'?'work':'home';
  for(const source of teams[start])for(const target of teams[other])
  for(const sender of ['desktop','mobile'])for(const elapsed of [0,4999,5000])
  for(const reconnectFirst of [true,false]){
    test(`Offline restart ${source} to ${target}, ${sender}, ${elapsed}ms, reconnect first=${reconnectFirst}`,()=>{
      const h=createDisplays(other),codes={};
      function initialPair(id){
        assert.ok(h.begin(id));
        codes[id]=h.state(id).code;
        assert.ok(h.pair(id,codes[id],true));
      }
      teams[other].forEach(initialPair);
      h.switchProfile(start);teams[start].forEach(initialPair);
      const old=h.clients,peer=sender==='mobile'?'desktop':'mobile';
      const grant=h.select(source,jobs[start][0]);
      const sent=old[sender].prepare(source,grant,true),late=old[peer].prepare(source,grant,true);
      assert.ok(sent&&late);
      old[sender].loseReply(sent);
      const recovery=h.recovery();
      assert.equal(recovery.next,peer);
      assert.equal(h.summary(source),summaries[jobs[start][0]]);
      assert.equal(h.displayCount(),1);
      h.advance(elapsed);
      assert.equal(!!h.summary(source),elapsed<5000);
      assert.ok(h.mobileLink(false));
      const link=h.notice('link'),profile=h.notice('profile');
      assert.ok(h.switchProfile(other));
      const offline=h.clients,job=jobs[other][1],local=h.select(target,job,offline.desktop);
      const queued=offline.desktop.prepare(target,local,true);
      const last=h.notice('profile');
      assert.ok(queued);
      assert.equal(h.restartCenter(),2);
      assert.equal(h.mobileOnline(),false);
      assert.equal(h.clients.mobile.view(),null);
      assert.equal(h.recovery(),null);
      for(const c of [old,offline])for(const endpoint of Object.values(c))assert.equal(endpoint.view(),null);
      function replay(){
        const state=h.status(),view=h.clients.mobile.view(),count=h.displayCount();
        const values=Object.values(teams).flat().map(id=>h.summary(id));
        for(const n of [last,profile,link,profile,link]){
          assert.equal(h.deliverNotice(n),false);
          assert.deepEqual(h.clients.mobile.view(),view);
        }
        assert.equal(h.clients.desktop.receive(queued),false);
        assert.equal(h.clients[sender].receive(sent),false);
        assert.equal(h.clients[peer].receive(late),false);
        assert.equal(h.clients[peer].takeOver(recovery,true),false);
        assert.equal(h.approve(source,grant,true),false);
        assert.equal(h.approve(target,local,true),false);
        assert.deepEqual(h.status(),state);
        assert.deepEqual(Object.values(teams).flat().map(id=>h.summary(id)),values);
        assert.equal(h.displayCount(),count);
      }
      replay();
      if(reconnectFirst)assert.ok(h.mobileLink(true));
      for(const group of [other,start]){
        if(group===start)assert.ok(h.switchProfile(start));
        for(const id of teams[group]){
          assert.equal(h.state(id).paired,false);
          assert.equal(h.select(id,jobs[group][0]),null);
          assert.ok(h.begin(id));
          assert.notEqual(h.state(id).code,codes[id]);
          assert.equal(h.pair(id,codes[id],true),false);
          assert.equal(h.state(id).paired,false);
        }
      }
      assert.ok(h.switchProfile(other));pair(h,target);replay();
      if(!reconnectFirst)assert.ok(h.mobileLink(true));
      empty(h);replay();
      assert.equal(h.select('',job),null);
      assert.equal(h.select(target,''),null);
      assert.equal(h.displayCount(),0);
      const current=h.select(target,job);
      assert.ok(current);
      assert.equal(h.clients.mobile.prepare(target,current,false),null);
      replay();
      assert.equal(h.summary(target),null);
      const fresh=h.clients.mobile.prepare(target,current,true);
      assert.ok(h.clients.mobile.receive(fresh));
      h.advance(4999);replay();
      assert.equal(h.summary(target),summaries[job]);
      assert.equal(h.clients.mobile.receive(fresh),false);
      assert.equal(h.displayCount(),1);
      h.advance(1);empty(h);replay();
    });
  }
}
