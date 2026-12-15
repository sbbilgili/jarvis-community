'use strict';
// Selection stays in this tab. Reloading discards any in-memory command bindings.
globalThis.JarvisProfilePanel=function({body,session,lang,node,button,trialCount,temporary,visible,close}){
  const local=(tr,en)=>lang==='tr'?tr:en;
  const panel=node('section','profile-dialog');
  const names={
    personal:local('Kişisel','Personal'),work:local('İş','Work'),
    editor:local('Düzenleme','Edit'),viewer:local('Salt okunur','Read only')
  };
  let id=session.id||'personal',mode=session.mode||'viewer';
  const notice=node('p','profile-notice');
  notice.setAttribute('role','status');
  const summary=node('p','profile-summary');
  const accept=node('input','profile-accept');accept.type='checkbox';
  accept.onchange=refresh;
  const apply=button(local('Seçimi uygula','Apply selection'),()=>{
    if(!visible(panel)||apply.disabled||(temporary&&!accept.checked))return;
    try{session.choose(id,mode,true)}
    catch{
      notice.textContent=local('Seçim doğrulanamadı. Tarayıcı depolama ayarlarını kontrol et.',
        'Could not verify the selection. Check browser storage settings.');
      return;
    }
    apply.disabled=true;
    close();
    location.reload();
  },'primary profile-apply');
  const controls=[];
  function group(title,choices){
    const group=node('fieldset','profile-group');
    group.append(node('legend','',title));
    const row=node('div','profile-pair');
    for(const value of choices){
      const option=button(names[value],()=>{
        if(value==='personal'||value==='work')id=value;else mode=value;
        refresh();
      },'profile-option profile-'+value);
      row.append(option);controls.push([value,option]);
    }
    group.append(row);return group;
  }
  function refresh(){
    for(const [value,el] of controls)el.setAttribute('aria-pressed',String(value===id||value===mode));
    summary.textContent=names[id]+(id==='work'&&session.space?' · '+session.space.name:'')+' · '+names[mode]+'\n'+(mode==='viewer'?
      local('Listeleri ve özetleri görüntüle. Değişiklik, yedek, eklenti yönetimi ve sohbet kapalı.',
        'View lists and summaries. Changes, backups, pack management and chat are disabled.'):
      local('Görevleri, hatırlatıcıları, kayıtlı paketleri ve sohbet hafızasını bu profilde yönet.',
        'Manage tasks, reminders, saved packs and chat memory in this profile.'));
    apply.disabled=session.problem==='unavailable'||(temporary&&!accept.checked)||(session.id===id&&session.mode===mode);
  }
  panel.append(node('p','',local('Bu sekmenin seçimi F5 sonrasında korunur. Profiller aynı tarayıcıyı kullanır. Herkes bu ekrandan düzenlemeye geçebilir.',
    'This tab keeps its selection on reload. Profiles share this browser. Anyone here can switch to editing.')),
    group(local('Yerel profil','Local profile'),['personal','work']),
    group(local('Kullanım modu','Mode'),['editor','viewer']),summary);
  if(session.problem)notice.textContent=session.problem==='invalid'?
    local('Sekme ayarı okunamadı. Bir profil ve mod seç.','Tab setting unreadable. Select a profile and mode.'):
    local('Sekme kaydına izin verilmiyor. Tarayıcı ayarlarını kontrol et.','Tab storage is blocked. Check browser settings.');
  else if(trialCount)notice.textContent=local('Sayfa yenilenince '+trialCount+' geçici paket kapanacak.','Reloading will close temporary packs ('+trialCount+').');
  else notice.textContent=local('Seçimi uyguladığında sayfa yenilenir.','Applying this selection reloads the panel.');
  if(temporary){
    const alert=node('label','profile-alert');
    alert.append(accept,node('span','',local('Yedek almak için önce İptal seçebilirim. Devam edersem kaydedilmemiş görev ve hatırlatıcılar kaybolacak.',
      'I can cancel to download a backup. Continuing will discard my unsaved tasks and reminders.')));
    panel.append(alert);
  }
  const actions=node('div','actions profile-actions');
  const cancel=button(local('İptal','Cancel'),close,'secondary profile-cancel');
  actions.append(cancel,apply);
  panel.append(notice,actions);body.append(panel);refresh();cancel.focus();
};
