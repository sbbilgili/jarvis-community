(()=>{
'use strict';
const hub=JarvisClients.create(),el=id=>document.getElementById(id);
let client,plan,late,revoked=false;
function resetList(){
 plan=null;
 el('task').replaceChildren(new Option('Görev seç…',''));
 for(const {id,title} of hub.choices())el('task').add(new Option(title,id));
}
function show(message){
 const {profile,time}=hub.state(),v=client?.summary.view(),card=v?.card;
 el('profile').textContent='Profil '+profile;
 el('trace').textContent='Deneme saati · '+time+' sn';
 el('pair').disabled=!!v;
 el('toggle').disabled=el('unpair').disabled=!v;
 el('task').disabled=!v||v.offline;
 el('approve').disabled=el('hold').disabled=!plan;
 el('stop').disabled=!v;
 el('late').disabled=!late;
 el('preview').textContent=plan?[plan.preview.summary,plan.preview.source,plan.preview.date].join('\n'):'Aktarım önizlemesi yok';
 el('connection').textContent=!v?'Eşleşme yok':v.offline?'Çevrimdışı':'Çevrimiçi';
 el('toggle').textContent=v?.offline?'Yeniden bağlan':'Bağlantıyı kes';
 el('summary').textContent=card?.summary??'Paylaşılan özet yok';
 el('source').textContent=card?'Kaynak · '+card.source:'';
 el('date').textContent=card?'Görev tarihi · '+card.date:'';
 el('access').textContent=card?(v.offline?'Son onaylı kopya · Güncellik doğrulanamadı':'Yalnızca okuma'):
   revoked?'Paylaşım izni kaldırıldı':'Erişim kapalı';
 el('status').textContent=message;
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
click('pair',()=>{
 client=hub.pair(hub.request('mobile'),true);
 revoked=false;resetList();show('Mobil eşleşti. Özet için ayrı onay gerekiyor.');
});
click('switch',()=>{
 hub.switchUser();client=null;revoked=false;resetList();show('Profil değişti. Eşleşme ve özet silindi.');
});
click('unpair',()=>{
 hub.revoke('mobile');client=null;revoked=true;resetList();show('Mobil eşleşme kaldırıldı.');
});
el('task').onchange=()=>{
 plan=client?.summary.select(el('task').value);
 revoked=false;show(plan?'Önizlemeyi kontrol et.':'Seçim kaldırıldı.');
};
function send(wait){
 if(!plan||plan.id!==el('task').value){
   client?.summary.revoke();resetList();return show('Seçim değişti. Yeniden seç.');
 }
 const ticket=client.summary.approve(plan,true);
 plan=null;el('task').value='';
 if(!ticket)return show('Onay geçersiz. Yeniden seç.');
 if(wait){late=ticket;return show('Yanıt bekletiliyor.')}
 show(client.summary.receive(ticket)?'Seçilen özet aktarıldı.':'Yanıt reddedildi.');
}
click('approve',()=>send(false));
click('hold',()=>send(true));
click('late',()=>{
 const ticket=late;late=null;
 show(client?.summary.receive(ticket)?'Bekleyen özet aktarıldı.':'Eski yanıt reddedildi.');
});
click('stop',()=>{
 client.summary.revoke();revoked=true;resetList();show('Özet silindi. Eşleşme sürüyor.');
});
click('toggle',()=>{
 if(client.view().online)client.disconnect();else client.reconnect();
 resetList();show('Bağlantı değişti. Otomatik aktarım yok.');
});
click('time',()=>show(hub.advance(30)?'Deneme saati ilerledi.':'Saat sınırına ulaşıldı.'));
resetList();show('Sahte mobil istemciyi eşleştir.');
})();
