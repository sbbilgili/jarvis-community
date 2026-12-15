/* Workspace selection and reviewed creation. Only Home can read a backup file. */
'use strict';
globalThis.JarvisSpacePanel=function({host,session,lang,close,visible,saved,trials=0,demo=false}){
  const t=(tr,en)=>lang==='tr'?tr:en;
  const S=globalThis.JarvisSpaces,B=globalThis.JarvisBackup;
  function element(tag,text='',cls=''){
    const el=document.createElement(tag);
    el.className=cls;el.textContent=text;return el;
  }
  function button(text,id,fn,cls='secondary'){
    const b=element('button',text,cls);b.type='button';b.id=id;b.onclick=fn;return b;
  }
  const root=element('section','','space-panel');
  const shown=()=>visible(root);
  const current=session.space?.id||'';
  const base=t('Ana alan','Default workspace');
  const note=element('p','','space-note');note.setAttribute('role','status');
  const hint=element('p',demo?t('Geçici alanlar · F5 örneği sıfırlar.','Temporary workspaces · Reload to reset.'):
    t('Bu tarayıcıdaki alanlar aynı cihazı kullanan herkes tarafından açılabilir. Örnek veriler kullan.',
      'Anyone using this browser can open these areas. Use sample records.'),'space-hint');
  if(trials)hint.textContent+='\n'+t('Geçişte kapanacak geçici paket sayısı · ','Temporary packs that will close · ')+trials;
  const edit=element('div','','space-options'),review=element('div','','space-review');
  review.hidden=true;review.tabIndex=-1;
  const pick=element('select');pick.id='spacePick';
  const label=element('label',t('Çalışma alanı','Workspace'));label.htmlFor=pick.id;
  const cancel=button(t('İptal','Cancel'),'spaceCancel',close);
  const actions=element('div','','space-actions');
  const title=element('input');title.id='spaceTitle';title.maxLength=32;title.autocomplete='off';
  const file=element('input');file.type='file';file.hidden=true;file.id='spaceFile';file.accept='.json,application/json';
  let seq=0,plan=null,busy=false;
  const open=button(t('Alanı aç','Open workspace'),'spaceOpen',()=>{
    if(!shown()||busy||open.disabled||edit.hidden)return;
    enter(pick.value);
  },'primary');
  function enter(id,created=false){
    try{session.choose('work',session.mode,true,id)}
    catch{
      note.textContent=created?t('Alan kaydedildi. Sayfayı yenile ve alanı listeden aç.',
        'Workspace saved. Reload and open it from the list.'):
        t('Alan açılamadı. Sayfayı yenile ve sekme ayarlarını kontrol et.',
          'Unable to switch. Reload and check tab storage.');
      return;
    }
    saved();
  }
  function error(e){
    const messages={
      name:t('İlk karakter harf veya rakam olmalı. En fazla 32 karakter kullan. Boşluk, alt çizgi ve tire ekleyebilirsin.',
        'Start with a letter or number. Use up to 32 characters including spaces, underscores or hyphens.'),
      duplicate:t('Bu ad kullanımda. Başka bir ad seç. Yedek aynı adlı başka bir alana aktarılamaz.',
        'Name in use. Choose another name. A backup cannot be imported into a different workspace with the same name.'),
      exists:t('Bu alanın yerel kayıtları zaten var. İlgili alanı açıp Yedekle ve geri yükle bölümünü kullan.',
        'Local records already exist. Open the matching workspace and use Backup and restore.'),
      large:t('Dosya veya geri yüklenecek alanın yedeği 2 MiB sınırını aşıyor. Alan oluşturulmadı.',
        'The file or restored backup exceeds 2 MiB. No workspace was created.'),
      file:t('Geçerli bir v4, v5 veya v6 alan yedeği seç. Dosya sınırı 2 MiB.',
        'Choose a valid v4, v5 or v6 workspace backup up to 2 MiB.'),
      stale:t('Seçim değişti. Sayfayı yenile ve tekrar dene.','Selection changed. Reload and try again.')
    };
    note.textContent=Object.hasOwn(messages,e.message)?messages[e.message]:
      t('İşlem doğrulanamadı. Sayfayı yenile ve tarayıcıda boş alanı kontrol et.',
        'Unable to verify the change. Reload and check available browser storage.');
  }
  function option(name,value){
    const el=element('option',name);el.value=value;pick.append(el);
  }
  function reset(){
    seq++;plan=null;busy=false;note.textContent='';
    edit.hidden=false;review.hidden=true;actions.replaceChildren(cancel);
    open.disabled=pick.value===current;
  }
  function reviewPlan(info,state,createdAt){
    try{plan=session.prepareSpace(info,state)}catch(e){error(e);return}
    const expected=plan;
    review.replaceChildren(element('strong',createdAt?t('Alanı geri yükle','Recover workspace'):t('Yeni alan','New workspace')),
      element('h3',info.name),element('span',info.id.slice(0,8)+' · '+plan.tasks+t(' görev · ',' tasks · ')+plan.reminders+t(' hatırlatıcı',' reminders')));
    if(state?.workChecklists)review.append(element('p',state.workChecklists.length+t(' kontrol listesi · Şifresiz',' checklists · Unencrypted')));
    if(state?.workNotes)review.append(element('p',state.workNotes.length+t(' görev notu · Şifresiz',' task notes · Unencrypted')));
    if(createdAt)review.append(element('p',new Date(createdAt).toLocaleString(t('tr-TR','en-US'))));
    review.append(element('p',t('Diğer alanlar korunur. İsteğe bağlı modüller kapalı başlar.',
      'Other workspaces stay unchanged. Optional modules start off.')));
    const back=button(t('Geri','Back'),'spaceBack',()=>{if(!busy){reset();title.focus()}});
    const approve=button(t('Onayla ve aç','Confirm and open'),'spaceConfirm',async()=>{
      const live=()=>shown()&&expected===plan;
      if(!live()||busy)return;
      busy=true;approve.disabled=back.disabled=true;
      try{
        await expected.apply(true,live);
        if(live())enter(info.id,true);
      }catch(e){if(live()){reset();error(e)}}
    },'primary');
    edit.hidden=true;review.hidden=false;actions.replaceChildren(cancel,back,approve);review.focus();
  }
  root.append(hint,edit,review,note,actions);host.replaceChildren(root);
  actions.append(cancel);
  try{
    option(base,'');
    for(const area of session.areas())option(area.name+' · '+area.id.slice(0,8),area.id);
  }catch(e){error(e);cancel.focus();return}
  pick.value=current;
  pick.onchange=()=>{reset();title.value=''};
  edit.append(label,pick,open);
  if(session.can('edit')){
    const newLabel=element('label',t('Yeni alan adı','New workspace name'));newLabel.htmlFor=title.id;
    title.placeholder=t('Örn. Tasarım','e.g. Design');
    title.oninput=()=>{seq++;note.textContent=''};
    const create=button(t('Yeni alanı önizle','Preview new workspace'),'spacePreview',()=>{
      if(!shown()||edit.hidden)return;
      reset();
      try{reviewPlan(S.create(title.value),globalThis.JarvisCommands.initial())}catch(e){error(e)}
    });
    edit.append(element('hr'),newLabel,title,create);
    if(!demo){
      const recover=button(t('Yedekten eksik alanı aç','Recover missing workspace'),'spaceRecover',()=>{
        if(!shown()||edit.hidden)return;
        reset();file.click();
      });
      file.onchange=async()=>{
        if(!shown()||edit.hidden)return;
        const source=file.files?.[0];file.value='';
        reset();if(!source)return;
        const attempt=seq;
        note.textContent=t('Yedek okunuyor…','Reading backup…');
        try{
          const raw=await B.readFile(source);
          if(!shown()||seq!==attempt)return;
          const recovered=B.recover(raw);
          note.textContent='';
          reviewPlan(recovered.space,recovered.state,recovered.createdAt);
        }catch(e){if(shown()&&seq===attempt)error(e.message==='large'?e:Error('file'))}
      };
      edit.append(file,recover);
    }
  }else edit.append(element('p',t('Salt okunur modda yalnızca mevcut alanları açabilirsin.',
    'Read-only mode allows opening existing workspaces only.'),'space-hint'));
  reset();if(!demo)pick.focus();
};
