// Produce the same standalone HTML on Windows and Linux, using only checked-in text.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const read=async name=>(await readFile(join(root,name),'utf8')).replace(/\r\n?/g,'\n');
const hash=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
export const buildComparison=()=>bundle('backup-demo',['commands.js','spaces.js','backup.js','backup-diff.js','backup-demo.js'],['backup-demo','backup-diff']);
export const buildSpaces=()=>bundle('spaces-demo',['commands.js','task-history.js','work.js','modules.js','spaces.js','profiles.js','space-panel.js','spaces-demo.js'],['app','spaces']);
export const buildModules=()=>bundle('modules-demo',['modules.js','module-panel.js','modules-demo.js'],['app','modules','modules-demo']);
export const buildWork=()=>bundle('work-demo',['commands.js','spaces.js','task-history.js','work.js','history-panel.js','project-report.js','report-panel.js','calendar.js','calendar-panel.js','backup.js','batches.js','batch-panel.js','work-calendar.js','reminder-times.js','task-reminders.js','task-reminder-panel.js','recurrence.js','repeat-panel.js','schedule.js','schedule-panel.js','task-notes.js','notes-panel.js','checklists.js','checklist-panel.js','work-calendar-panel.js','workload.js','workload-panel.js','work-panel.js','work-demo.js'],['work','report','calendar','repeat','schedule','batch','notes','checklist','workload']);
export const buildWorkload=async()=>(await buildWork()).replace('<body>','<body data-start="workload">');
export const buildStepHistory=async()=>(await buildWork()).replace('<body>','<body data-demo="step-history">');
export const buildSteps=async()=>(await buildWork()).replace('<body>','<body data-demo="steps">');
export const buildNotes=async()=>(await buildWork()).replace('<body>','<body data-demo="notes">');
export const buildBatch=async()=>(await buildWork()).replace('<body>','<body data-demo="batch">');
export const buildTimes=async()=>(await buildWork()).replace('<body>','<body data-demo="times">');
export const buildCapacity=async()=>(await buildWork()).replace('<body>','<body data-demo="capacity">');
export const buildWorkdays=async()=>(await buildWork()).replace('<body>','<body data-demo="workdays">');
export const buildSchedule=async()=>(await buildWork()).replace('<body>','<body data-demo="schedule">');
export const buildRepeat=async()=>(await buildWork()).replace('<body>','<body data-demo="repeat">');
export const buildCalendar=async()=>(await buildWork()).replace('<body>','<body data-start="calendar">');
export const buildReport=async()=>(await buildWork()).replace('<body>','<body data-start="report">');
export const buildPilot=()=>bundle('pilot',['commands.js','extensions.js','pilot.js','pilot-ui.js']);
export const buildTalk=()=>bundle('talk',['chat.js','speech.js','chat-voice.js','chat-panel.js','voice-session.js','practice.js','chat-demo.js'],['chat']);
export const buildMemory=()=>bundle('memory',['chat.js','chat-memory.js','memory-panel.js','chat-panel.js','chat-demo.js'],['chat']);
export const buildBuilder=()=>bundle('builder',['commands.js','extensions.js','builder.js']);
export const buildChat=()=>bundle('chat',['chat.js','chat-panel.js','chat-demo.js']);
export const buildLocalText=()=>bundle('local-text',['commands.js','document-reader.js','text-search.js','local-text.js'],['document','local-text']);
export const buildDocument=()=>bundle('document',['document-reader.js','document-demo.js']);
export const buildConsent=()=>bundle('consent',['wake.js','wake-events.js','chat.js','wake-request.js','consent.js']);
export const buildWake=()=>bundle('wake',['wake.js','wake-events.js','wake-demo.js']);
export const buildLevel=()=>bundle('level',['input-meter.js','level.js']);
export const buildVoice=()=>bundle('voice',['commands.js','extensions.js','speech.js','voice-check.js','voice.js'],['level','voice-check']);
async function bundle(page,files,styles=[page]){
  const scripts=await Promise.all(files.map(name=>read('web/'+name)));
  const style=(await Promise.all(styles.map(name=>read('web/'+name+'.css')))).join('\n');
  if(scripts.some(js=>/<\/script/i.test(js))||/<\/style/i.test(style))throw Error('Invalid embedded source');
  let html=await read('web/'+page+'.html');
  const policy="default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; img-src data:; "+
    'script-src '+scripts.map(hash).join(' ')+'; style-src '+hash(style);
  const license=await read('LICENSE');
  html=html.replace('<meta charset="utf-8">',()=>'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace(styles.map(name=>'<link rel="stylesheet" href="'+name+'.css">').join('\n'),()=>'<style>'+style+'</style>')
    .replace('</head>',()=>'<!--\n'+license+'-->\n</head>');
  files.forEach((name,i)=>{
    html=html.replace('<script src="'+name+'"></script>',()=>'<script>'+scripts[i]+'</script>');
  });
  if(/<script[^>]+src=|<link rel="stylesheet"/i.test(html)||html.split('<script>').length!==files.length+1)
    throw Error('Missing embedded asset');
  return html;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {version}=JSON.parse(await read('package.json'));
  await mkdir(join(root,'dist'),{recursive:true});
  for(const [label,generate] of [['Deneme',buildPilot],['Mikrofon',buildLevel],['SesTesti',buildVoice],['Sohbet',buildChat],['SesliSohbet',buildTalk],['Hafiza',buildMemory],['Komut',buildBuilder],['IsPaneli',buildWork],['ProjeRaporu',buildReport],['Takvim',buildCalendar],['Moduller',buildModules],['Alanlar',buildSpaces],['Tekrar',buildRepeat],['CalismaGunleri',buildWorkdays],['PlanYuku',buildCapacity],['Saatler',buildTimes],['Planla',buildSchedule],['Planlar',buildBatch],['Notlar',buildNotes],['Yedek',buildComparison],['AltGorevler',buildSteps],['AdimGecmisi',buildStepHistory],['IsYuku',buildWorkload],['Uyandirma',buildWake],['TekOnay',buildConsent],['Belge',buildDocument],['Yerel-TXT',buildLocalText]]){
    const output=join(root,'dist','Jarvis-Community-v'+version+'-'+label+'.html');
    await writeFile(output,await generate(),'utf8');
    console.log(output);
  }
}
