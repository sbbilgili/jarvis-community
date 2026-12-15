/* Draft-only entry point for Work editors. The regular planner owns approval. */
globalThis.JarvisSchedulePanel=function(options){
  'use strict';
  const {host,t,element,button,open,demo}=options;
  const form=element('form'),row=element('div','','phrase-row'),examples=element('div','','phrase-samples');
  const label=element('label',t('Cümleyle planla','Plan in words'));
  const text=element('input'),submit=element('button',t('Taslak oluştur','Create draft'),'primary');
  const error=element('p','','warning');
  label.htmlFor=text.id='scheduleText';
  text.type='text';text.required=true;text.autocomplete='off';text.spellcheck=false;
  text.setAttribute('aria-describedby','scheduleHelp scheduleError');
  submit.type='submit';submit.id='scheduleDraft';
  error.setAttribute('role','alert');error.id='scheduleError';
  const samples=[
    [t('Yarın','Tomorrow'),t('Yarın saat 10:00 Sunumu gözden geçir','Tomorrow at 10:00 Review the presentation')],
    [t('Her gün','Daily'),t('Her gün saat 17:30 Günlük notları düzenle','Every day at 17:30 Organize daily notes')],
    [t('Pzt + Cum','Mon + Fri'),t('Her pazartesi ve cuma saat 10:00 Proje kontrolü','Every Monday and Friday at 10:00 Check the project')],
    [t('Açık günler','Open days'),t('Her gün Proje kontrolü. Kapalı günleri atla.','Every day Check the project. Skip closed days.')],
    [t('Ayda bir','Monthly'),t('Her ay İlerleme raporu hazırla','Every month Prepare a progress report')]
  ];
  const help=element('span',t('Örnekler','Examples'));help.id='scheduleHelp';
  examples.append(help);
  function reset(){
    error.textContent='';text.removeAttribute('aria-invalid');
  }
  function fill(value){
    reset();text.value=value;text.focus();text.select();
  }
  text.placeholder=samples[0][1];
  text.oninput=reset;
  for(const [name,example] of samples){
    const choice=button(name,()=>fill(example));
    choice.title=example;examples.append(choice);
  }
  const badge=element('span',t('Yerel · Önce taslak','Local · Review first'));
  const head=element('div','','phrase-head');
  head.append(label,badge);row.append(text,submit);
  form.append(head,row,examples,error);host.append(form);
  const errors={
    input:t('Tek satırda en çok 240 karakter yaz.','Use one line of up to 240 characters.'),
    date:t('Bugünü veya geçerli bir ileri tarihi seç.','Use today or a valid future date.'),
    days:t('Hafta günlerini kontrol et. Her günü bir kez yaz.','Check the weekdays. List each day once.'),
    title:t('Tarihten sonra 1–87 karakterlik bir görev adı yaz.','After the date, enter a task name of 1–87 characters.'),
    time:t('Saati kontrol et. Örneğin “yarın saat 14:30 Sunum” yaz.','Check the time. Try “tomorrow at 14:30 Presentation”.'),
    duration:t('Günlük veya haftalık plan için 1–28 gün seç. Örneğin “2 hafta boyunca her gün Rapor” yaz.',
      'Choose 1–28 days for daily or weekly plans. Try “Every day Report for 2 weeks”.'),
    ambiguous:t('Tek bir tarih veya tekrar kuralı yaz. Ayrı saatler için ayrı taslaklar oluştur.',
      'Use one date or repeat rule. Make a separate draft for each time.'),
    range:t('Bu aralık takvim sınırını aşıyor.','This range exceeds the calendar limit.')
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(host.hidden)return;
    reset();
    let draft;
    const today=globalThis.JarvisWork.day();
    try{draft=globalThis.JarvisSchedule.parse(text.value,today)}
    catch(err){
      error.textContent=errors[err.message]||t('Gün veya tarihle başla. Örneklerden birini seçip düzenleyebilirsin.',
        'Start with a day or date. Choose an example and edit it.');
      text.setAttribute('aria-invalid','true');text.focus();return;
    }
    open({draft,today,origin:text,source:text.value.trim(),saved:()=>{text.value='';reset()}});
  };
  if(demo&&(['capacity','times'].includes(document.body.dataset.demo)||['#capacity','#en-capacity','#times','#en-times'].includes(location.hash)))
    fill(t('Her gün saat 10:00 Proje kontrolü','Every day at 10:00 Project review'));
  else if(demo&&(document.body.dataset.demo==='workdays'||['#workdays','#en-workdays'].includes(location.hash)))
    fill(samples[3][1]);
  else if(demo&&(document.body.dataset.demo==='schedule'||['#schedule','#en-schedule'].includes(location.hash)))
    fill(samples[2][1]);
  return ()=>{text.value='';reset()};
};
