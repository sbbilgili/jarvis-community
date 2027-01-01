// Run only with trusted extracted sources. Each language gets a disposable disk profile.
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright-core');

const key='jarvis.community.v1.tasks',work='jarvis.community.v1.work.tasks';
const source=async path=>{
  const dir=resolve(path),pkg=JSON.parse(await readFile(join(dir,'package.json'),'utf8'));
  assert.equal(pkg.name,'jarvis-community');
  const {makeServer}=await import(pathToFileURL(join(dir,'server.mjs')));
  return {version:pkg.version,makeServer};
};
assert.equal(process.argv.length,4,'Pass previous and candidate Jarvis-Community directories');
const [old,current]=await Promise.all(process.argv.slice(2).map(source));
assert.notEqual(old.version,current.version);
const serve=async(app,port)=>{
  const server=app.makeServer({key:'',request:()=>{throw Error('No provider allowed')}});
  server.listen(port,'127.0.0.1');await once(server,'listening');
  return server;
};
const close=server=>new Promise((ok,fail)=>{server.close(e=>e?fail(e):ok());server.closeAllConnections()});
const data=p=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,work]);
for(const lang of ['tr','en'].filter(x=>!process.env.JARVIS_CHECK_LANG||x===process.env.JARVIS_CHECK_LANG)){
  const profile=await mkdtemp(join(tmpdir(),'jarvis-pilot-'));
  const tr=lang==='tr',task=n=>'Çizim '+n,note=n=>'Ölçü '+n+'\nİkinci satır',rem=n=>'Kontrol '+n;
  let port=process.env.JARVIS_PILOT_FIXED==='1'?48321:0,expected=[null,null];
  try{
    for(const [stage,app] of [old,current,old].entries()){
      const server=await serve(app,port);
      port=server.address().port;
      const origin='http://127.0.0.1:'+port,errors=[],writes=[];
      let ctx;
      try{
        ctx=await chromium.launchPersistentContext(profile,{
          executablePath:process.env.CHROME_PATH||undefined,headless:true,serviceWorkers:'block',
          args:['--disable-gpu','--disable-background-networking','--no-zygote','--disable-dev-shm-usage','--js-flags=--jitless'],timezoneId:'Europe/Istanbul',reducedMotion:'reduce',
          viewport:{width:tr?360:1280,height:860}});
        ctx.setDefaultTimeout(90000);
        const allowed=new Set([origin]);
        await ctx.route('**/*',route=>{
          const req=route.request();
          if(allowed.has(new URL(req.url()).origin)&&req.method()==='GET')return route.continue();
          errors.push('unexpected request');return route.abort();
        });
        await ctx.exposeFunction('recordMutation',k=>writes.push(k));
        await ctx.addInitScript(keys=>{
          for(const name of ['setItem','removeItem','clear']){
            const original=Storage.prototype[name];
            Storage.prototype[name]=function(...args){
              if(this===localStorage&&(name==='clear'||keys.includes(args[0])))window.recordMutation(args[0]);
              return original.apply(this,args);
            };
          }
        },[key,work]);
        const p=await ctx.newPage();
        p.on('pageerror',e=>errors.push(e.message));
        const open=async()=>{
          await p.goto(origin+'/');
          assert.ok((await p.textContent('footer')).includes('v'+app.version));
          assert.ok(await p.isHidden('#draft'));
        };
        const command=async(text,yes=true)=>{
          await p.fill('#text',text);await p.click('#send');
          await p.click(yes?'#confirm':'#cancel');
          await p.waitForSelector('#draft',{state:'hidden'});
        };
        const inspect=async n=>{
          assert.deepEqual(await data(p),expected,'Stored data differs from the previous snapshot');
          assert.ok(await p.isHidden('#draft'));
          assert.equal(await p.locator('#tasks .row').count(),n);
          assert.equal(await p.locator('#reminders .row').count(),n);
          for(let i=1;i<=n;i++){
            assert.equal(await p.locator('#tasks .row').filter({hasText:task(i)}).count(),1);
            assert.equal(await p.locator('#reminders .row').filter({hasText:rem(i)}).count(),1);
          }
        };
        console.log('RUN',lang,stage,app.version,ctx.browser().version());
        await open();
        const previous=Math.min(stage,2);
        await inspect(previous);
        if(!tr&&stage===0)await p.click('#en');
        assert.equal(await p.getAttribute('html','lang'),lang);
        await p.reload();await inspect(previous);
        const q=await ctx.newPage();
        q.on('pageerror',e=>errors.push(e.message));
        await q.goto(origin+'/work.html');
        await q.click('#chooseWork');await q.waitForSelector('#newTask');
        const inspectNotes=async n=>{
          assert.equal(await q.locator('article').count(),n);
          for(let i=1;i<=n;i++){
            assert.equal(await q.locator('article h3').getByText('Plan '+i,{exact:true}).count(),1);
            await q.click('#openNotes');await q.click('[data-task="'+i+'"]');
            assert.equal(await q.inputValue('#noteText'),note(i));await q.keyboard.press('Escape');
          }
        };
        await inspectNotes(previous);
        assert.deepEqual(writes,[]);
        const n=Math.min(stage+1,2);
        if(stage<2){
          await command((tr?'Görev ekle ':'Add task ')+task(n));
          await command(tr?'2 saat sonra '+rem(n)+' hatırlat':'Remind me in 2 hours to '+rem(n));
          await q.click('#newTask');await q.fill('#taskName','Plan '+n);
          await q.click('#preview');await q.click('#approve');
          await q.click('#openNotes');await q.click('[data-task="'+n+'"]');
          await q.fill('#noteText',note(n));await q.click('#notePreview');await q.click('#noteConfirm');
          await q.waitForSelector('#notesDialog',{state:'detached'});
          const next=await data(p);
          for(const [j,raw] of next.entries()){
            const db=JSON.parse(raw),prev=JSON.parse(expected[j]);
            for(const field of ['tasks',j?'workNotes':'reminders']){
              assert.equal(db[field].length,n);
              for(const obj of prev?.[field]||[])assert.deepEqual(db[field].find(x=>x.id===obj.id),obj);
            }
          }
          expected=next;
        }
        await command(tr?'Görev ekle İptal':'Add task Cancelled',false);
        await p.reload();await q.reload();await inspect(n);await inspectNotes(n);
        await q.close();
        const other=await serve(app,0);
        try{
          const alternate='http://127.0.0.1:'+other.address().port;
          allowed.add(alternate);const x=await ctx.newPage();
          const response=await x.goto(alternate+'/');assert.ok(response.ok());
          assert.ok((await x.textContent('footer')).includes('v'+app.version));assert.deepEqual(await data(x),[null,null]);
          assert.equal(await x.locator('#tasks .row,#reminders .row').count(),0);
          await x.close();assert.deepEqual(await data(p),expected,'Stored data differs from the previous snapshot');
        }finally{await close(other)}
        assert.deepEqual(writes,stage===2?[]:[key,key,work,work]);
        assert.deepEqual(errors,[]);
        console.log('PASS',lang,stage,app.version,origin,'per group',n,'writes',writes.length,'extra 0 external 0');
      }finally{try{await ctx?.close()}finally{await close(server)}}
    }
  }finally{await rm(profile,{recursive:true,force:true})}
}
