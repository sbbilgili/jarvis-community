(()=>{
'use strict';
const el=id=>document.getElementById(id);
let hub,client,target,copy,round,prepared,approved;
function reset(){
 hub=JarvisClients.create();client=target=copy=null;round=1;prepared=approved=false;
 el('report').textContent='';show('Bir istemci seç.');
}
function show(message){
 const v=client?.view();
 el('status').textContent=message;
 el('session').textContent='Oturum '+round+' · '+hub.state().time+' sn · '+(!v?'İzin yok':v.online?'Bağlı':'Çevrimdışı');
 el('stats').textContent=v?'Bekleyen '+v.queued+' · Bu oturumda gösterilen '+v.shown+' · İşlem '+v.actions:'';
 el('note').textContent=v?.note?'#'+v.note.event+' · '+v.note.text+' · '+v.note.created+' sn':'Bildirim yok';
 el('copy').textContent=copy?'Kopya hazır · İzinler ve teslim geçmişi kopyaya dahil edilmedi.':'Henüz kopya yok.';
 el('target').disabled=!!target;
 el('pair').disabled=!!v;
 el('revoke').disabled=!v;
 el('seed').disabled=!v||prepared||!v.online;
 el('action').disabled=!v||!prepared||approved||v.online||!!copy;
 el('save').disabled=!v||!v.queued||v.online||!!copy;
 el('restart').disabled=!copy;
 el('restore').disabled=!copy||round<2;
 el('connect').disabled=!v||v.online;
}
function click(id,fn){el(id).onclick=e=>{if(e.isTrusted&&e.detail<2)fn()}}
click('pair',()=>{
 target=target||el('target').value;
 client=hub.pair(hub.request(target),true);
 show('Seçilen istemci eşleştirildi.');
});
click('seed',()=>{
 client.notify();client.disconnect();client.notify();client.notify('02');
 prepared=true;show('01 gösterildi. 01 ve 02 kuyrukta.');
});
click('action',()=>{
 approved=!!client.authorize(client.preview(),true);
 show(approved?'İşlem 10 saniye geçerli.':'İzin geçersiz.');
});
click('save',()=>{copy=client.snapshot();show('Çevrimdışı kuyruk kopyalandı.')});
click('time',()=>show(hub.advance(10)?'Saat 10 saniye ilerledi.':'Saat sınırına ulaşıldı.'));
click('revoke',()=>{
 hub.revoke(target);client=null;
 el('report').textContent='';show('İzin kaldırıldı. Eski kopya artık geçersiz.');
});
click('restart',()=>{
 client=hub.restart().get(target);round++;el('report').textContent='';
 show(client?'Yeni oturum boş ve çevrimdışı.':'Eşleştirme yok. İzin kapalı kaldı.');
});
click('restore',()=>{
 const r=client?.restore(copy);
 el('report').textContent=r?'Kuyruğa eklenen '+r.queued+'\nAtlanan tekrar '+r.duplicate+
  '\nSüresi dolan '+r.expired+'\nYeni izin gereken '+r.needsApproval:'Kopya reddedildi.';
 show(r?'Teslim için bağlantı gerekiyor.':'Etkin eşleşme ve geçerli çevrimdışı kopya gerekli.');
});
click('connect',()=>{client.reconnect();show('Bağlandı. Teslim kontrolü tamamlandı.')});
click('reset',reset);
reset();
})();
