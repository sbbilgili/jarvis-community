(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const make=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el};
  const names=['A','B'];
  const messages={saved:'Geri yükleme kaydedildi.',already:'Yedek zaten işlendi. İkinci yazma engellendi.',
    denied:'Eski onay reddedildi.',unknown:'Yanıt kayıp. Panel sonucu bilmiyor. Otomatik tekrar yok.',
    stale:'Kayıt değişti. Yeni önizleme gerekli.'};
  let hub,requests,plans,results;
  function update(msg){
    $('message').textContent=msg;
    $('log').prepend(make('li',msg));
    const current=hub.read(),receipt=hub.receipt();
    $('list').textContent=current.tasks.map(t=>t.title+' · '+(current.workNotes.find(n=>n.id===t.id)?.text||'Not yok')).concat(
      current.reminders.map(r=>new Date(r.at).toISOString().slice(11,16)+' · '+r.title)).join('\n');
    $('stats').replaceChildren();
    for(const [label,value] of [['Geri yükleme',hub.writes()+' yazma'],['Yazan panel',receipt?.name||'—'],['Kayıt sürümü','v'+current.revision]]){
      const card=make('div',label);card.append(make('b',value));$('stats').append(card);
    }
    $('run').disabled=!names.some(n=>requests[n]);
    $('panels').replaceChildren();
    for(const n of names){
      const p=hub[n],online=p.online(),plan=plans[n],queued=!!requests[n];
      const box=make('section','','board'),title=make('h2','Panel '+n);
      title.append(make('span',online?'Bağlı':'Kopuk',online?'badge':'badge off'));
      const tools=make('div','','tools');
      const button=(id,label,fn,cls='')=>{
        const b=make('button',label,cls);b.id=id+n;b.onclick=fn;tools.append(b);
      };
      let detail=results[n]||'Yedeği incelemek için önizlemeyi açın.';
      if(!online)detail=results[n]||'Yeni bağlantı ve onay gerekli.';
      else if(plan?.ticket){
        detail='v'+(plan.next.revision-1)+' · '+(queued?'Onay sırada':'Önizleme')+'\nKroki kontrolü ve notu eklenecek.\n'+
          (plan.rows.some(r=>r.status==='conflict')?'Not çakışıyor. Güney kapısı korunacak. Yeni uyarılar atlanacak.':'Rapor teslimi eklenecek. Ara kontrol 11.00 olarak kalacak.');
        if(!queued)button('approve','Geri yüklemeyi onayla',()=>{
          requests[n]=p.queue(plan.ticket,true);update(n+' onayı sırada. Henüz yazılmadı.');
        },'ok');
        button('cancel','İptal',()=>{
          p.cancel();plans[n]=requests[n]=null;results[n]='İstek iptal edildi.';update(n+' iptal edildi.');
        });
      }else button('preview','Önizle',()=>{
        plans[n]=p.preview();results[n]=plans[n].ticket?'':'Yedek işlendi. Eklenecek kayıt yok.';
        update(n+' · '+(results[n]||'Yeni önizleme hazır.'));
      });
      button('link',online?'Bağlantıyı kes':'Yeniden bağlan',()=>{
        if(online)p.disconnect();else p.reconnect();
        plans[n]=requests[n]=null;results[n]='';update(n+' · Önceki onay silindi.');
      });
      if(online&&n==='B'&&!current.workNotes[0].text.includes('güney'))button('edit','Notu güneye değiştir',()=>{
        p.edit();update('B notu değiştirdi. Eski istekler yeni kaydı ezemez.');
      });
      box.append(title,make('p',detail),tools);$('panels').append(box);
    }
  }
  function clear(){plans={};requests={};results={}}
  function reset(){
    hub=JarvisRestoreSession.pair();clear();$('log').replaceChildren();
    $('first').value='A';$('loss').checked=false;
    for(const n of names)plans[n]=hub[n].preview();
    update('İki panel de v6 kaydını inceliyor. Henüz yazma yok.');
  }
  $('run').onclick=()=>{
    const notes=[];let lose=$('loss').checked;
    for(const n of $('first').value==='A'?names:['B','A']){
      if(!requests[n])continue;
      const outcome=requests[n](lose);
      if(outcome==='unknown')lose=false;
      plans[n]=requests[n]=null;results[n]=messages[outcome];
      notes.push(n+' · '+results[n]);
    }
    $('loss').checked=false;update(notes.join('  '));
  };
  $('restart').onclick=()=>{hub.restart();clear();update('Merkez yeniden başladı. Eski onaylar silindi. Son kayıt korundu.')};
  $('reset').onclick=reset;
  addEventListener('pagehide',()=>{hub.A.cancel();hub.B.cancel();clear();update('Oturum kapandı. Yeniden önizleyin.')});
  reset();
})();
