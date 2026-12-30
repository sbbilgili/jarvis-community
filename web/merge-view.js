function mergeView(F,s,$,make,format,data){
 let plan,picks;
 function update(msg){
   const done=data.result;
   plan=s.preview(data,picks);
   $('agree').checked=false;$('agree').disabled=!plan;$('apply').disabled=true;
   $('approval').hidden=!!done;if($('change'))$('change').disabled=!!done;$('cancel').disabled=!!done;
   $('heading').textContent=done?'Birleştirilmiş görev':'Birleşik önizleme';
   for(const r of F.compare(data)){
     const side=r.source==='conflict'?picks[r.field]:r.source==='B'?'B':'A';
     $(r.field).textContent=side?format(r[side]):'Seçim bekleniyor';
   }
   $('message').textContent=done?'Birleştirme tamamlandı. İki kaynak kopya korundu.':
     msg||(!plan?'Her çakışan alan için bir kopya seçin.':'Henüz kayıt değişmedi. Önizlemeyi kontrol edin.');
 }
 function draw(msg){
   picks=data.result?.picks||{};
   $('fields').replaceChildren();
   $('key').textContent=data.key.slice(0,8);
   const rows=F.compare(data);
   $('base').textContent='Başlangıç · '+rows.map(r=>format(r.before)).join(' · ');
   for(const r of rows){
     const conflict=r.source==='conflict',box=make('fieldset',''),legend=make('legend',r.field==='note'?'Not':'Hatırlatıcı');
     legend.append(make('span',conflict?(data.result?'Seçildi':'Seçim gerekli'):r.source==='same'?'İki kopya aynı':'Kaynak '+r.source,conflict&&!data.result?'warn':''));
     const pair=make('div','','pair');
     for(const k of ['A','B']){
       const card=make(conflict?'label':'div','',r.source===k||r.source==='same'?'selected':'');
       if(conflict){
         const radio=make('input','');radio.type='radio';radio.name=r.field;radio.id=r.field+k;
         radio.checked=picks[r.field]===k;radio.disabled=!!data.result;
         radio.onchange=()=>{if(!data.result){picks[r.field]=k;update()}};
         card.append(radio);
       }
       card.append(make('b','Kopya '+k),make('strong',format(r[k])));pair.append(card);
     }
     box.append(legend,pair);$('fields').append(box);
   }
   const view=data.result?.state||data.base;
   $('list').textContent=[...view.tasks.map(t=>[t.id.slice(0,8),t.title,t.done?'Tamamlandı':'Açık',format(t.note),format(t.reminder)].join(' · ')),
     ...view.history.map(e=>'Silindi · '+e.ids[0].slice(0,8)+' · Sürüm '+e.revision)].join('\n');
   update(msg);
 }
 return {draw,current:()=>plan};
}
