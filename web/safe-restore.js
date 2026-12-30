(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const part=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el};
  const hour=r=>new Date(r.at).toISOString().slice(11,16);
  const note=(s,t)=>s.workNotes.find(n=>n.id===s.tasks.find(x=>x.title===t)?.id)?.text;
  let volume,ticket;
  function render(msg,plan=null){
    const current=volume.read(),next=plan?.next||current;
    ticket=plan?.ticket;
    $('agree').checked=false;
    $('apply').disabled=true;
    for(const id of ['consent','cancel','apply'])$(id).hidden=!ticket;
    $('preview').hidden=!!ticket;
    $('message').textContent=msg;
    $('stats').replaceChildren();
    for(const [key,label] of [['tasks','Görev'],['workNotes','Not'],['reminders','Hatırlatıcı']]){
      const card=part('div',label);
      card.append(part('b',current[key].length+(plan?' → '+next[key].length:'')));
      $('stats').append(card);
    }
    $('list').textContent=[...current.tasks.map(t=>t.title+' · '+(note(current,t.title)||'Not yok')),
      ...current.reminders.map(r=>hour(r)+' · '+r.title)].join('\n');
    $('rows').replaceChildren();
    for(const row of plan?.rows||[]){
      const r=row.after,task=row.kind==='task',local=current.reminders.find(x=>x.title===r.title);
      const add=row.status==='add'&&!row.similar,conflict=row.status==='conflict'||(!task&&local&&local.at!==r.at);
      const before=task?note(current,r.title):local&&hour(local);
      const after=task?note(plan.source,r.title):hour(r);
      const detail=conflict?'Mevcut · '+before+' / Yedek · '+after:
        (task?'Not · ':'Hatırlatıcı · ')+after+(row.reason==='alarm'?' · Not çakışması nedeniyle atlandı':'');
      const line=part('div','','row');
      line.append(part('b',r.title),part('div',detail),part('span',conflict?'Çakışma':add?'Eklenecek':row.status==='same'?'Aynı':'Atlandı',conflict?'warn':add?'add':''));
      $('rows').append(line);
    }
  }
  function preview(){
    const plan=volume.preview();
    if(plan.error)return render('Yedek doğrulanamadı. Mevcut kayıtlar korunuyor.');
    render(!plan.ticket?'Eklenecek bağımsız kayıt yok. Hiçbir değişiklik yapılmadı.':
      'Yedek doğrulandı. Sayılar mevcut ve önerilen toplamı gösterir. Çakışan kayıtlar korunur.',plan);
  }
  function reset(){
    volume=JarvisRestoreSession.create($('mode').value);
    $('quota').checked=false;
    preview();
  }
  $('quota').onchange=()=>volume.quota($('quota').checked);
  $('agree').onchange=()=>{$('apply').disabled=!ticket||!$('agree').checked};
  $('apply').onclick=()=>{
    if(!ticket||!$('agree').checked)return;
    const outcome=volume.confirm(ticket,true);
    render(outcome==='saved'?'Geri yükleme tamamlandı. Mevcut kayıtlar korundu.':
      outcome==='full'?'Disk dolu. Hiçbir kayıt eklenmedi. Alan açtıktan sonra yeniden inceleyip onaylayın.':
      'Önizleme geçersiz. Mevcut kayıtları tekrar karşılaştırın.');
  };
  $('restart').onclick=()=>{volume.restart();render('Oturum yeniden başladı. Kayıtlar korundu, önceki onay geçersiz.')};
  $('cancel').onclick=()=>{volume.cancel();render('İptal edildi. Hiçbir kayıt değişmedi.')};
  $('reset').onclick=$('mode').onchange=reset;
  $('preview').onclick=preview;
  addEventListener('pagehide',()=>{volume.cancel();render('Oturum kapandı. Yeniden karşılaştırın.')});
  reset();
})();
