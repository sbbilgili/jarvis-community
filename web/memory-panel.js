// Opened only on request. The host provides completed turns, never task data or drafts.
(() => {
  'use strict';
  function node(tag,name,text=''){
    const el=document.createElement(tag);
    el.className='mem-'+name;el.textContent=text;
    if(tag==='button')el.type='button';
    return el;
  }
  function mount(root,{language,mode,turns,hasDraft,exit,storage,authorized=()=>true}){
    const t=(tr,en)=>language==='tr'?tr:en;
    const cancel=new AbortController();
    const signal=cancel.signal;
    const title=node('h2','title',t('Cihaz hafızası','Device memory'));
    const back=node('button','back',t('Sohbete dön','Back to chat'));
    const head=node('div','head');
    head.append(title,back);
    const description=node('p','intro',t(
      'Her dil ve mod için bu tarayıcıda bir kayıt tutulabilir. Otomatik kayıt yok. Tarayıcı verilerini silersen kayıt kaybolur.',
      'One optional save per language and mode in this browser. No autosave. Clearing site data removes it.'));
    const state=node('div','state');
    const content=node('div','content');
    const status=node('p','status');
    status.setAttribute('role','status');
    root.replaceChildren(head,description,state,content,status);
    let memory,expected,working=false,fields=[];
    function wipe(){
      for(const field of fields)field.value='';
    }
    function dispose(){cancel.abort();wipe();root.replaceChildren()}
    back.onclick=()=>exit();
    function error(code){
      const errors={
        password:t('12–128 karakterlik bir parola seç.','Use a passphrase of 12–128 characters.'),
        mismatch:t('Parolalar eşleşmiyor.','Passphrases do not match.'),
        unlock:t('Açılamadı. Parolayı kontrol et. Kayıt bozulmuş da olabilir.',
                 'Could not open. Check your passphrase. The save may be damaged.'),
        changed:t('Kayıt başka bir işlemle değişti. Hafızayı yeniden aç.',
                  'The save changed. Reopen memory to see the current copy.'),
        crypto:t('Şifreleme kullanılamıyor. Yerel paneli desteklenen bir tarayıcıda aç.',
                 'Encryption unavailable. Try the local panel in a supported browser.'),
        confirm:t('Önce işlemi onayla.','Confirm the operation first.'),
        storage:t('Tarayıcı kaydı doğrulanamadı. İzinleri ve boş alanı kontrol et.',
                  'Could not verify browser storage. Check permissions and available space.')
      };
      status.textContent=Object.hasOwn(errors,code)?errors[code]:errors.storage;
    }
    async function run(button,action){
      if(working||signal.aborted||!authorized())return;
      working=true;button.disabled=true;
      status.textContent=t('İşleniyor…','Working…');
      try{
        const result=action();
        wipe();
        for(const field of fields)field.disabled=true;
        const {message,pairs}=await result;
        if(!signal.aborted)exit(message,pairs);
      }catch(e){
        if(signal.aborted||!authorized())return;
        working=false;button.disabled=false;
        for(const field of fields)field.disabled=false;
        error(e.message);
        if(e.message==='changed'){content.replaceChildren();back.focus()}
        else fields[0]?.focus();
      }
    }
    function pass(label,name){
      const wrap=node('label','field',label);
      const field=node('input',name);
      field.type='password';field.maxLength=128;field.autocomplete='off';field.spellcheck=false;
      wrap.append(field);content.append(wrap);fields.push(field);return field;
    }
    function choice(label,name){
      const wrap=node('label','choice');
      const checkbox=node('input',name);checkbox.type='checkbox';checkbox.checked=false;
      wrap.append(checkbox,node('span','caption',label));content.append(wrap);
      return checkbox;
    }
    function deletion(){
      if(working||signal.aborted||!authorized())return;
      wipe();fields=[];content.replaceChildren();status.textContent='';
      const prompt=node('p','delete-note',t(
        'Bu dil ve moddaki şifreli kopya kalıcı olarak silinecek. Ekrandaki konuşma ve görevler korunur.',
        'Permanently remove the encrypted copy for this language and mode. The open chat and tasks stay intact.'));
      const keep=node('button','keep',t('Vazgeç','Cancel'));
      const remove=node('button','confirm-delete',t('Kaydı kalıcı olarak sil','Permanently delete save'));
      content.append(prompt,keep,remove);
      keep.onclick=()=>exit();
      remove.onclick=()=>run(remove,async()=>{
        await memory.erase({expected,confirm:true,signal});
        return {message:t('Şifreli kayıt silindi.','Encrypted save deleted.')};
      });
      keep.focus();
    }
    function saveView(exists){
      const all=turns.length>1?choice(t('Görünen '+turns.length+' soru ve yanıtın tümünü dahil et',
        'Include all '+turns.length+' visible exchanges'),'all'):null;
      const selected=()=>all?.checked?turns:turns.slice(-1);
      const preview=node('div','preview');preview.tabIndex=0;
      preview.setAttribute('role','region');
      preview.setAttribute('aria-label',t('Kaydedilecek metin','Text to save'));
      let previewAll;
      function refresh(){
        previewAll=all?.checked;
        preview.replaceChildren();
        for(const pair of selected()){
          preview.append(node('strong','who',t('Sen','You')),node('div','question',pair.question),
            node('strong','who','Jarvis'),node('div','answer',pair.answer));
        }
      }
      refresh();
      content.append(node('strong','heading',t('Kaydedilecek metin','Text to save')),preview,
        node('p','hint',t('Yeni ve benzersiz bir parola seç. Parolanı saklamıyoruz. Unutursan kayıt açılamaz.',
          'Use a unique passphrase. The app does not save it. A forgotten passphrase cannot be recovered.')));
      const first=pass(t('Parola · 12–128 karakter','Passphrase · 12–128 characters'),'password');
      const again=pass(t('Parolayı tekrarla','Repeat passphrase'),'repeat');
      const replace=exists?choice(t('Önceki kaydın üzerine yazmayı onaylıyorum.',
        'I agree to replace the existing save.'),'replace'):null;
      const submit=node('button','save primary',t('Şifrele ve kaydet','Encrypt and save'));
      function selectionChanged(){
        refresh();
        if(!replace?.checked)return;
        replace.checked=false;
        status.textContent=t('Seçim değişti. Önizlemeyi kontrol edip yeniden onayla.',
          'Selection changed. Review the preview and confirm again.');
      }
      if(all)all.onchange=selectionChanged;
      submit.onclick=()=>{
        if(working||signal.aborted)return;
        // Also handle a restored checkbox state without a change event.
        if(previewAll!==all?.checked){selectionChanged();return}
        if(replace&&!replace.checked){error('confirm');replace.focus();return}
        if(first.value!==again.value){
          if(replace)replace.checked=false;
          error('mismatch');again.focus();return;
        }
        return run(submit,async()=>{
          const controls=[all,replace].filter(Boolean);
          for(const control of controls)control.disabled=true;
          try{
            await memory.save({turns:selected(),password:first.value,expected,replace:!!replace?.checked,signal});
          }finally{
            if(replace)replace.checked=false;
            for(const control of controls)control.disabled=false;
          }
          return {message:t('Seçtiğin metin bu tarayıcıda şifrelenerek kaydedildi.',
            'Selected text encrypted and saved in this browser.')};
        });
      };
      content.append(submit);
    }
    function loadView(){
      const first=pass(t('Kayıt parolası','Saved passphrase'),'password');
      const load=node('button','load primary',t('Kaydı aç','Open save'));
      load.onclick=()=>run(load,async()=>{
        const pairs=await memory.open({password:first.value,expected,signal});
        return {pairs,message:t('Kayıt açıldı. Herhangi bir istek gönderilmedi.',
          'Save opened. No request was sent.')};
      });
      content.append(load);
    }
    back.focus();
    try{
      memory=globalThis.JarvisChatMemory.create({language,mode,crypto:globalThis.crypto,
        storage:storage??globalThis.localStorage,locks:globalThis.navigator?.locks});
      expected=memory.inspect();
      const exists=expected!==null;
      const kind=mode==='live'?'OpenAI':mode==='sample'?t('Deneme','Practice page'):t('Yerel örnek','Local example');
      state.textContent=kind+' · '+language.toUpperCase()+' · '+(exists?t('Kayıt var','Save available'):t('Kayıt yok','No saved chat'));
      if(turns.length)saveView(exists);
      else if(exists&&!hasDraft)loadView();
      else content.append(node('p','empty',exists?t('Kaydı açmak için önce taslağını bitir veya sil.',
        'Finish or remove your draft before opening a save.'):t('Kaydetmek için önce bir yanıt al.',
        'Get a reply before saving.')));
      if(exists){
        if(turns.length)content.append(node('p','hint',t('Önceki kaydı açmak için sohbeti temizle ve Hafıza’ya dön.',
          'To open the previous save, clear the current chat and return to Memory.')));
        const remove=node('button','delete',t('Kaydı sil…','Delete save…'));
        remove.onclick=deletion;content.append(remove);
      }
    }catch{error('storage')}
    return {dispose};
  }
  globalThis.JarvisMemoryPanel=Object.freeze({mount});
})();
