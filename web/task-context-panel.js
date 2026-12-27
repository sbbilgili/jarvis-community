globalThis.JarvisTaskContextPanel=function({host,session,read,lang,close}){
  const t=(tr,en)=>lang==='en'?en:tr;
  const panel=document.createElement('section');
  panel.className='chat-panel';host.replaceChildren(panel);
  const add=(tag,id,text='',parent=panel)=>{
    const el=document.createElement(tag);el.id='ctx-'+id;el.textContent=text;parent.append(el);return el;
  };
  function field(id,title,tag='input',max=100){
    const label=add('label',id+'-label',title);
    const el=add(tag,id,'',label);el.autocomplete='off';
    if(tag!=='select'){el.maxLength=max;el.spellcheck=false}
    return el;
  }
  const profile=session.id==='work'?t('İş','Work'):t('Kişisel','Personal');
  add('strong','profile',profile+(session.space?' · '+session.space.name:''));
  add('p','help',t('Tek şifreli kopya. Görev listesi ve alarm saatleri değişmez. Dosya okuma izni kayıt izni vermez.',
    'One encrypted copy. Tasks and alarms stay unchanged. File access does not authorize saving.'));
  let store,state,disposed=false,busy=false,ticket=null,loaded=false,phrase='';
  const status=add('p','state');status.setAttribute('role','status');
  const error=t('İşlem doğrulanamadı. Paneli yeniden açıp kaydı kontrol et.','Not verified. Reopen and check the saved copy.');
  try{
    state=read();
    const snapshot=JSON.stringify(state);
    store=JarvisTaskContext.create({session,crypto:globalThis.crypto,locks:navigator.locks,
      fresh:()=>!disposed&&!document.hidden&&panel.isConnected&&snapshot===JSON.stringify(read())});
    loaded=!store.exists();
  }catch{status.textContent=error;return ()=>{store?.close();panel.remove()}}
  const pass=field('pass',t('Özel parola · en az 12 karakter, kurtarılamaz','Unique passphrase · 12+ characters, no recovery'),'input',128);
  pass.type='password';pass.autocomplete='new-password';
  function button(id,title,fn){
    const b=add('button',id,title);b.type='button';b.className='small';
    b.onclick=e=>{if(e.isTrusted&&!disposed)fn()};return b;
  }
  const recall=button('recall',t('Hatırla','Recall'),()=>unlock());
  const from=field('from',t('Görev ve bağlı notu kopyala','Copy task and linked note'),'select');
  const alarm=field('alarm',t('Hatırlatıcıyı metin olarak kopyala','Copy reminder as text'),'select');
  for(const [select,list] of [[from,state.tasks],[alarm,state.reminders]]){
    select.add(new Option(t('Elle yaz','Enter manually'),''));
    list.forEach((v,i)=>select.add(new Option('#'+v.id+' '+v.title,String(i))));
  }
  const task=field('task',t('Görev','Task')),note=field('note',t('Not','Note'),'textarea',500);
  const reminder=field('reminder',t('Hatırlatıcı metni','Reminder text'),'input',200);
  const draft=()=>({task:task.value,note:note.value,reminder:reminder.value});
  const save=button('save',t('Kaydı önizle','Preview save'),()=>preview('save'));
  const erase=button('erase',t('Unutmayı önizle','Preview forgetting'),()=>preview('forget'));
  const review=add('pre','review');
  const approve=button('approve','',()=>commit());
  button('stop',t('İptal et ve kapat','Cancel and close'),close);
  function draw(){
    const locked=busy||!loaded;
    for(const el of [from,alarm,task,note,reminder,save])el.disabled=locked;
    recall.hidden=loaded;recall.disabled=busy;
    pass.disabled=busy||unlocked;pass.parentElement.hidden=unlocked;
    erase.hidden=!unlocked;erase.disabled=busy;
    review.hidden=approve.hidden=!ticket;approve.disabled=busy;
    if(!ticket)review.textContent='';
  }
  let unlocked=false;
  function invalidate(){
    if(busy)return;
    ticket=null;store.cancel();status.textContent='';draw();
  }
  for(const el of [task,note,reminder,pass])el.oninput=invalidate;
  from.onchange=()=>{
    invalidate();const item=state.tasks[from.value];
    task.value=item?.title||'';note.value=item?state.workNotes?.find(n=>n.id===item.id)?.text||'':'';
  };
  alarm.onchange=()=>{
    invalidate();const r=state.reminders[alarm.value];
    reminder.value=r?r.title+' · '+new Date(r.at).toLocaleString(lang):'';
  };
  async function unlock(){
    if(busy||loaded)return;
    busy=true;draw();
    try{
      const data=await store.recall(pass.value);
      if(disposed)return;
      task.value=data.task;note.value=data.note;reminder.value=data.reminder;
      phrase=pass.value;pass.value='';
      loaded=unlocked=true;
      status.textContent=t('Kopya açıldı. Düzeltmek için alanları düzenle.','Copy opened. Edit fields to correct it.');
    }catch{pass.value='';status.textContent=t('Açılamadı. Parolayı ve profili kontrol et.','Cannot open. Check password and profile.')}
    finally{busy=false;draw()}
  }
  function preview(kind){
    if(busy||!loaded)return;
    invalidate();
    if(!unlocked&&pass.value.trim().length<12){status.textContent=t('En az 12 karakter kullan.','Use 12 or more characters.');return}
    try{
      ticket=store.preview(kind,draft());
      const {data,replace}=ticket;
      approve.textContent=kind==='forget'?t('Onayla ve kopyayı unut','Confirm forgetting this copy'):
        replace?t('Onayla ve düzelt','Confirm correction'):t('Onayla ve hatırla','Confirm and remember');
      review.textContent=[profile,t('Görev','Task')+' · '+data.task,t('Not','Note')+' · '+data.note,
        t('Hatırlatıcı','Reminder')+' · '+data.reminder,t('Onay 60 saniye geçerli.','Confirm within 60 seconds.')].join('\n');
      draw();approve.focus();
    }catch(e){status.textContent=['same','invalid'].includes(e.message)?t('En az bir alanı doldur veya değiştir.','Fill or change a field.'):error}
  }
  async function commit(){
    if(!ticket||busy)return;
    const pending=ticket;ticket=null;busy=true;draw();
    try{
      await store.confirm(pending,true,unlocked?phrase:pass.value);
      if(disposed)return;
      loaded=pending.kind==='forget';unlocked=false;phrase='';
      task.value=note.value=reminder.value=from.value=alarm.value=pass.value='';
      status.textContent=loaded?t('Kopya unutuldu.','Copy forgotten.'):t('Şifreli kopya kaydedildi.','Encrypted copy saved.');
    }catch{status.textContent=error}
    finally{busy=false;draw()}
  }
  function hide(){if(document.hidden)close()}
  function changed(e){if(e.key===null||e.key===store.key||e.key===session.storage.keyFor('jarvis.community.v1.tasks'))close()}
  document.addEventListener('visibilitychange',hide);
  window.addEventListener('pagehide',close);window.addEventListener('storage',changed);
  status.textContent=loaded?t('Kayıt yok.','No saved copy.'):t('Şifreli kopya var.','Encrypted copy available.');
  draw();
  return ()=>{
    disposed=true;phrase='';store.close();ticket=null;pass.value=task.value=note.value=reminder.value='';
    document.removeEventListener('visibilitychange',hide);
    window.removeEventListener('pagehide',close);window.removeEventListener('storage',changed);
    panel.remove();
  };
};
