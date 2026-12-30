import {toolPages,buildDevicePanel} from './checks/build-pilot.mjs';
import Chat from './web/chat.js';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';

const routes = new Map([
  ['/show-only.js',['show-only.js','text/javascript']], ['/show-only.css',['show-only.css','text/css']],
  ['/tool-hub.js',['tool-hub.js','text/javascript']], ['/tool-hub.css',['tool-hub.css','text/css']],
  ["/task-context.js",["task-context.js","text/javascript"]],["/task-context-panel.js",["task-context-panel.js","text/javascript"]],
  ['/spaces.js',['spaces.js','text/javascript']], ['/spaces.css',['spaces.css','text/css']],
  ['/space-panel.js',['space-panel.js','text/javascript']],
  ['/spaces-demo.html',['spaces-demo.html','text/html']], ['/spaces-demo.js',['spaces-demo.js','text/javascript']],
  ['/modules.js',['modules.js','text/javascript']], ['/modules.css',['modules.css','text/css']],
  ['/module-panel.js',['module-panel.js','text/javascript']],
  ['/modules-demo.css',['modules-demo.css','text/css']],
  ['/modules-demo.html',['modules-demo.html','text/html']], ['/modules-demo.js',['modules-demo.js','text/javascript']],
  ['/calendar.js',['calendar.js','text/javascript']], ['/calendar.css',['calendar.css','text/css']],
  ['/reminder-times.js',['reminder-times.js','text/javascript']],
  ['/task-reminders.js',['task-reminders.js','text/javascript']],
  ['/task-reminder-panel.js',['task-reminder-panel.js','text/javascript']],
  ['/recurrence.js',['recurrence.js','text/javascript']], ['/repeat.css',['repeat.css','text/css']],
  ['/batches.js',['batches.js','text/javascript']], ['/batch.css',['batch.css','text/css']],
  ['/checklists.js',['checklists.js','text/javascript']], ['/checklist.css',['checklist.css','text/css']],
  ['/checklist-panel.js',['checklist-panel.js','text/javascript']],
  ['/task-notes.js',['task-notes.js','text/javascript']], ['/notes.css',['notes.css','text/css']],
  ['/notes-panel.js',['notes-panel.js','text/javascript']],
  ['/batch-panel.js',['batch-panel.js','text/javascript']],
  ['/schedule.js',['schedule.js','text/javascript']], ['/schedule.css',['schedule.css','text/css']],
  ['/schedule-panel.js',['schedule-panel.js','text/javascript']],
  ['/repeat-panel.js',['repeat-panel.js','text/javascript']],
  ['/calendar-panel.js',['calendar-panel.js','text/javascript']],
  ['/deadline-alerts.js',['deadline-alerts.js','text/javascript']],
  ['/project-report.js',['project-report.js','text/javascript']],
  ['/report-panel.js',['report-panel.js','text/javascript']],
  ['/report.css',['report.css','text/css']],
  ['/task-history.js',['task-history.js','text/javascript']],
  ['/reminder-list.js',['reminder-list.js','text/javascript']],
  ['/reminder-alerts.js',['reminder-alerts.js','text/javascript']],
  ['/history-panel.js',['history-panel.js','text/javascript']],
  ['/workload.js',['workload.js','text/javascript']], ['/workload-panel.js',['workload-panel.js','text/javascript']],
  ['/work-calendar.js',['work-calendar.js','text/javascript']],
  ['/work-calendar-panel.js',['work-calendar-panel.js','text/javascript']],
  ['/workload.css',['workload.css','text/css']],
  ['/work.html',['work.html','text/html']], ['/work.css',['work.css','text/css']],
  ['/work-demo.html',['work-demo.html','text/html']], ['/work-demo.js',['work-demo.js','text/javascript']],
  ['/work.js',['work.js','text/javascript']], ['/work-panel.js',['work-panel.js','text/javascript']],
  ['/work-page.js',['work-page.js','text/javascript']],
  ['/builder.html',['builder.html','text/html']], ['/builder.js',['builder.js','text/javascript']],
  ['/builder.css',['builder.css','text/css']],
  ['/memory.html',['memory.html','text/html']], ['/chat-memory.js',['chat-memory.js','text/javascript']],
  ['/memory-panel.js',['memory-panel.js','text/javascript']],
  ['/voice-session.js',['voice-session.js','text/javascript']], ['/practice.js',['practice.js','text/javascript']],
  ['/talk.html',['talk.html','text/html']], ['/chat-voice.js',['chat-voice.js','text/javascript']],
  ['/chat.html',['chat.html','text/html']], ['/chat.css',['chat.css','text/css']],
  ['/chat.js',['chat.js','text/javascript']], ['/chat-panel.js',['chat-panel.js','text/javascript']],
  ['/chat-demo.js',['chat-demo.js','text/javascript']],
  ['/voice.html',['voice.html','text/html']], ['/voice.js',['voice.js','text/javascript']],
  ['/voice-check.css',['voice-check.css','text/css']], ['/voice-check.js',['voice-check.js','text/javascript']],
  ['/level.html',['level.html','text/html']], ['/level.css',['level.css','text/css']],
  ['/input-meter.js',['input-meter.js','text/javascript']], ['/level.js',['level.js','text/javascript']],
  ['/research.html',['research.html','text/html']], ['/research.css',['research.css','text/css']],
  ['/research.js',['research.js','text/javascript']], ['/research-panel.js',['research-panel.js','text/javascript']],
  ['/document.css',['document.css','text/css']],
  ['/pilot.html',['pilot.html','text/html']], ['/pilot.css',['pilot.css','text/css']],
  ['/pilot.js',['pilot.js','text/javascript']], ['/pilot-ui.js',['pilot-ui.js','text/javascript']],
  ['/', ['index.html','text/html']], ['/app.css',['app.css','text/css']],
  ['/commands.js',['commands.js','text/javascript']], ['/app.js',['app.js','text/javascript']],
  ['/panel-readout.js',['panel-readout.js','text/javascript']],
  ['/backup.js',['backup.js','text/javascript']],
  ['/backup-diff.js',['backup-diff.js','text/javascript']], ['/backup-diff.css',['backup-diff.css','text/css']],
  ['/backup-demo.html',['backup-demo.html','text/html']], ['/backup-demo.js',['backup-demo.js','text/javascript']],
  ['/backup-demo.css',['backup-demo.css','text/css']],
  ['/speech.js',['speech.js','text/javascript']],
  ['/profiles.js',['profiles.js','text/javascript']], ['/profile-panel.js',['profile-panel.js','text/javascript']],
  ['/pack-store.js',['pack-store.js','text/javascript']],
  ['/extension-panel.js',['extension-panel.js','text/javascript']],
  ['/extensions.js',['extensions.js','text/javascript']]
]);
const csp="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export function makeServer({key='',request=fetch,now=Date.now,providerTimeoutMs=35000}={}) {
  let busy=false, last=-Infinity;
  return createServer(async (req,res)=>{
    const origin='http://127.0.0.1:'+req.socket.localPort;
    const practice=req.url==='/research.html' || req.url==='/backup-demo.html' || req.url==='/spaces-demo.html' || req.url==='/modules-demo.html' || req.url==='/work.html' || req.url==='/work-demo.html' || req.url==='/pilot.html' || req.url==='/chat.html' || req.url==='/memory.html' || req.url==='/builder.html';
    const isolated=practice || req.url==='/talk.html' || req.url==='/level.html' || req.url==='/voice.html';
    res.setHeader('Content-Security-Policy',isolated?csp.replace("connect-src 'self'","connect-src 'none'"):csp);
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Permissions-Policy','camera=(), geolocation=(), microphone='+(practice?'()':'(self)'));
    if(req.url==='/')res.setHeader('Content-Security-Policy',csp+"; frame-src 'self'");
    function json(status,data={}) {
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(data));
    }
    if ('http://'+req.headers.host!==origin ||
        (req.headers.origin && req.headers.origin!==origin)) return json(403);
    try {
      if(req.method==='GET'&&req.url==='/device-panel.html'){
        const page=await buildDevicePanel();
        const policy=page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
        if(!policy?.includes("connect-src 'none'"))throw Error('device panel policy');
        res.setHeader('Content-Security-Policy',policy+"; frame-ancestors 'none'");
        res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), display-capture=(), usb=(), serial=()');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end(page);
      }
      if(req.method==='GET'&&req.url.startsWith('/tools/')){
        const id=req.url.slice(7);
        if(!Object.hasOwn(toolPages,id))return json(404);
        const page=await toolPages[id]();
        const policy=page.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
        if(!policy?.includes("connect-src 'none'"))throw Error('tool policy');
        res.setHeader('Content-Security-Policy',policy+"; frame-ancestors 'self'; sandbox allow-scripts");
        res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end(page);
      }
      if (req.method==='GET' && routes.has(req.url)) {
        const [file,type]=routes.get(req.url);
        const data=await readFile(new URL('./web/'+file,import.meta.url));
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
        return res.end(data);
      }
      if (req.method==='GET' && req.url==='/api/status') return json(200,{ai:Boolean(key)});
      if (req.url!=='/api/ask' || req.method!=='POST') return json(404);
      const intent=req.headers['x-jarvis-intent'];
      const follow=intent==='follow-up';
      if (req.headers.origin!==origin || req.headers['content-type']!=='application/json' ||
          (!follow && intent!=='single-question')) return json(403);
      if (!key) return json(503);
      const chunks=[];
      let size=0;
      for await (const chunk of req) {
        size+=chunk.length;
        if(size>(follow?96*1024:8192)) return json(413);
        chunks.push(chunk);
      }
      let payload;
      try { payload=JSON.parse(Buffer.concat(chunks).toString()); } catch {return json(400);}
      if(!['tr','en'].includes(payload?.language) ||
         follow!==Object.hasOwn(payload,'history'))return json(400);
      const input=Chat.modelInput(payload.question,payload.history);
      if(!input)return json(400);
      if(busy || now()-last<4000)return json(429);
      busy=true;last=now();
      const abort=new AbortController();
      const onClose=()=>{if(!res.writableEnded)abort.abort()};
      res.once('close',onClose);
      // A transport may ignore abort during either fetch or body decoding.
      // End the local wait independently and leave the rate limit intact.
      const deadline=performance.now()+providerTimeoutMs;
      let rejectWait;
      const stopped=new Promise((_,reject)=>{rejectWait=reject});
      const stop=()=>rejectWait(Error('cancelled'));
      abort.signal.addEventListener('abort',stop,{once:true});
      const timeout=setTimeout(()=>abort.abort(),providerTimeoutMs);
      async function bounded(operation){
        const value=await Promise.race([operation,stopped]);
        if(abort.signal.aborted||performance.now()>=deadline){
          abort.abort();
          throw Error('expired');
        }
        return value;
      }
      try {
        const result=await bounded(request('https://api.openai.com/v1/responses',{
          method:'POST',headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},
          body:JSON.stringify({model:'gpt-5-mini',store:false,
            reasoning:{effort:'low'},max_output_tokens:800,
            instructions:'Give a short plain text answer in '+(payload.language==='tr'?'Turkish':'English')+
              '. You have no access to tasks, user data or the device. Never claim to have performed actions.',
            input}),
          signal:abort.signal,redirect:'error'
        }));
        if(!result.ok) return json(502);
        const data=await bounded(result.json());
        const parts=data.output?.filter(x=>x.type==='message').flatMap(x=>x.content||[])
          .filter(x=>x.type==='output_text').map(x=>x.text);
        if(!parts?.length || parts.some(text=>typeof text!=='string'))return json(502);
        const answer=parts.join('\n').trim();
        if(!answer || answer.length>Chat.limits.answer || (data.status!==undefined && data.status!=='completed')) return json(502);
        return json(200,{answer});
      } finally {clearTimeout(timeout);abort.signal.removeEventListener('abort',stop);res.off('close',onClose);busy=false;}
    } catch { if(!res.headersSent&&!res.destroyed) json(502); }
  });
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const server=makeServer({key:process.env.JARVIS_COMMUNITY_OPENAI_KEY?.trim()});
  server.once('error',e=>{
    console.error(e.code==='EADDRINUSE'?'Port 48321 kullanimda / Port already in use.':'Sunucu baslatilamadi / Could not start server.');
    process.exitCode=1;
  });
  server.listen(48321,'127.0.0.1',()=>{
    const url='http://127.0.0.1:48321/';
    console.log('Jarvis Community   '+url+'\nKapat / Stop: Ctrl+C');
    if (process.platform==='win32' && process.argv.includes('--open')) {
      spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',windowsHide:true,env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,LOCALAPPDATA:process.env.LOCALAPPDATA,USERPROFILE:process.env.USERPROFILE,APPDATA:process.env.APPDATA,TEMP:process.env.TEMP}}).on('error',()=>console.log(url)).unref();
    }
  });
}
