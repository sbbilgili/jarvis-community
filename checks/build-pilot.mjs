import {buildPdf} from './build-pdf.mjs';
// Produce the same standalone HTML on Windows and Linux, using only checked-in text.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const read=async name=>(await readFile(join(root,name),'utf8')).replace(/\r\n?/g,'\n');
const hash=text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'";
export const buildCombined=()=>bundle('combined',['chat.js','local-session.js','dialogue.js','wake.js','wake-bridge.js','commands.js','spaces.js','modules.js','profiles.js','chat-memory.js','task-context.js','transfer.js','collection.js','transfer-panel.js','combined.js']);
export const buildB02=()=>bundle('wake-dialogue',['chat.js','local-session.js','dialogue.js','wake.js','wake-bridge.js','wake-dialogue.js']);
export const buildB03=()=>bundle('conversation-lab',['chat.js','local-session.js','dialogue.js','conversation-lab.js']);
export const buildB01=()=>bundle('provider-lab',['chat.js','local-session.js','provider-lab.js']);
export const buildPairedRestore=()=>bundle('paired-restore',['commands.js','spaces.js','backup.js','restore-session.js','paired-restore.js'],['safe-restore','paired-restore']);
export const buildMergedFields=()=>bundle('merge-fields',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-fields.js'],['safe-restore','merge-fields']);
export const buildJournal=()=>bundle('merge-restart',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-restart.js'],['safe-restore','merge-fields']);
export const buildInterruption=()=>bundle('merge-interruption',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-interrupt.js','merge-interruption.js'],['safe-restore','merge-fields']);
export const buildMainRecovery=()=>bundle('main-recovery',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-interrupt.js','reminder-list.js','main-recovery.js','merge-interruption.js'],['safe-restore','merge-fields','main-recovery']);
export const buildMainProfiles=()=>bundle('main-profiles',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-interrupt.js','reminder-list.js','main-recovery.js','profile-recovery.js','profile-recovery-ui.js'],['safe-restore','merge-fields','main-recovery']);
export const buildBackupFlow=()=>bundle('backup-flow',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-interrupt.js','reminder-list.js','main-recovery.js','backup-flow.js','backup-flow-ui.js'],['safe-restore','merge-fields','main-recovery','backup-flow']);
export const buildTransferLab=()=>bundle('transfer-lab',['commands.js','spaces.js','backup.js','identity-backup.js','field-merge.js','merge-view.js','merge-journal.js','merge-interrupt.js','reminder-list.js','main-recovery.js','backup-flow.js','transfer-lab.js','transfer-ui.js'],['safe-restore','merge-fields','main-recovery','backup-flow']);
export const buildConflict=()=>bundle('offline-conflict',['commands.js','spaces.js','backup.js','identity-backup.js','conflict-lab.js','offline-conflict.js'],['safe-restore','offline-conflict']);
export const buildIdentityRestore=()=>bundle('identity-restore',['commands.js','spaces.js','backup.js','identity-backup.js','identity-restore.js'],['safe-restore','identity-restore']);
export const buildDatedRestore=()=>bundle('dated-restore',['commands.js','spaces.js','backup.js','dated-lab.js','dated-restore.js'],['safe-restore','dated-restore']);
export const buildProfileRestore=()=>bundle('profile-restore-demo',['commands.js','spaces.js','backup.js','receipt-review.js','profile-restore-lab.js','profile-restore-demo.js'],['safe-restore','profile-restore-demo']);
export const buildReceiptReview=()=>bundle('restore-receipt-demo',['commands.js','spaces.js','backup.js','restore-session.js','receipt-review.js','restore-receipt-demo.js'],['safe-restore','restore-receipt-demo']);
export const buildSafeRestore=()=>bundle('safe-restore',['commands.js','spaces.js','backup.js','restore-session.js','safe-restore.js']);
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
export const buildDesk=()=>bundle('desk',['desk-lab.js','desk.js']);
export const buildField=()=>bundle('field',['pocket-lab.js','pocket.js'],['pocket','field']);
export const buildWatch=()=>bundle('watch',['pocket-lab.js','pocket.js'],['pocket','watch']);
export const buildPocket=()=>bundle('pocket',['pocket-lab.js','pocket.js']);
export const buildDisplays=()=>bundle('displays',['desk-lab.js','pocket-lab.js','displays-lab.js','displays.js','trial-exit.js']);
export const buildSharedHub=()=>bundle('shared-hub',['bulb-lab.js','scene-hub.js','sensor-hub.js','hub-monitor.js','hub-clients.js','shared-hub.js','trial-exit.js'],['sensors','shared-hub']);
export const buildSmartHub=()=>bundle('smart-hub',['bulb-lab.js','scene-hub.js','sensor-hub.js','hub-monitor.js','smart-hub.js','trial-exit.js'],['sensors','smart-hub']);
export const buildDualPlug=()=>bundle('dual-plug',['bulb-lab.js','scene-hub.js','sensor-hub.js','dual-plug.js'],['sensors','dual-plug']);
export const buildPlug=()=>bundle('plug-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','plug-demo.js'],['sensors','plug-demo']);
export const buildMobileReceipt=()=>bundle('receipt-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','motion-light.js','pair-race.js','receipt-demo.js'],['sensors','receipt-demo']);
export const buildPairRace=()=>bundle('race-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','motion-light.js','pair-race.js','race-demo.js'],['sensors','race-demo']);
export const buildRebind=()=>bundle('rebind-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','motion-light.js','rebind-demo.js'],['sensors','rebind-demo']);
export const buildRoomLight=()=>bundle('room-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','motion-light.js','room-demo.js'],['sensors','room-demo']);
export const buildMotionLight=()=>bundle('motion-demo',['bulb-lab.js','scene-hub.js','sensor-hub.js','motion-light.js','motion-demo.js'],['sensors','motion-demo']);
export const buildSensors=()=>bundle('sensors',['bulb-lab.js','scene-hub.js','sensor-hub.js','sensors.js']);
export const buildHubRestart=()=>bundle('hub-restart',['bulb-lab.js','scene-hub.js','scene-demo.js'],['keyboard-demo','scene-demo']);
export const buildScene=()=>bundle('scene-demo',['bulb-lab.js','scene-hub.js','scene-demo.js'],['keyboard-demo','scene-demo']);
export const buildLight=()=>bundle('light-demo',['bulb-lab.js','light-demo.js'],['keyboard-demo','light-demo']);
export const buildUpdate=()=>bundle('update-demo',['bulb-lab.js','update-demo.js'],['keyboard-demo','bulb-demo']);
export const buildPower=()=>bundle('power-demo',['bulb-lab.js','power-demo.js'],['keyboard-demo','bulb-demo']);
export const buildBulb=()=>bundle('bulb-demo',['bulb-lab.js','bulb-demo.js'],['keyboard-demo','bulb-demo']);
export const buildMobileSummary=()=>bundle('mobile-summary',['client-lab.js','mobile-summary.js'],['keyboard-demo']);
export const buildRecovery=()=>bundle('recovery-demo',['client-lab.js','recovery-demo.js'],['keyboard-demo']);
export const buildClients=()=>bundle('clients-demo',['client-lab.js','clients-demo.js'],['keyboard-demo']);
export const buildPair=()=>bundle('pair-demo',['window-target.js','keymap.js','input-lab.js','flow-session.js','pair-demo.js'],['keyboard-demo']);
export const buildFlow=()=>bundle('flow-demo',['window-target.js','keymap.js','input-lab.js','flow-session.js','flow-demo.js'],['keyboard-demo']);
export const buildKeyboard=()=>bundle('keyboard-demo',['window-target.js','keymap.js','input-lab.js','keyboard-demo.js']);
export const buildInput=()=>bundle('input-demo',['window-target.js','keymap.js','input-lab.js','input-demo.js']);
export const buildAction=()=>bundle('action-demo',['window-target.js','action-session.js','action-demo.js']);
export const buildNormalized=()=>bundle('normalized',['normalized.js'],['independent','normalized']);
export const buildIndependent=()=>bundle('independent',['independent.js']);
export const buildType=()=>bundle('type-demo',['type-ocr.js','type-demo.js']);
export const buildOcr=()=>bundle('ocr-demo',['synthetic-ocr.js','ocr-demo.js']);
export const buildFixture=()=>bundle('fixture-demo',['fixture-session.js','fixture-demo.js']);
export const buildWindow=()=>bundle('window-demo',['window-target.js','window-demo.js']);
export const buildShow=()=>bundle('show-demo',['show-only.js','show-demo.js'],['document','show-only','show-demo']);
export const buildResearch=()=>bundle('research',['research.js','research-panel.js'],['document','research']);
export const buildTaskContext=()=>bundle('context-demo',['commands.js','spaces.js','modules.js','profiles.js','chat.js','chat-memory.js','task-context.js','task-context-panel.js','context-demo.js'],['document','pdf-panel','context-demo']);
export const buildMemory=()=>bundle('memory',['chat.js','chat-memory.js','memory-panel.js','chat-panel.js','chat-demo.js'],['chat']);
export const buildBuilder=()=>bundle('builder',['commands.js','extensions.js','builder.js']);
export const buildChat=()=>bundle('chat',['chat.js','chat-panel.js','chat-demo.js']);
export const buildSource=()=>bundle('source-panel',['document-reader.js','source-reader.js','source-panel.js'],['document','pdf-panel']);
export const buildXlsx=()=>bundle('xlsx-panel',['docx-zip.js','xlsx-fields.js','xlsx-panel.js'],['document','pdf-panel']);
export const buildDocx=()=>bundle('docx-panel',['text-search.js','docx-zip.js','docx-fields.js','docx-panel.js'],['document','pdf-panel']);
export const buildLocalText=()=>bundle('local-text',['commands.js','document-reader.js','text-search.js','local-text.js'],['document','local-text']);
export const buildDocument=()=>bundle('document',['document-reader.js','document-demo.js']);
export const buildConsent=()=>bundle('consent',['wake.js','wake-events.js','chat.js','wake-request.js','consent.js']);
export const buildWake=()=>bundle('wake',['wake.js','wake-events.js','wake-demo.js']);
export const buildLevel=()=>bundle('level',['input-meter.js','level.js']);
export const buildVoice=()=>bundle('voice',['commands.js','extensions.js','speech.js','voice-check.js','voice.js'],['level','voice-check']);
export const toolPages=Object.freeze({txt:buildLocalText,pdf:buildPdf,docx:buildDocx,xlsx:buildXlsx,source:buildSource,research:buildResearch});
export const devicePages=Object.freeze({
  'smart-hub':buildSmartHub, 'shared-hub':buildSharedHub, displays:buildDisplays
});
export function buildDevicePanel(){
  return embeddedPanel(devicePages,() => bundle('device-panel.template',['device-panel.js'],['device-panel']));
}
export function buildHub(){
  return embeddedPanel(toolPages,() => bundle('hub-demo',['tool-hub.js','hub-demo.js'],['document','tool-hub']),true);
}
async function embeddedPanel(children,outer,allowPdfWorker=false){
  // srcdoc inherits the outer policy. Permit only the exact reviewed script and style hashes.
  const pages={},scripts=new Set(),styles=new Set();
  for(const [id,generate] of Object.entries(children)){
    const page=await generate();
    pages[id]=Buffer.from(page).toString('base64');
    for(const [kind,set] of [['script',scripts],['style',styles]]){
      const directive=page.match(new RegExp(kind+'-src ([^;"]+)'))?.[1];
      if(!directive)throw Error('Missing tool policy');
      for(const item of directive.split(' ')){
        if(!/^'sha256-[A-Za-z0-9+/]+=*'$/.test(item))throw Error('Unexpected tool policy');
        set.add(item);
      }
    }
  }
  const page=await outer();
  return page.replace('script-src ',()=> "frame-src 'self'; "+(allowPdfWorker?'worker-src blob:; ':'')+"script-src "+[...scripts].join(' ')+' ')
    .replace('style-src ',()=>'style-src '+[...styles].join(' ')+' ')
    .replace('<body>',()=>'<body><script type="application/json" id="bundles">'+JSON.stringify(pages)+'</script>');
}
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
  for(const [label,generate] of [['B01-B03-C03',buildCombined],['B01-B03',buildCombined],['B02-B03',buildB02],['B03',buildB03],['B01',buildB01],['Deneme',buildPilot],['Mikrofon',buildLevel],['SesTesti',buildVoice],['Sohbet',buildChat],['SesliSohbet',buildTalk],['Hafiza',buildMemory],['Komut',buildBuilder],['IsPaneli',buildWork],['ProjeRaporu',buildReport],['Takvim',buildCalendar],['Moduller',buildModules],['Alanlar',buildSpaces],['Tekrar',buildRepeat],['CalismaGunleri',buildWorkdays],['PlanYuku',buildCapacity],['Saatler',buildTimes],['Planla',buildSchedule],['Planlar',buildBatch],['Notlar',buildNotes],['Yedek',buildComparison],['AltGorevler',buildSteps],['AdimGecmisi',buildStepHistory],['IsYuku',buildWorkload],['Uyandirma',buildWake],['TekOnay',buildConsent],['Belge',buildDocument],['Yerel-TXT',buildLocalText],['Yerel-PDF',buildPdf],['Yerel-DOCX',buildDocx],['Yerel-XLSX',buildXlsx],['Yerel-Kod',buildSource],['Gorev-Hafizasi',buildTaskContext],['Web-Arastirma',buildResearch],['Belge-Arastirma',buildHub],['Yalnizca-Goster',buildShow],['Pencere-Hedefi',buildWindow],['Izin-Provasi',buildFixture],['Guvenli-OCR',buildOcr],['Turkce-OCR',buildType],['Bagimsiz-OCR',buildIndependent],['OCR-Olcum',buildNormalized],['Islem-Provasi',buildAction],['Girdi-Provasi',buildInput],['Klavye-Provasi',buildKeyboard],['Gorev-Provasi',buildFlow],['Ortak-Taslak',buildPair],['Istemci-Provasi',buildClients],['Kuyruk-Kurtarma',buildRecovery],['Mobil-Ozet',buildMobileSummary],['Ampul-Provasi',buildBulb],['Guc-Provasi',buildPower],['Guncelleme-Provasi',buildUpdate],['Isik-Provasi',buildLight],['Sahne-Provasi',buildScene],['Merkez-Kurtarma',buildHubRestart],['Sensor-Provasi',buildSensors],['Hareket-Isik',buildMotionLight],['Oda-Isik',buildRoomLight],['Cihaz-Esleme',buildRebind],['Ortak-Ampul',buildPairRace],['Mobil-Devir',buildMobileReceipt],['Akilli-Priz',buildPlug],['Iki-Priz',buildDualPlug],['Smart-Hub',buildSmartHub],['Ortak-Hub',buildSharedHub],['Desk',buildDesk],['Pocket',buildPocket],['Watch',buildWatch],['Field',buildField],['Desk-Pocket',buildDisplays],['Cihaz-Paneli',buildDevicePanel],['Kurtarma',buildSafeRestore],['Ortak-Kurtarma',buildPairedRestore],['Kayit-Onarimi',buildReceiptReview],['Profil-Yedek',buildProfileRestore],['Tarihli-Yedek',buildDatedRestore],['Kimlikli-Yedek',buildIdentityRestore],['Cakisma',buildConflict],['Birlesim',buildMergedFields],['Yanit-Kaybi',buildJournal],['Yazma-Kesintisi',buildInterruption],['Ana-Panel',buildMainRecovery],['Profil-Paneli',buildMainProfiles],['Yedek-Merkezi',buildBackupFlow],['Depo-Aktarimi',buildTransferLab]]){
    const output=join(root,'dist','Jarvis-Community-v'+version+'-'+label+'.html');
    await writeFile(output,await generate(),'utf8');
    console.log(output);
  }
}
