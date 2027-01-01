const fs0=require('fs'),src=fs0.readFileSync(__dirname+'/perf300.cjs','utf8');
const body=src.slice(0,src.lastIndexOf('(async()=>{\n console.log(header)')).replace('let code=original;',`let code=original.replace('function showRows(offset){','function showRows(offset){performance.mark("rowsStart");').replace(/(function showRows[\\s\\S]*?)(\\n }\\n \\$)/,'$1;performance.measure("rowTime","rowsStart");$2');`).replace("  await step('cancel');",`
 const session=await page.context().newCDPSession(page),events=[];
 session.on('Tracing.dataCollected',e=>events.push(...e.value));
 await session.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.gc',transferMode:'ReportEvents'});
 await step('cancel');`).replace('  assert.equal(await page.locator(\'#auditChoice',`
 const doneTrace=new Promise(r=>session.once('Tracing.tracingComplete',r));
 await session.send('Tracing.end');await doneTrace;
 const times=await page.evaluate(()=>performance.getEntriesByName('rowTime').map(x=>x.duration));
 const traceStats={rows:times};
 for(const k of ['Layout','Paint','MinorGC','MajorGC','UpdateLayoutTree','V8.GCScavenger'])traceStats[k]=events.filter(e=>e.name===k&&e.ph==='X').map(e=>e.dur/1000);
 fs.writeFileSync('kanit-300/trace'+version+'.json',JSON.stringify(traceStats));return;
 assert.equal(await page.locator('#auditChoice`);
new Function('require','__dirname',body+`measure(+process.argv[2],'tr',new Map(JSON.parse(fs.readFileSync(process.env.SYNTHETIC_DIR+'/synthetic-500.json')))).catch(e=>{console.error(e);process.exitCode=1})`)(require,__dirname);
