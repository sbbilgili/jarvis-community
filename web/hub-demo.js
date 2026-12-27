(()=>{
  const host=document.getElementById('hub');
  const embedded=JSON.parse(document.getElementById('bundles').textContent);
  let work=false,dispose;
  function close(){
    dispose?.();dispose=null;
    const again=document.createElement('button');
    again.textContent='Araçları yeniden aç';again.onclick=mount;
    host.replaceChildren(again);
  }
  function mount(){
    dispose?.();host.replaceChildren();
    dispose=JarvisToolHub({host,embedded,profile:work?'İş':'Kişisel',allowed:()=>true,close,
      change(){work=!work;mount()}});
  }
  mount();
})();
