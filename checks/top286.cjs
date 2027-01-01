const http=require('node:http'),fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/Jarvis-rc298-A03.html'));
(async()=>{
 for(const lang of (process.env.TR_ONLY?['tr']:['tr','en']))for(const round of ['panel']){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'a03-cache-'));
 fs.writeFileSync(path.join(dir,'user.js'),'user_pref("browser.sessionhistory.max_total_viewers", 8);user_pref("fission.bfcacheInParent",true);user_pref("browser.sessionhistory.max_entries",50);');
 let finish;
 const result=new Promise(r=>finish=r);
 const server=http.createServer((req,res)=>{
 res.setHeader("Cache-Control","private, max-age=120");res.setHeader("Content-Type",'text/html');
 if(req.url==='/panel')return res.end(round!=='panel'?' <div id="status" data-code="ready"><button id="language"></button></div>':html);
 if(req.url==='/next')return res.end('<script>setTimeout(()=>history.back(),1100)</script>');
 if(req.url.startsWith('/result/')){finish(req.url);return res.end('done')}
 if(req.url.startsWith('/enter/')){cp.execFileSync('python3',[__dirname+'/enter285.py',...req.url.split('/').slice(2)]);return res.end('ok')}
 const probe=`(()=>{const host={contentDocument:document,contentWindow:window,getBoundingClientRect:()=>({left:-2,top:-2})};
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),d=()=>host.contentDocument,get=k=>d().getElementById(k),f=()=>d().querySelector('#stage iframe:not([hidden])')?.contentDocument;
 const press=async (el,tries=1)=>{await wait(400);
 if(el.id==='access'){el.focus();await wait(300);await fetch('/enter/0/0/key');await wait(500);if(!f().getElementById('editor').hidden)return}
 const doc=el.ownerDocument;
 el.scrollIntoView({block:'center'});await wait(450);
 let hit=false,seen='';
 for(const owner of [document,d(),f()].filter(Boolean))owner.addEventListener('click',e=>seen=e.target.tagName+'_'+e.target.id+'_'+e.clientY,{once:true,capture:true});
el.addEventListener('click',()=>hit=true,{once:true});
 const r=el.getBoundingClientRect(),h=host.getBoundingClientRect(),i=doc===d()?{left:0,top:0}:d().querySelector('#stage iframe:not([hidden])').getBoundingClientRect();
 const x=r.left+r.width/2+h.left+2+i.left,y=r.top+r.height/2+h.top+2+i.top;
 const move=async (x,y,op='move')=>{await fetch('/enter/'+Math.round(x)+'/'+Math.round(y)+'/'+op);await wait(180)};
 let px=screenX+x,py=screenY+outerHeight-innerHeight+y;
 for(let j=0;j<3;j++){
 let ev;doc.addEventListener('mousemove',e=>ev=e,{once:true});
 await move(px+j,py);
 if(ev){px=ev.screenX-ev.clientX+r.left+r.width/2;py=ev.screenY-ev.clientY+r.top+r.height/2;break}
 }
 if(false){get('dp').focus();await wait(200);for(let i=0;i<5&&d().activeElement!==el;i++){await fetch('/enter/0/0/tab');await wait(100)}if(d().activeElement===el){await fetch('/enter/0/0/key');await wait(600);if(hit)return}}
 await move(px,py,'click');await wait(500);if(!hit){el.focus();await wait(200);await fetch('/enter/0/0/key');await wait(700)}if(!hit&&tries)return press(el,tries-1);if(!hit)throw Error('miss-'+el.id+'-'+px+'-'+py+'-'+seen+'-'+r.top+'-'+doc.elementFromPoint(r.left+5,r.top+5)?.id);
 };
 const until=async fn=>{for(let i=0;i<180;i++){if(fn())return;await wait(100)}throw Error('timeout')};
 const access=async()=>{await press(f().getElementById('access'));await wait(700);await until(()=>!f().getElementById('editor').hidden);get('disk').open=true;await wait(200)};
 const end=r=>location.replace('/result/'+r);
 const pw='only-synthetic';
 window.onpageshow=async e=>{
 let stage='start';
 try{
 if(sessionStorage.visited){
 await wait(500);
 if(!e.persisted||!window.same||!d().querySelector('[data-locked]')||!get('dc').hidden||get('dp').value||localStorage.getItem(key)!==original)return end('invalid');
 stage='review';get('switch').open=true;await wait(300);await press(get('review'));await until(()=>!get('apply').hidden);await press(get('apply'));await until(()=>f()&&get('status').dataset.code==='done');await wait(500);
 get('switch').open=false;get('disk').open=false;await wait(700);
 stage='newPermission';if(!f().getElementById('editor').hidden)return end('accessLeak');
 await access();stage='load';
 get('dp').value=pw;await press(get('dload'));await until(()=>!get('dc').hidden);
 stage='confirm';await press(get('dc'));await until(()=>f().getElementById('note').value==='proof');
 return end(localStorage.getItem(key)===original?'PASS':'write');
 }
 await until(()=>get('status')?.dataset.code==='ready'&&f());
 if('${lang}'==='en')get('language').click();
 await wait(500);stage='seed';
 const s=host.contentWindow.JarvisPersistent.create({local:localStorage,crypto,locks:navigator.locks,fresh:()=>true});
 await s.confirm(await s.preview('personal','save',pw,{task:'',text:'',at:'',rem:'',note:'proof'}),true);
 window.key='jarvis.lab.draft.v1.personal';window.original=localStorage.getItem(key);
 stage='access';await access();stage='pending';get('dp').value=pw;await press(get('dload'));await until(()=>!get('dc').hidden);
 sessionStorage.visited=1;window.same=true;await wait(500);location.assign('/next');
 }catch(err){end(stage+'-'+encodeURIComponent(err.message+' '+get('dm')?.textContent))}
 }
 })();`;
 const digest=require('crypto').createHash('sha256').update(probe).digest('base64');
 res.end(html.toString().replace("connect-src 'none'","connect-src 'self'").replace("script-src ","script-src 'sha256-"+digest+"' ").replace('</body>',()=>'<script>'+probe+'</script></body>'));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const child=cp.spawn('/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser',['--enable-page-cache=true','http://127.0.0.1:'+server.address().port+'/'],{stdio:'inherit',env:{...process.env,HOME:dir,WEBKIT_DISABLE_DMABUF_RENDERER:'1',LIBGL_ALWAYS_SOFTWARE:'1'}});
 child.on('exit',()=>finish('exit'));
 const timer=setTimeout(()=>finish('timeout'),180000);
 const value=await result;console.log(lang,round,value);clearTimeout(timer);child.kill();server.close();server.closeAllConnections();
 await new Promise(r=>setTimeout(r,200));fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});if(value==="exit"||value==="timeout")break;
 }
})();
