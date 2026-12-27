(()=>{
  const host=document.getElementById('context');
  let dispose;
  function close(){
    dispose?.();dispose=null;
    host.textContent='Kapalı. Açmak için profil seç.';
  }
  function show(id){
    close();
    const prefix='context-demo.';
    const base=JarvisProfiles.open({getItem:k=>k===JarvisProfiles.key?id+':editor':null},{
      getItem:k=>localStorage.getItem(prefix+k),
      setItem:(k,v)=>localStorage.setItem(prefix+k,v),
      removeItem:k=>localStorage.removeItem(prefix+k)
    });
    const session={...base,storage:{...base.storage,keyFor:key=>prefix+base.storage.keyFor(key)}};
    const data={tasks:[{id:1,title:id==='personal'?'Kitabı teslim et':'Ölçüm raporunu hazırla'}],
      workNotes:[{id:1,text:id==='personal'?'Kütüphane':'Arazi notlarını kontrol et'}],
      reminders:[{title:'Teslim',at:new Date(2027,4,12,10,30).getTime()}]};
    dispose=JarvisTaskContextPanel({host,session,lang:'tr',read:()=>data,close});
  }
  for(const id of ['personal','work'])document.getElementById(id).onclick=()=>show(id);
  window.addEventListener('storage',e=>{if(e.key?.startsWith('context-demo.'))close()});
  close();
})();
