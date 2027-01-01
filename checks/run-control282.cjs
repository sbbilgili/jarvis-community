const http=require('node:http'),fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/Jarvis-rc300-A03.html'));
(async()=>{
 for(const lang of ['tr','en'])for(const round of [1,2]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'a03-cache-'));
 fs.writeFileSync(path.join(dir,'user.js'),'user_pref("browser.sessionhistory.max_total_viewers", 8);');
 let finish;
 const result=new Promise(r=>finish=r);
 const server=http.createServer((req,res)=>{
 res.setHeader('Content-Type','text/html');
 if(req.url==='/panel')return res.end(process.env.SIMPLE?' <div id="status" data-code="ready"><button id="language"></button></div>':html);
 if(req.url==='/next')return res.end('<script>setTimeout(()=>history.back(),200)</script>');
 if(req.url.startsWith('/result/')){finish(req.url);return res.end('done')}
 res.end(`<iframe src="/panel" id="host"></iframe><script>
 window.onpageshow=e=>{
 if(sessionStorage.visited){
 setTimeout(()=>location.replace('/result/'+e.persisted+'/'+!!host.contentDocument.querySelector('[data-locked]')),350);return
 }
 sessionStorage.visited=1;
 const timer=setInterval(()=>{
 const d=host.contentDocument;if(!d.querySelector('#status[data-code=ready]'))return;
 clearInterval(timer);if('${lang}'==='en')d.getElementById('language').click();
 setTimeout(()=>location.assign('/next'),500)
 },100)
 }
 </script>`);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const child=cp.spawn(process.env.FIREFOX_PATH,['-headless','-no-remote','-profile',dir,'http://127.0.0.1:'+server.address().port+'/'],{stdio:'ignore'});
 const timer=setTimeout(()=>finish('timeout'),35000);
 console.log(lang,round,await result);clearTimeout(timer);child.kill();server.close();server.closeAllConnections();
 await new Promise(r=>setTimeout(r,200));fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});
 }
})();
