'use strict';
/* Shared by the real dialog and its disposable, offline example. */
globalThis.JarvisModulePanel=function({host,session,lang,visible,close,saved,demo=false,temporary=false,trials=0}){
  const t=(tr,en)=>lang==='tr'?tr:en;
  const {modules:m,mode,id}=session;
  const copy={
    chat:[t('Sohbet','Chat'),t('Sohbeti ve sohbet hafızasını aç. Canlı yanıt için ayrıca sunucu ayarı gerekir.',
      'Open chat and chat memory. Live answers also require server setup.')],
    extensions:[t('Eklenti yönetimi','Pack management'),t('Komut paketlerini ekle veya değiştir. Yönetimi kapatırsan etkin komutlar çalışmaya devam eder.',
      'Add or change command packs. Active commands still work when management is off.')],
    csv:[t('CSV indirme','CSV download'),t('Proje raporunu dosyaya aktar. Raporu her zaman görebilirsin.',
      'Export a project report. You can still view it with downloads off.')],
    alerts:[t('Takvim uyarıları','Calendar alerts'),t('Takvimde bildirim seçeneğini göster. Bildirimleri ayrıca açman gerekir.',
      'Show the alert option in Calendar. Starting alerts is a separate step.')]
  };
  const el=(type,css,text='')=>{
    const item=document.createElement(type);
    item.className=css;item.textContent=text;return item;
  };
  const button=(text,css,fn)=>{
    const item=el('button',css,text);item.type='button';item.onclick=fn;return item;
  };
  const panel=el('section','module-panel');
  const editor=mode==='editor';
  const locked=!editor||m.problem==='unavailable'||temporary;
  const context=el('div','module-context');
  const count=el('span','module-count');
  context.append(el('strong','',session.space?.name||(id==='work'?t('İş','Work'):t('Kişisel','Personal'))),count);
  const summary=el('p','module-summary',!editor?
    t('Salt okunur modda tüm modül işlemleri kapalı. Önceki düzenleme tercihlerin korunur.',
      'Read-only mode blocks all module actions. Your editing preferences are preserved.'):
    demo?t('Tercihler yalnızca bu örnekte geçerlidir.','Changes affect this example only.'):
    t('Yalnızca bu sekmedeki seçili profil için geçerli. Bu ayarları cihazı kullanan herkes değiştirebilir.',
      'Applies to this profile in this tab. Anyone using this device can change these options.'));
  const notice=el('p','module-notice');
  notice.setAttribute('role','status');
  const warnings=[];
  if(m.problem==='invalid')warnings.push(t('Tercihler okunamadı. Modüller kapalı. Düzenleme modunda yeniden kaydet.',
    'Unreadable preferences. Module actions are off. Save again in Edit mode.'));
  if(m.problem==='unavailable')warnings.push(t('Sekme kaydı kullanılamıyor. Modüller kapalı.','Tab storage unavailable. Module actions are off.'));
  if(temporary)warnings.push(t('Kaydedilmemiş verileri korumak için değişiklikler durduruldu. Önce JSON yedeği al ve kalıcı kaydı etkinleştir.',
    'Changes paused to protect unsaved data. Back up to JSON and enable persistent storage first.'));
  if(trials)warnings.push(t('Yenilemede kapanacak geçici paket sayısı · ','Temporary packs closed by reload · ')+trials);
  notice.textContent=warnings.join('\n');
  const list=el('div','module-list'),controls=[];
  const review=el('div','module-review');
  review.hidden=true;review.tabIndex=-1;
  const buttons=el('div','module-actions');
  const cancel=button(t('İptal','Cancel'),'secondary module-cancel',close);
  const preview=button(t('Önizle','Preview'),'primary module-preview',show);
  const back=button(t('Geri','Back'),'secondary module-back',()=>{
    if(!visible(panel))return;
    render();preview.focus();
  });
  let plan=null;
  const confirm=button(t('Onayla','Confirm'),'primary module-confirm',()=>{
    if(!visible(panel)||!plan||locked)return;
    try{plan.apply(true)}catch{return fail()}
    plan=null;confirm.disabled=true;saved();
  });
  function fail(){
    plan=null;confirm.disabled=true;preview.disabled=true;
    notice.textContent=t('Kayıt doğrulanamadı. Tekrar denemeden önce sekmeyi yenile ve ayarlarını kontrol et.',
      'Save could not be verified. Reload and review your settings before trying again.');
  }
  function render(){
    plan=null;
    let total=0,changed=m.problem==='invalid';
    for(const [key,check,row] of controls){
      if(check.checked)total++;
      if(check.checked!==m.enabled.includes(key))changed=true;
      row.dataset.on=String(check.checked);
    }
    count.textContent=total+' / '+m.ids.length+t(' açık',' on');
    preview.disabled=locked||!changed;
    buttons.replaceChildren(cancel);
    if(!locked)buttons.append(preview);
    list.hidden=false;review.hidden=true;
  }
  function show(){
    if(!visible(panel)||preview.disabled||locked)return;
    try{plan=m.plan(controls.filter(([,check])=>check.checked).map(([key])=>key))}
    catch{return fail()}
    review.replaceChildren(el('strong','',t('Değişiklikleri kontrol et','Review changes')));
    for(const key of m.problem?m.ids:plan.changes){
      const on=plan.enabled.includes(key);
      const row=el('div','module-diff');
      row.append(el('span','',copy[key][0]),el('b',on?'module-yes':'module-no',on?t('Açılacak','Turn on'):t('Kapanacak','Turn off')));
      review.append(row);
    }
    review.append(el('p','module-summary',demo?t('F5 ile örnek ayarlar sıfırlanır.','Reload resets this example.'):
      t('Onayladığında sayfa yenilenir. Görevler ve yedekler değişmez.',
        'Confirming reloads the page. Tasks and backups stay unchanged.')));
    list.hidden=true;review.hidden=false;
    buttons.replaceChildren(cancel,back,confirm);review.focus();
  }
  for(const key of m.ids){
    const [name,hint]=copy[key];
    const row=el('label','module-row'),desc=el('span','');
    const check=el('input','module-toggle');
    check.type='checkbox';check.id='mod-'+key;
    check.checked=session.can(key);check.disabled=locked;
    check.setAttribute('aria-label',name);check.setAttribute('aria-describedby',check.id+'-hint');
    check.onchange=render;
    const note=el('small','',hint);note.id=check.id+'-hint';
    desc.append(el('strong','',name),note);
    row.append(desc,check);list.append(row);
    controls.push([key,check,row]);
  }
  panel.append(context,summary,list,review,notice,buttons);host.replaceChildren(panel);
  render();
  if(!demo)(locked?cancel:controls[0][1]).focus();
};
