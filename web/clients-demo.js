(()=>{
'use strict';
const el=id=>document.getElementById(id);
const names={desktop:'Masaüstü',mobile:'Mobil',device:'Cihaz'};
let hub=JarvisClients.create(),target='desktop',offer=null,plan=null;
const links=new Map();
const current=()=>links.get(target);
function show(message=''){
 const {profile,time}=hub.state(),v=current()?.view();
 el('profile').textContent='Profil '+profile+' · '+time+' sn';
 for(const id of JarvisClients.targets){
   const client=links.get(id)?.view();
   el(id).textContent=names[id]+' · '+(!client?'Kapalı':client.online?'Bağlı':'Çevrimdışı');
   el(id).disabled=id===target;
 }
 el('summary').textContent='Profil '+profile+' → '+names[target]+' · '+(offer?'Onay sınırı '+offer.expires+' sn':v?'Bildirim izni açık · İşlem ayrı onaylı':'İzin yok');
 el('title').textContent=names[target]+' · '+(!v?'Erişim kapalı':v.online?'Bağlı':'Çevrimdışı');
 el('note').textContent=v?.note?[v.note.text,v.note.source+' · '+v.note.created+' sn · #'+v.note.event].join('\n'):'Gösterilecek bildirim yok';
 el('stats').textContent=v?'Kuyruk '+v.queued+' · Gösterilen '+v.shown+' · Tekrar '+v.duplicates+' · İşlem '+v.actions+' · Süresi dolan '+v.expired:'';
 el('status').textContent=message;
 el('request').disabled=!!v;
 el('pair').disabled=!offer;
 el('revoke').disabled=!v&&!offer;
 el('toggle').textContent=v&&!v.online?'Yeniden bağlan':'Bağlantıyı kes';
 for(const id of ['toggle','send','second','retry','plan'])el(id).disabled=!v;
 el('approve').disabled=!plan;
 el('plan').disabled=!v||!!plan;
 el('detail').textContent=plan?names[target]+' · Yapay sayacı 1 artır\nSon sınır '+plan.expires+' sn':'';
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
function cancel(){
 if(plan)current().authorize(plan,false);
 if(offer)hub.revoke(target);
 plan=offer=null;
}
for(const id of JarvisClients.targets){
 const b=document.createElement('button');b.id=id;el('tabs').append(b);
 click(id,()=>{cancel();target=id;show()});
}
click('request',()=>{offer=hub.request(target);show('Yalnız seçilen istemci için onay bekleniyor.')});
click('pair',()=>{
 const c=hub.pair(offer,true);offer=null;
 if(c)links.set(target,c);
 show(c?'Eşleştirildi.':'İstek geçersiz veya süresi doldu.');
});
click('revoke',()=>{cancel();hub.revoke(target);links.delete(target);show('İzin kaldırıldı. Kuyruk ve özet temizlendi.')});
click('switch',()=>{cancel();hub.switchUser();links.clear();show('Profil değişti. Yeniden eşleştirme gerekli.')});
click('time',()=>show(hub.advance(10)?'Deneme saati ilerledi.':'Yeni prova başlat.'));
click('toggle',()=>{
 const c=current();
 if(c.view().online){c.disconnect();show('Çevrimdışı. Yeni iletiler bekler.')}
 else{c.reconnect();show('Kuyruk kontrol edildi.')}
});
for(const [id,event] of [['send','01'],['second','02']])click(id,()=>{current().notify(event);show('Bildirim '+event+' · Sayaçları kontrol et.')});
click('retry',()=>show(current().retry()==='blocked'?'Bağlantı veya teslim edilmiş paket yok.':'Paket yeniden kontrol edildi.'));
click('plan',()=>{plan=current().preview();show(plan?'İşlem için ayrı izin gerekiyor.':'İşlem zaten bekliyor veya tamamlandı.')});
click('approve',()=>{
 const sent=current().authorize(plan,true);plan=null;
 show(sent?'İşlem onaylandı.':'İzin geçersiz veya süresi doldu.');
});
click('reset',()=>{cancel();hub=JarvisClients.create();links.clear();target='desktop';show()});
show();
})();
