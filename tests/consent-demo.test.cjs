'use strict';
const test=require('node:test');
const a=require('node:assert/strict');
const vm=require('node:vm');
const {createHash}=require('node:crypto');

async function demo({adjust,observe}={}){
  const {buildConsent}=await import('../checks/build-pilot.mjs');
  const html=await buildConsent();
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/<script[^>]*src=|<link |getUserMedia|localStorage|fetch\(/);
  const nodes={},handlers={};
  for(const [,id] of html.matchAll(/id="(\w+)"/g))nodes[id]={};
  nodes.choice.value='Test';
  if(nodes.provider)nodes.provider.value='A';
  nodes.count.textContent='0';
  const timers=new Map();
  const document={getElementById:id=>nodes[id],addEventListener:(k,v)=>handlers[k]=v};
  const ctx=vm.createContext({document,window:document,AbortController,performance,
    setTimeout(fn,ms){a.ok(ms===30000||ms===3000);timers.set(ms,fn);return ms},clearTimeout(id){timers.delete(id)}});
  for(const [,,code] of html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)){
    a.ok(html.includes("'sha256-"+createHash('sha256').update(code).digest('base64')+"'"));
  }
  for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)){
    vm.runInContext(code,ctx);
    // Instrument only the in-memory rehearsal. Leave the shipped bundle unchanged.
    if(adjust&&ctx.JarvisChat&&!ctx.JarvisWakeRequest){
      const chat=ctx.JarvisChat;
      ctx.JarvisChat={...chat,create:(lang,send)=>chat.create(lang,(body,signal)=>{
        adjust(body);
        return send(body,signal);
      })};
    }
    if(observe&&ctx.JarvisWakeRequest&&!nodes.wake.onclick){
      const create=ctx.JarvisWakeRequest;
      let index=0;
      ctx.JarvisWakeRequest=options=>{
        const receiver=index++;
        return create({...options,respond(body,signal){
          const answer=options.respond(body,signal);
          return observe(receiver,body,answer);
        }});
      };
    }
  }
  return {nodes,document,handlers,timers,expire:()=>timers.get(30000)()};
}
test('Portable rehearsal uses its bundled logic and a single fake call',async()=>{
  const {nodes:n}=await demo();
  n.wake.onclick();n.review.onclick();
  a.equal(n.count.textContent,'0');
  a.equal(n.question.textContent,'Test');
  await Promise.all([n.approve.onclick(),n.approve.onclick()]);
  a.equal(n.count.textContent,'1');
  a.ok(n.card.hidden);
});
test('Portable rehearsal clears approval on hide, page exit, expiry, edit and cancel',async()=>{
  const {nodes:n,document,handlers,expire}=await demo();
  for(const action of [handlers.pagehide,expire,n.choice.onchange,n.cancel.onclick,()=>{
    document.hidden=true;handlers.visibilitychange();
  }]){
    n.wake.onclick();n.review.onclick();a.equal(n.card.hidden,false);
    action();a.ok(n.card.hidden);a.ok(n.approve.disabled);
    await n.approve.onclick();a.equal(n.count.textContent,'0');
  }
});

test('Silent demo switches timers at approval and recovers only after fresh approval',async()=>{
  const {nodes:n,timers}=await demo();
  n.mode.value='silent';n.wake.onclick();n.review.onclick();
  a.deepEqual([...timers.keys()],[30000]);
  const waiting=n.approve.onclick();
  a.deepEqual([...timers.keys()],[3000]);
  timers.get(3000)();await waiting;
  a.match(n.state.textContent,/Yanıt alınamadı/);a.equal(n.count.textContent,'1');
  a.equal(timers.size,0);a.ok(n.card.hidden);
  n.mode.value='fast';n.wake.onclick();n.review.onclick();await n.approve.onclick();
  a.equal(n.count.textContent,'2');a.match(n.state.textContent,/Bir çağrı/);
});
test('Page exit settles a silent request without replacing the suspension message',async()=>{
  const {nodes:n,handlers,timers}=await demo();
  n.mode.value='silent';n.wake.onclick();n.review.onclick();
  const waiting=n.approve.onclick();handlers.pagehide();await waiting;
  a.match(n.state.textContent,/Prova durdu/);a.equal(timers.size,0);
  a.equal(n.count.textContent,'1');
});

function select(n,id){
  n.provider.value=id;
  n.provider.onchange();
}
function review(n){n.wake.onclick();n.review.onclick()}
test('Preview and confirmation identify the same recipient',async()=>{
  const {nodes:n}=await demo();
  review(n);
  a.equal(n.recipient.textContent,'Sağlayıcı A');
  a.match(n.approve.textContent,/Sağlayıcı A/);
  select(n,'B');review(n);
  a.equal(n.recipient.textContent,'Sağlayıcı B');
  a.match(n.approve.textContent,/Sağlayıcı B/);
});
test('Changing recipient before approval invalidates even a return to A',async()=>{
  const {nodes:n,timers}=await demo();
  review(n);select(n,'B');select(n,'A');
  a.ok(n.card.hidden);a.ok(n.approve.disabled);a.equal(timers.size,0);
  await n.approve.onclick();a.equal(n.count.textContent,'0');
});
test('Recheck the recipient even if no change event fired',async()=>{
  const {nodes:n}=await demo();
  review(n);n.provider.value='B';await n.approve.onclick();
  a.equal(n.count.textContent,'0');a.ok(n.card.hidden);
});
test('Only the newly approved recipient is called once',async()=>{
  const {nodes:n}=await demo();
  review(n);select(n,'B');review(n);
  await Promise.all([n.approve.onclick(),n.approve.onclick()]);
  a.equal(n.countA.textContent,'0');a.equal(n.countB.textContent,'1');
  select(n,'A');review(n);await n.approve.onclick();
  a.equal(n.countA.textContent,'1');a.equal(n.countB.textContent,'1');
});
test('Switch while waiting ends old turn and preserves the new preview',async()=>{
  const {nodes:n,timers}=await demo();
  n.mode.value='silent';review(n);const wait=n.approve.onclick();
  const late=timers.get(3000);
  select(n,'B');n.mode.value='fast';review(n);late();await wait;
  a.equal(n.recipient.textContent,'Sağlayıcı B');a.equal(n.card.hidden,false);
  a.equal(n.countB.textContent,'0');
  await n.approve.onclick();a.equal(n.count.textContent,'2');
});
test('Timeout cannot send to another recipient',async()=>{
  const {nodes:n,timers}=await demo();
  select(n,'B');n.mode.value='silent';review(n);
  const wait=n.approve.onclick();timers.get(3000)();await wait;
  a.equal(n.countA.textContent,'0');a.equal(n.countB.textContent,'1');
  a.equal(n.provider.value,'B');a.equal(timers.size,0);
});
test('Unrecognized recipients never default to A or B',async()=>{
  const {nodes:n}=await demo();
  for(const id of ['','C','constructor','__proto__']){
    select(n,id);review(n);await n.approve.onclick();
    a.equal(n.count.textContent,'0');a.ok(n.card.hidden);
  }
});
test('A saved click handler for A cannot approve or discard the new B ticket',async()=>{
  const {nodes:n}=await demo();
  review(n);const old=n.approve.onclick;
  select(n,'B');review(n);await old();
  a.equal(n.count.textContent,'0');a.equal(n.card.hidden,false);
  await n.approve.onclick();a.equal(n.countB.textContent,'1');
});

test('After A answers, B receives exactly its approved question and language',async()=>{
  const calls=[];
  const marker=()=>require('node:crypto').randomUUID();
  const answerA=marker(),questionA=marker(),questionB=marker();
  const {nodes:n}=await demo({observe(id,body,answer){
    calls.push({id,keys:Reflect.ownKeys(body).sort(),correct:body.question===(id?questionB:questionA)&&body.language==='tr'});
    return id===0?answerA:answer;
  }});
  n.choice.value=questionA;review(n);await n.approve.onclick();
  select(n,'B');n.choice.value=questionB;review(n);await n.approve.onclick();
  a.deepEqual(calls,[0,1].map(id=>({id,keys:['language','question'],correct:true})));
  a.ok(!JSON.stringify(n).includes(answerA));
  a.ok(!JSON.stringify(n).includes(questionA));
});
for(const [name,adjust] of [
  ['history',b=>{b.history=[{question:'old',answer:'previous'}]}],
  ['profile',b=>{b.profile='other'}],
  ['non-enumerable key',b=>Object.defineProperty(b,'key',{value:require('node:crypto').randomUUID()})],
  ['changed question',b=>{b.question='different'}],
  ['changed language',b=>{b.language='en'}],
  ['extra symbol',b=>{b[Symbol()]=true}]
]){
  test('Reject '+name+' before the mock receiver is called',async()=>{
    const {nodes:n,timers}=await demo({adjust});
    select(n,'B');review(n);await n.approve.onclick();
    a.equal(n.count.textContent,'0');a.equal(timers.size,0);
    a.match(n.state.textContent,/gönderilmedi/);
  });
}
test('Receipt shows only field names and recipient, and clears on switching',async()=>{
  const {nodes:n}=await demo();
  review(n);await n.approve.onclick();
  a.equal(n.receipt.textContent,'Sağlayıcı A · question, language');
  select(n,'B');a.equal(n.receipt.textContent,'');
  n.choice.value='Next';review(n);await n.approve.onclick();
  a.equal(n.receipt.textContent,'Sağlayıcı B · question, language');
});
test('A failure after dispatch is distinguished from a rejected payload',async()=>{
  const {nodes:n}=await demo({observe(){throw Error('mock failure')}});
  review(n);await n.approve.onclick();
  a.equal(n.count.textContent,'1');
  a.doesNotMatch(n.state.textContent,/gönderilmedi/);
  a.match(n.state.textContent,/yanıt alınamadı/i);
  a.equal(n.receipt.textContent,'Sağlayıcı A · question, language');
});
