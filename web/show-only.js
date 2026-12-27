// Typed panel guidance only. Title text is data, never an action or a DOM selector.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build();
  else root.JarvisShowOnly=build();
})(globalThis,()=>{
  'use strict';
  const fold=s=>s.normalize('NFC').trim().toLocaleLowerCase('tr').replace(/ +/g,' ');
  function parse(raw){
    if(typeof raw!=='string')return null;
    let s=raw.trim().replace(/^jarvis[ ,:]+/i,'');
    const prefix=/^(?:(?:yalnızca|yalnizca|sadece)\s+g[öo]ster|show only|just show)(?:\s*:\s*|\s+|$)/iu;
    const suffix=/\s+(?:yalnızca |yalnizca |sadece )?g[öo]ster[.!?]*$/iu;
    // An explicit add command may have a title ending in “göster”.
    if(/^(?:g[öo]rev|hat[ıi]rlat[ıi]c[ıi])\s+ekle(?:\s|$)/iu.test(s))return null;
    if(prefix.test(s))s=s.replace(prefix,'');
    else if(/^(?:yalnızca|yalnizca|sadece)\s+/iu.test(s)&&suffix.test(s))s=s.replace(/^[^ ]+ +/u,'').replace(suffix,'');
    else if(/^(?:g[öo]rev|hat[ıi]rlat[ıi]c[ıi])\s+/iu.test(s)&&suffix.test(s))s=s.replace(suffix,'');
    else if(/^show (?:task|reminder) /i.test(s))s=s.slice(5);
    else return null;
    if(raw.length>300||/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(raw))return {};
    const match=/^(g[öo]rev|hat[ıi]rlat[ıi]c[ıi]|task|reminder)(?:\s*:\s*|\s+)(.+)$/iu.exec(s);
    if(!match)return {};
    const kind=/^(g|t)/i.test(match[1])?'task':'reminder';
    const term=match[2].trim();
    const n=/^#?([1-9]\d*)(?:['’](?:i|ı|u|ü|yi|yı|yu|yü))?$/.exec(term);
    if(n)return Number.isSafeInteger(+n[1])?{kind,id:+n[1]}:{};
    if(!term||/^[#\d]/.test(term))return {};
    return {kind,title:fold(term)};
  }
  function resolve(request,data){
    if(!request?.kind)return {status:'invalid'};
    const items=request.kind==='task'?data.tasks:data.reminders;
    const matches=items.filter(item=>request.id?item.id===request.id:fold(item.title)===request.title);
    if(matches.length!==1)return {status:matches.length?'ambiguous':'missing'};
    return {status:'ok',kind:request.kind,id:matches[0].id};
  }
  function mount({getData,current,lang,hint,lists,stopOther}){
    const bindings=new WeakMap();
    let active=null;
    function bind(row,kind,record,title){
      bindings.set(row,{kind,record,title});
    }
    function clear(){
      if(!active)return false;
      const old=active;active=null;
      clearTimeout(old.timer);clearInterval(old.poll);old.observer?.disconnect();
      if(old.row){
        delete old.row.dataset.showOnly;
        for(const list of Object.values(lists)){
          for(const copy of list.querySelectorAll('[data-show-only]'))delete copy.dataset.showOnly;
        }
      }
      hint.textContent='';return true;
    }
    function locate(match){
      if(document.hidden||!current())return null;
      const list=lists[match.kind];
      const items=match.kind==='task'?getData().tasks:getData().reminders;
      if(items.length!==list.children.length)return null;
      const candidates=[...list.children].filter(row=>{
        const ref=bindings.get(row);
        return ref?.kind===match.kind&&ref.record.id===match.id;
      });
      if(candidates.length!==1)return null;
      const row=candidates[0],ref=bindings.get(row);
      if(!items.includes(ref.record)||!row.isConnected||row.closest('[hidden],[inert],[aria-hidden="true"]')||
         !row.getClientRects().length||getComputedStyle(row).visibility!=='visible'||
         !row.contains(ref.title)||ref.title.lastChild?.textContent!==ref.record.title)return null;
      return row;
    }
    function show(raw){
      const request=parse(raw);
      clear();
      if(request===null)return false;
      stopOther();
      const tr=lang()==='tr';
      const unavailable=tr?'Hedef görünmüyor veya görünüm değişti. İşaretleme durdu.':'Target unavailable or view changed. Guide stopped.';
      const result=current()&&!document.hidden?resolve(request,getData()):{status:'stale'};
      const row=result.status==='ok'?locate(result):null;
      const job=active={row};
      job.timer=setTimeout(()=>{if(active===job)clear()},12000);
      if(!row){
        hint.textContent=result.status==='ambiguous'?(tr?'Birden fazla eşleşme var. Tür ve numara belirt.':'Multiple matches. Specify type and number.'):
          result.status==='invalid'?(tr?'Tek hedef belirt. Örnek · Yalnızca göster görev #1':'Specify one target. Example · Show only task #1'):unavailable;
        return true;
      }
      const task=result.kind==='task';
      hint.textContent=(tr?(task?'Görev':'Hatırlatıcı'):(task?'Task':'Reminder'))+' #'+result.id+
        (tr?' işaretlendi. Değişiklik yapılmadı. Esc ile kapat.':' highlighted. Nothing changed. Esc to dismiss.');
      const bounds=row.getBoundingClientRect(),area=lists[result.kind].getBoundingClientRect();
      if(bounds.bottom<=Math.max(0,area.top))hint.textContent+=tr?' Hedef yukarıda.':' Target above.';
      else if(bounds.top>=Math.min(innerHeight,area.bottom))hint.textContent+=tr?' Hedef aşağıda.':' Target below.';
      row.dataset.showOnly='true';
      const stop=()=>{if(active===job)clear()};
      job.observer=new MutationObserver(stop);
      for(const list of Object.values(lists))job.observer.observe(list,{childList:true,subtree:true,characterData:true,attributes:true,
        attributeFilter:['class','hidden','aria-hidden','inert','style']});
      job.poll=setInterval(()=>{if(active===job&&locate(result)!==row)stop()},300);
      return true;
    }
    return Object.freeze({bind,show,clear});
  }
  return Object.freeze({parse,resolve,mount});
});
