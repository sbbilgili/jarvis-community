(()=>{
'use strict';
const {panel,fixture,profiles}=JarvisMonitor.create(null);
const el=id=>document.getElementById(id);
let cards=[],ticket=null;
function rebuild(){
  for(const node of cards){
    node.querySelector('button').onclick=null;
    node.removeAttribute('aria-label');node.removeAttribute('id');node.replaceChildren();
  }
  el('list').replaceChildren();el('target').replaceChildren();
  el('link').onclick=el('queue').onclick=null;
  const current=profiles.current();
  el('profile').textContent=current?(current==='home'?'Ev profili':'İş profili'):'Prova profili seç';
  for(const id of ['home','work']){
    el(id).disabled=current===id;
    el(id).setAttribute('aria-pressed',String(current===id));
  }
  cards=panel.view().map(({target})=>{
  const card=el('row').content.firstElementChild.cloneNode(true);
  card.id=target.id;
  const title=target.id+' · '+target.name;
  card.querySelector('h2').textContent=title;
  card.querySelector('small').textContent=target.zone;
  card.setAttribute('aria-label',title);
  el('target').add(new Option(title+' · '+target.zone,target.id));
  el('list').append(card);
  return card;
  });
}
let last=Math.floor(performance.now());
function sync(){
  const now=Math.floor(performance.now());
  fixture.advance(now-last);last=now;
}
function values(){
  panel.view().forEach((row,i)=>{
    const out=cards[i].querySelector('output');
    const text=row.value??(row.enabled?'Yenileme gerekli':'—');
    if(out.textContent!==text)out.textContent=text;
  });
}
function render(note){
  const rows=panel.view(),count=rows.filter(r=>r.enabled).length;
  el('connected').textContent=rows.filter(r=>r.online).length+' / '+rows.length;
  el('allowed').textContent=count+' / '+rows.length;
  el('commands').textContent=fixture.diagnostics().sends;
  el('refresh').disabled=el('stop').disabled=count===0;
  rows.forEach(({target,online,enabled},i)=>{
    const card=cards[i],button=card.querySelector('button');
    card.classList.toggle('offline',!online);
    card.querySelector('.link').textContent=online?'Bağlı':'Çevrimdışı';
    card.querySelector('.permission').textContent=enabled?'İzin açık':'İzin yok';
    button.disabled=!online;
    button.setAttribute('aria-pressed',String(enabled));
    button.textContent=enabled?'İzni iptal et':'Okumaya izin ver';
    button.onclick=e=>{
      if(!e.isTrusted||document.hidden)return;
      sync();
      const ok=enabled?panel.revoke(target):panel.grant(target,true);
      render(ok?(enabled?'İzin iptal edildi.':'Yalnız seçilen cihaza okuma izni verildi.'):'İstek geçersiz.');
    };
  });
  const chosen=rows[el('target').selectedIndex];
  el('target').disabled=el('link').disabled=el('deliver').disabled=!chosen;
  el('queue').disabled=!chosen?.enabled;
  if(!chosen){
    el('link').textContent='Kesintiyi canlandır';
    el('log').textContent='Önce bir profil seç.';
    return;
  }
  el('queue').onclick=e=>{
    if(!e.isTrusted||document.hidden)return;
    sync();ticket=fixture.queue(chosen.target);
    render(ticket?'Ölçüm bekliyor.':'Okuma izni gerekiyor.');
  };
  el('link').textContent=chosen.online?'Kesintiyi canlandır':'Yeniden bağlan';
  el('link').onclick=e=>{
    if(!e.isTrusted||document.hidden)return;
    sync();
    if(fixture.link(chosen.target,!chosen.online))render('Bağlantı değişti. Eski izin kapalı.');
  };
  values();
  if(note)el('log').textContent=note;
}
function restart(){
  profiles.restart();rebuild();render();
}
for(const id of ['home','work'])el(id).onclick=e=>{
  if(!e.isTrusted||document.hidden||!profiles.select(id))return;
  last=Math.floor(performance.now());
  rebuild();render('Yeni profil açıldı. Okuma izinleri kapalı.');
};
el('restart').onclick=restart;
// The harness keeps only an empty handle, never a prior sample or device id.
el('deliver').onclick=e=>{
  if(!e.isTrusted||document.hidden)return;
  sync();const accepted=fixture.deliver(ticket);ticket=null;
  render(accepted?'Ölçüm kabul edildi.':'Geçersiz veya süresi dolmuş ölçüm reddedildi.');
};
function stop(){panel.stop();render('İzinler kapandı. Değerler temizlendi.');}
el('target').onchange=()=>{sync();render();};
el('refresh').onclick=e=>{
  if(!e.isTrusted||document.hidden)return;
  sync();
  for(const row of panel.view())if(row.enabled)panel.refresh(row.target);
  render('İzinli değerler yenilendi.');
};
el('stop').onclick=stop;
addEventListener('pagehide',restart);
document.addEventListener('visibilitychange',()=>{if(document.hidden)restart();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')stop();
  if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
});
rebuild();render();
setInterval(()=>{sync();values();},100);
})();
