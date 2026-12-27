import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Exercise downloaded bytes in a different storage area. The original, file
// and destination IDs intentionally differ, including the note dependency.
export async function checkRestore(browser,origin){
  const work='jarvis.community.v1.work.tasks',personal='jarvis.community.v1.tasks';
  const time=Date.UTC(2036,4,7,9,15);
  const source={revision:3,nextId:10,tasks:[{id:4,title:'Plan',done:true},{id:8,title:'Çizim',done:false}],
    workNotes:[{id:8,text:'Ölçü\nİkinci satır',priority:'high',requires:4}],
    reminders:[{id:9,title:'Kontrol',at:time}]};
  const existing={revision:5,nextId:12,tasks:[{id:1,title:'Yerel',done:false}],
    workNotes:[{id:1,text:'Sakla',priority:'high',requires:null}],
    reminders:[{id:2,title:'Mola',at:time+60000}]};
  const privateData={revision:1,nextId:2,tasks:[{id:1,title:'Private',done:true}],reminders:[]};
  for(const [lang,width] of [['tr',360],['en',1280]]){
    const errors=[],contexts=[];
    async function open(data){
      const ctx=await browser.newContext({viewport:{width,height:840}});
      contexts.push(ctx);ctx.setDefaultTimeout(6000);
      ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
      ctx.on('request',r=>{if(r.method()!=='GET'||new URL(r.url()).origin!==origin)errors.push('unexpected request')});
      const p=await ctx.newPage();
      await p.goto(origin+'/');
      await p.evaluate(({work,personal,data,privateData,lang})=>{
        sessionStorage.setItem('jarvis.community.v1.context','work:editor');
        localStorage.setItem('jarvis.community.lang',lang);
        localStorage.setItem(work,JSON.stringify(data));
        localStorage.setItem(personal,JSON.stringify(privateData));
      },{work,personal,data,privateData,lang});
      await p.addInitScript(keys=>{
        window.changes=[];
        for(const op of ['setItem','removeItem','clear']){
          const original=Storage.prototype[op];
          Storage.prototype[op]=function(...args){
            if(this===localStorage&&(op==='clear'||keys.includes(args[0])))changes.push([op,args[0]]);
            return original.apply(this,args);
          };
        }
      },[work,personal]);
      await p.reload();await p.click('#backups');
      return p;
    }
    try{
      const src=await open(source);
      const [download]=await Promise.all([src.waitForEvent('download'),src.click('.backup-download')]);
      const bytes=await readFile(await download.path()),copy=JSON.parse(bytes);
      assert.equal(copy.version,5);
      assert.deepEqual(copy.notes,[{...source.workNotes[0],id:2,requires:1}]);
      assert.deepEqual(await src.evaluate(()=>changes),[]);
      const p=await open(existing);
      const snapshot=()=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[work,personal]);
      const before=[JSON.stringify(existing),JSON.stringify(privateData)];
      const load=buffer=>p.setInputFiles('.backup-file',{name:'sample.json',mimeType:'application/json',buffer});
      const clean=async expected=>{
        assert.deepEqual(await snapshot(),expected);
        assert.deepEqual(await p.evaluate(()=>changes),[]);
      };
      const reject=async(buffer,reason,expected)=>{
        await load(buffer);
        await p.locator('.backup-notice').filter({hasText:reason}).waitFor();
        assert.ok(await p.isDisabled('.backup-merge'));
        await p.evaluate(()=>document.querySelector('.backup-merge').onclick());
        await p.evaluate(k=>navigator.locks.request(k,()=>{}),work);
        await clean(expected);
      };
      const bad=/Geçerli bir Jarvis|Could not read a valid/;
      const changed=obj=>Buffer.from(JSON.stringify({...copy,...obj}));
      const preview=async()=>{
        await load(bytes);await p.waitForSelector('.backup-merge:enabled');
        await clean(before);
      };
      // Replace an already valid plan with a damaged input before approval.
      for(const damaged of [bytes.subarray(0,bytes.length-1),Buffer.from([255,254,128]),
        changed({notes:[{...copy.notes[0],requires:999}]}),
        changed({reminders:[{...copy.reminders[0],at:'invalid'}]})]){
        await preview();await reject(damaged,bad,before);
      }
      await preview();await p.click('.backup-actions .secondary');await clean(before);
      await p.click('#backups');await preview();await p.click('.backup-merge');
      await p.waitForSelector('#dialog',{state:'hidden'});
      const after=await snapshot();
      assert.equal(after[1],before[1]);
      assert.deepEqual(await p.evaluate(()=>changes),[['setItem',work]]);
      assert.deepEqual(JSON.parse(after[0]),{...existing,revision:6,nextId:15,
        tasks:[...existing.tasks,...source.tasks.map((t,i)=>({...t,id:12+i}))],
        workNotes:[...existing.workNotes,{...source.workNotes[0],id:13,requires:12}],
        reminders:[...existing.reminders,{...source.reminders[0],id:14}]});
      await p.reload();await clean(after);
      assert.equal(await p.locator('#tasks .row').count(),3);
      assert.equal(await p.locator('#reminders .row').count(),2);
      await p.click('#backups');
      await reject(bytes,/Eklenecek yeni kayıt yok|No new items/,after);
      await reject(bytes.subarray(0,20),bad,after);
      await p.evaluate(()=>sessionStorage.setItem('jarvis.community.v1.context','personal:editor'));
      await p.reload();await p.click('#backups');
      await reject(bytes,/farklı bir profile|another profile/,after);
      assert.deepEqual(errors,[]);
      console.log('PASS restore',lang,'damaged=5 cancel=0 writes=1 tasks=3 notes=2 reminders=2 duplicateWrites=0 wrongProfileWrites=0');
    }finally{for(const ctx of contexts)await ctx.close()}
  }
}
