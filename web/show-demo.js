(()=>{
  const el=id=>document.getElementById(id);
  const lists={task:el('tasks'),reminder:el('reminders')};
  let work=false,data;
  const guide=JarvisShowOnly.mount({lists,hint:el('rowGuide'),lang:()=>'tr',
    getData:()=>data,current:()=>!document.hidden,stopOther:()=>{}});
  function draw(){
    guide.clear();
    el('profile').textContent=work?'İş':'Kişisel';
    data={tasks:[{id:1,title:work?'Saha planı':'Kitabı teslim et'},{id:2,title:'Rapor'},{id:3,title:'Rapor'}],
      reminders:[{id:4,title:'Teslim'},{id:5,title:work?'Toplantı':'Alışveriş'}]};
    for(const [kind,list] of Object.entries(lists)){
      list.replaceChildren();
      for(const item of kind==='task'?data.tasks:data.reminders){
        const row=document.createElement('div'),badge=document.createElement('small'),label=document.createElement('span');
        row.className='row';badge.textContent='#'+item.id;label.textContent=item.title;
        row.append(badge,label);list.append(row);guide.bind(row,kind,item,label);
      }
    }
  }
  el('guide').onsubmit=e=>{
    e.preventDefault();
    if(!guide.show(el('text').value))el('rowGuide').textContent='Listeden bir gösterme komutu seç.';
  };
  el('switch').onclick=()=>{work=!work;el('text').value='';draw()};
  el('target').onchange=()=>{guide.clear();el('text').value=el('target').value};
  el('text').oninput=guide.clear;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')guide.clear()});
  document.addEventListener('visibilitychange',guide.clear);
  window.addEventListener('pagehide',guide.clear);
  draw();
})();
