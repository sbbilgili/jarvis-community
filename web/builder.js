// Create one bilingual JSON command using the same compiler as the panel and CLI.
(() => {
  'use strict';
  const get=id=>document.getElementById(id);
  const copy={
    title:['Komut oluştur','Build a command'],
    lead:['Bir komut yaz, örnek sayılarla dene ve Jarvis’e ekle.','Write a command, test it with sample counts and add it to Jarvis.'],
    local:['Çevrimdışı çalışır','Works offline'],
    edit:['Komut paketi','Command pack'],
    id:['Paket kimliği','Pack ID'],
    idHint:['Küçük Latin harfiyle başla. Harf, rakam ve kısa çizgi kullan.','Start with a lowercase Latin letter. Use lowercase letters, numbers and hyphens.'],
    insert:['Sayısal alanlar','Numeric fields'],
    where:['Bir başlığa veya açıklamaya tıkla, ardından eklenecek alanı seç.','Click a title or detail, then choose a field to insert.'],
    preview:['Canlı önizleme','Live preview'],
    sample:['Sayıları değiştirerek iki yanıtı karşılaştır.','Change the sample counts to compare both replies.'],
    open:['Açık görev','Open tasks'],done:['Tamamlanan','Completed'],
    due:['Zamanı gelen','Due reminders'],scheduled:['Planlanan','Upcoming'],
    total:['Toplam görev','Total tasks'],percent:['İlerleme yüzdesi','Progress percent'],
    reminders:['Tüm hatırlatıcılar','All reminders'],
    download:['JSON paketini indir','Download JSON pack'],
    after:['Jarvis panelinde Eklentiler → JSON dosyası seç ile dosyayı aç ve önizlemeyi onayla.',
      'Open Extensions → Choose JSON file in Jarvis, review the preview and enable it.'],
    privacy:['Görevlerine erişilmez. Örnek sayılar dosyaya eklenmez.','No task access. The sample counts stay out of the file.'],
    invalid:['Kimliği ve iki dildeki alanları kontrol et. Boş alan bırakma.','Check the ID and both languages. Fill in every field.'],
    conflict:['Kimlik veya ifade kullanımda. Benzersiz bir kimlik ve iki farklı komut seç.',
      'An ID or phrase is taken. Choose a unique ID and two distinct phrases.'],
    placeholder:['Süslü parantezleri ve sayısal alan adlarını kontrol et.','Check the braces and numeric field names.'],
    range:['Örnek sayılar 0 ile 5000 arasında tam sayı olmalı.','Use whole numbers from 0 to 5000 for sample counts.'],
    ready:['Paket hazır','Pack ready'],
    requested:['İndirme istendi','Download requested'],
    full:['Bu alan için karakter sınırına ulaştın.','This field has reached its character limit.'],
    failed:['Dosya oluşturulamadı. Tarayıcının indirme ayarlarını kontrol et.','Cannot create the file. Check browser download settings.']
  };
  const locales=['tr','en'];
  let lang=location.hash==='#en'?'en':'tr',target=get(lang+'-detail');
  const word=key=>copy[key][lang==='tr'?0:1];
  function part(code){
    const value=suffix=>get(code+'-'+suffix).value.trim();
    return {phrases:[value('command')],title:value('title'),detail:value('detail')};
  }
  function message(text,error=false){
    get('status').textContent=text;
    get('status').dataset.error=String(error);
  }
  function update(){
    try{
      const command={id:get('key').value.trim(),tr:part('tr'),en:part('en')};
      const raw=JSON.stringify({format:'jarvis-community-replies',version:1,commands:[command]},null,2)+'\n';
      const pack=globalThis.JarvisReply.withPack(raw);
      const counts={};
      for(const name of ['open','done','due','scheduled']){
        const n=get(name).valueAsNumber;
        if(!Number.isInteger(n)||n<0||n>5000)throw Error('range');
        counts[name]=n;
      }
      for(const code of locales){
        const phrase=command[code].phrases[0];
        const [title,detail]=pack(phrase,{...counts,lang:code});
        get(code+'-example').textContent=code.toUpperCase()+' · '+phrase;
        get(code+'-heading').textContent=title;
        get(code+'-answer').textContent=detail;
      }
      const name=command.id+'.json';
      get('results').hidden=false;get('export').disabled=false;
      message(word('ready')+' · '+name);
      return {raw,name};
    }catch(error){
      get('results').hidden=true;get('export').disabled=true;
      message(word(['conflict','placeholder','range'].includes(error.message)?error.message:'invalid'),true);
    }
  }
  function language(code){
    lang=code;document.documentElement.lang=code;document.title=word('title')+' · Jarvis Community';
    for(const id of locales)get(id).setAttribute('aria-pressed',String(id===code));
    for(const el of document.querySelectorAll('[data-t]'))el.textContent=word(el.dataset.t);
    for(const el of get('tokens').children){
      el.title=word(el.dataset.key);el.setAttribute('aria-label',el.textContent+' · '+el.title);
    }
    update();
  }
  for(const code of locales){
    get(code).onclick=()=>language(code);
    for(const name of ['title','detail']){
      const el=get(code+'-'+name);
      el.onfocus=()=>{target=el};
    }
  }
  for(const field of document.querySelectorAll('input,textarea'))field.oninput=update;
  for(const name of ['open','done','total','percent','due','scheduled','reminders']){
    const token='{'+name+'}',button=document.createElement('button');
    button.type='button';button.dataset.key=name;button.textContent=token;
    button.onclick=()=>{
      if(target.value.length+token.length-(target.selectionEnd-target.selectionStart)>target.maxLength){
        message(word('full'),true);return;
      }
      target.setRangeText(token,target.selectionStart,target.selectionEnd,'end');
      target.focus();update();
    };
    get('tokens').append(button);
  }
  get('export').onclick=()=>{
    const result=update();
    if(!result)return;
    let url;
    const link=document.createElement('a');
    try{
      url=URL.createObjectURL(new Blob([result.raw],{type:'application/json'}));
      link.hidden=true;link.href=url;link.download=result.name;
      document.body.append(link);link.click();
      message(word('requested')+' · '+result.name);
    }catch{message(word('failed'),true)}
    finally{link.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),30000)}
  };
  language(lang);
})();
