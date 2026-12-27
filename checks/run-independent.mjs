import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import score from './score-ocr.cjs';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const dir=process.argv[2]||'dist/independent';
const src=await readFile(new URL('./fixtures/type-ocr-118.js',import.meta.url),'utf8');
const sha=createHash('sha256').update(src.replaceAll('\r\n','\n')).digest('hex');
assert.equal(sha,'77a55afdf9e630037bca98f4ca4250d0dd17f46cbb4aaf54dd5ed80d3da8cc4e');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-gpu']});
try{
  const page=await browser.newPage({offline:true});
  const requests=[];page.on('request',r=>requests.push(r.url()));
  await page.addScriptTag({content:src});
  const controls=await page.evaluate(()=>{
    const o=TypeOCR;
    let ok=0;
    for(const font of [0,1,2])for(const scale of [1,1.25,1.5])for(const theme of ['light','dark'])for(let index=0;index<10;index++){
      const s={font,scale,theme,index,profile:1,revision:1,desktop:1,mask:true,visible:true,stop:true,local:true,locked:false,mode:'clean'};
      const p=o.sample({...s,...o.geometry(s)});
      if(o.classify(p,{font,scale})===index)ok++;
      p.fill(0);
    }
    return ok;
  });
  assert.equal(controls,180);
  const child=spawn(process.env.PYTHON||'python3',[fileURLToPath(new URL('./independent-images.py',import.meta.url))],{stdio:['ignore','pipe','inherit']});
  const exit=new Promise(resolve=>child.on('close',resolve));
  const rows=[],examples=[],fingerprint=createHash('sha256');
  let meta;
  for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity})){
    fingerprint.update(line);
    const data=JSON.parse(line);
    if(!meta){meta=data;assert.deepEqual(data.labels,await page.evaluate(()=>TypeOCR.labels));continue}
    const {font,scale,dark,batch}=data;
    const result=await page.evaluate(({font,scale,images})=>images.map(str=>{
      const p=Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
      if(p.length!==168*48*scale*scale)throw Error('Bad size');
      try{return TypeOCR.classify(p,{font,scale})}finally{p.fill(0)}
    }),{font,scale,images:batch.map(v=>v[3])});
    // Diagnose only after the frozen classifier has returned. No diagnostic feeds back.
    const diagnostics=await page.evaluate(({font,scale,dark,positives})=>positives.map(([index,str])=>{
      const p=Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
      const w=168*scale,h=48*scale;
      const a=TypeOCR.normalize(p,w,h);p.fill(0);
      if(!a)return 'normalization';
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const ctx=c.getContext('2d');
      ctx.fillStyle=dark?'#000':'#fff';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=dark?'#fff':'#000';ctx.font=24*scale+'px '+TypeOCR.fonts[font];
      ctx.fillText(TypeOCR.labels[index],10*scale,32*scale);
      const rgba=ctx.getImageData(0,0,w,h).data;
      for(let j=0;j<p.length;j++)p[j]=rgba[j*4];
      const ref=TypeOCR.normalize(p,w,h);p.fill(0);c.width=0;
      const d=TypeOCR.distance(a,ref);
      return !Number.isFinite(d)?'dimensions':d>0.012?'distance':'other';
    }),{font,scale,dark,positives:batch.filter(r=>r[1]==='positive').map(r=>[r[0],r[3]])});
    batch.forEach(([index,group,actual,pixels],i)=>{
      assert(Number.isInteger(result[i])&&result[i]>=-1&&result[i]<10);
      const row={condition:data.case,font,scale,dark,group,expected:meta.labels[index],actual,diagnostic:group==='positive'?diagnostics[index]:null,predicted:meta.labels[result[i]]??null};
      rows.push(row);
      if(index===8&&font===0&&scale===1&&!dark)examples.push({...row,pixels});
    });
  }
  assert.equal(await exit,0);assert.equal(rows.length,4860);assert.deepEqual(requests,[]);
  const summary=meta.cases.map(condition=>({condition,...score(rows.filter(r=>r.condition===condition))}));
  const report={...meta,sha,chromium:browser.version(),controls,hash:fingerprint.digest('hex'),summary,total:score(rows),examples};
  await mkdir(dir,{recursive:true});
  await writeFile(join(dir,'report.json'),JSON.stringify(report));
  await writeFile(join(dir,'trials.json'),JSON.stringify(rows));
  console.log(JSON.stringify({...report,examples:undefined}));
}finally{await browser.close()}
