/* A dependency-free command parser. No network, storage or speech permissions. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JarvisCommands = api;
})(globalThis, () => {
  'use strict';
  // Normalized cardinal forms. Task identifiers also accept Turkish case endings.
  const trUnits = ['','bir','iki','uc','dort','bes','alti','yedi','sekiz','dokuz'];
  const trTens = ['','on','yirmi','otuz','kirk','elli','altmis','yetmis','seksen','doksan'];
  const enUnits = ['','one','two','three','four','five','six','seven','eight','nine',
    'ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
  const enTens = ['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
  const trCase = {
    bir:['biri','birin'], iki:['ikiyi','ikinin'], uc:['ucu','ucun'], dort:['dordu','dordun'],
    bes:['besi','besin'], alti:['altiyi','altinin'], yedi:['yediyi','yedinin'],
    sekiz:['sekizi','sekizin'], dokuz:['dokuzu','dokuzun'], on:['onu','onun'],
    yirmi:['yirmiyi','yirminin'], otuz:['otuzu','otuzun'], kirk:['kirki','kirkin'],
    elli:['elliyi','ellinin'], altmis:['altmisi','altmisin'], yetmis:['yetmisi','yetmisin'],
    seksen:['sekseni','seksenin'], doksan:['doksani','doksanin']
  };
  const numbers = new Map(), accusative = new Map(), genitive = new Map();
  for (let i=1; i<100; i++) {
    const tens = Math.floor(i / 10), ones = i % 10;
    const tr = [trTens[tens],trUnits[ones]].filter(Boolean);
    const en = i<20 ? enUnits[i] : [enTens[tens],enUnits[ones]].filter(Boolean).join(' ');
    numbers.set(en,i);
    numbers.set(en.replace(' ','-'),i);
    numbers.set(tr.join(' '),i);
    const [acc,gen] = trCase[tr.at(-1)];
    const prefix = tr.length===2 ? tr[0]+' ' : '';
    accusative.set(prefix+acc,i);
    genitive.set(prefix+gen,i);
  }
  const norm = s => String(s).normalize('NFD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/ı/g,'i').replace(/[’‘]/g, "'").replace(/\s+/g,' ').trim();
  const clean = text => text.normalize('NFC').trim().replace(/\s+/g,' ')
    .replace(/[?!.]+$/u,'').trim().replace(/^[jc]arv[iİı]s[\s,:]+/iu,'');
  const commandKey = text => typeof text==='string' && text.length<=300 ? norm(clean(text)) : '';
  function num(s) {
    if (!/^\d+$/.test(s)) return numbers.get(s) || 0;
    const n = Number(s);
    return Number.isSafeInteger(n) && n>0 ? n : 0;
  }
  const failure = code => ({kind:'error', code});
  function taskId(value, cases) {
    const s = value.replace(/^#/,'').replace(/\.$/,'');
    const suffix = cases===genitive ? /^(\d+)'?(?:n?in|n?un)$/ : /^(\d+)'?(?:yi|yu|i|u)$/;
    return num(s.replace(suffix, '$1')) || cases?.get(s) || 0;
  }
  // Match without diacritics, but preserve accents, punctuation and case in the title.
  function capture(raw, match, part) {
    const [start, end] = match.indices[part];
    const index = n => {
      let i = 0, units = 0;
      for (const c of raw) {
        if (units >= n) break;
        units += c.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().length;
        i += c.length;
      }
      return i;
    };
    return raw.slice(index(start),index(end)).trim();
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > 300) return failure('input');
    const raw = clean(text), s = norm(raw);
    if (/^(onayla|onayliyorum|evet onayliyorum|bu (ad degisikligini|islemi|gorevi) onayliyorum|confirm|i confirm)$/.test(s)) return {kind:'confirm'};
    if (/^(iptal( et)?|vazgec(tim)?|bu (ad degisikligini|islemi|gorevi) iptal et|cancel|discard)$/.test(s)) return {kind:'cancel'};
    if (/^(saat kac|saat|su an saat kac|time|what time is it)$/.test(s)) return {kind:'time'};
    if (/^(bugun gunlerden ne|bugunun tarihi|bugun ayin kaci|tarih|date|what day is it|today's date)$/.test(s)) return {kind:'date'};
    if (/^(gorevler(im|imi|i)?( goster| listele| oku)?|islerimi goster|(?:(?:show|list)(?: my)? )?tasks|my tasks)$/.test(s)) return {kind:'list'};
    if (/^(yardim|ne yapabilirsin|help|commands)$/.test(s)) return {kind:'help'};
    let m = s.match(/^(?:(?:yeni )?gorev (?:ekle|olustur)|(?:add|create)(?: a)? task)(?:\s*[:,\-]\s*|\s+)(.+)$/d);
    if (m && !/^[:,-]+$/.test(m[1])) return {kind:'add',title:capture(raw,m,1)};
    // Prefer a one-word ID when the first word of a title repeats a command word.
    m = s.match(/^(?:gorev (\S+(?: \S+)??) (?:ad(?:i|ini)|ismini)|(\S+(?: \S+)?) gorev(?:i|in|inin) adini|rename task (\S+(?: \S+)??) to)\s*[:,]?\s+(.+?)(?: (?:olarak )?degistir)?$/d);
    if (m) {
      const id=taskId(m[1]||m[2]||m[3],m[1] ? genitive : undefined);
      if (!id || /(?:^| )degistirme(?:yin)?$/.test(m[4])) return failure('unknown');
      if (/^(?:olarak )?degistir$/.test(m[4])) return failure('title');
      return {kind:'rename',id,title:capture(raw,m,4)};
    }
    m = s.match(/^(?:gorev (\S+(?: \S+)?)|(\S+(?: \S+)?) gorevi) (tamamla|bitir|yeniden ac|geri al|sil)$/);
    if (m) {
      const id = taskId(m[1]||m[2],m[1] ? accusative : undefined);
      const kind = {tamamla:'done',bitir:'done','yeniden ac':'reopen','geri al':'reopen',sil:'remove'}[m[3]];
      return id ? {kind,id} : failure('unknown');
    }
    m = s.match(/^(complete|finish|reopen|delete) task (\S+(?: \S+)?)$/);
    if (m) {
      const id = taskId(m[2]);
      const kind = {complete:'done',finish:'done',reopen:'reopen',delete:'remove'}[m[1]];
      return id ? {kind,id} : failure('unknown');
    }
    m = s.match(/^(?:hatirlat\s*[:,]?\s*|bana |remind me in )?(\d+|[a-z]+(?:[ -][a-z]+)?) (sn|saniye|dk|dakika|saat|seconds?|minutes?|hours?) (?:sonra |to )?(.+?)(?: hatirlat)?$/d);
    if (m && (/^remind me in |^hatirlat| sonra(?: |$)| hatirlat$/.test(s))) {
      if (/^(?:hatirlat|sonra|to)$/.test(m[3])) return failure('title');
      if (/(?:^| )hatirlatma(?:yin)?$/.test(m[3])) return failure('unknown');
      const amount = num(m[1]);
      if (!amount) return failure('duration');
      const factor = /^(sn|saniye|second)/.test(m[2])?1:/^(dk|dakika|minute)/.test(m[2])?60:3600;
      return {kind:'remind',seconds:amount*factor,title:capture(raw,m,3)};
    }
    return failure('unknown');
  }

  // Only accept a single meaning. Never substitute a lower-ranked interpretation.
  function resolveSpeech(choices, matchReply = () => undefined) {
    if (!Array.isArray(choices) || !choices.length ||
        typeof choices[0] !== 'string' || !choices[0].trim()) return failure('no-speech');
    const first = choices[0].trim();
    if (choices.length === 1) return {kind:'accepted',text:first};
    const meaning = text => {
      if (typeof text !== 'string' || !text.trim()) return;
      const command = parse(text);
      if (command.kind !== 'error') return JSON.stringify(command);
      const id = command.code === 'unknown' && matchReply(text);
      return id ? 'reply/'+id : undefined;
    };
    const key = meaning(first);
    if (!key || !choices.every(text => meaning(text) === key)) return failure('ambiguous');
    return {kind:'accepted',text:first};
  }

  function initial() { return {revision:0, nextId:1, tasks:[], reminders:[]}; }
  const validTitle = v => typeof v === 'string' && v.trim().length>0 && v.length<=100 && !/[\u0000-\u001F\u007F]/.test(v);
  const idOk = n => Number.isSafeInteger(n) && n>0;
  // A deadline is a calendar date. Never convert a user's local midnight to UTC.
  function validDate(value){
    if(typeof value!=='string'||!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value))return false;
    const date=new Date(value+'T00:00:00Z');
    return Number.isFinite(date.valueOf())&&date.toISOString().slice(0,10)===value;
  }
  function validWork(w){
    return !!w && typeof w==='object' && !Array.isArray(w) && Object.keys(w).length===3 &&
      ['project','due','started'].every(k=>Object.hasOwn(w,k)) &&
      (w.project===''||(validTitle(w.project)&&w.project.length<=60&&w.project.trim()===w.project&&!!norm(w.project))) &&
      (w.due===''||validDate(w.due)) && typeof w.started==='boolean';
  }
  // Each Work task can point at one other task in this list. Verify long chains
  // without recursion and visit each edge only once, even with a shared suffix.
  const noteLimit=500;
  function validNotes(tasks,notes){
    if(!Array.isArray(notes)||!notes.length||notes.length>tasks.length)return false;
    const ids=new Set(tasks.map(t=>t.id)),edges=new Map();
    for(const row of notes){
      if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).length!==4||
        !['id','text','priority','requires'].every(k=>Object.hasOwn(row,k)))return false;
      const {id,text,priority,requires}=row;
      if(!ids.has(id)||edges.has(id)||(requires!==null&&!ids.has(requires))||
        !['normal','low','high'].includes(priority)||typeof text!=='string'||
        text.length>noteLimit||text!==text.trim()||/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(text)||
        (!text&&priority==='normal'&&requires===null))return false;
      edges.set(id,requires);
    }
    const seen=new Set();
    for(const id of edges.keys()){
      const path=new Set();
      for(let node=id;edges.has(node)&&!seen.has(node);node=edges.get(node)){
        if(path.has(node))return false;
        path.add(node);
      }
      for(const node of path)seen.add(node);
    }
    return true;
  }
  // Checklist items have no independent identity outside their Work task.
  const checklistLimit=30;
  function checklistError(items){
    if(!Array.isArray(items)||!items.length||items.length>checklistLimit)return 'length';
    const names=new Set();
    for(const item of items){
      if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).length!==2||
        !Object.hasOwn(item,'title')||!Object.hasOwn(item,'done')||typeof item.done!=='boolean')return 'invalid';
      const title=item.title;
      if(!validTitle(title)||title.trim()!==title||
        /[\u0080-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(title)||
        !/[^\s\p{Cf}\p{M}]/u.test(title))return 'title';
      const key=norm(title);
      if(names.has(key))return 'duplicate';
      names.add(key);
    }
    return '';
  }
  function validChecklists(tasks,lists){
    if(!Array.isArray(lists)||!lists.length||lists.length>tasks.length)return false;
    const available=new Set(tasks.map(task=>task.id));
    for(const list of lists){
      if(!list||typeof list!=='object'||Array.isArray(list)||Object.keys(list).length!==2||
        !Object.hasOwn(list,'id')||!Object.hasOwn(list,'items')||!available.delete(list.id)||
        checklistError(list.items))return false;
    }
    return true;
  }
  const linked=(state,id)=>!!state.workNotes?.some(n=>n.id===id||n.requires===id)||
    !!state.workChecklists?.some(list=>list.id===id);
  function valid(state) {
    if(!state || !idOk(state.nextId) || !Number.isSafeInteger(state.revision) || state.revision<0 ||
      !Array.isArray(state.tasks) || !Array.isArray(state.reminders)) return false;
    const items = [...state.tasks,...state.reminders];
    return items.every(t=>t && idOk(t.id) && t.id<state.nextId && validTitle(t.title)) &&
      new Set(items.map(t=>t.id)).size===items.length &&
      state.tasks.every(t=>typeof t.done==='boolean' && (!Object.hasOwn(t,'work')||validWork(t.work))) &&
      state.reminders.every(r=>idOk(r.at) && r.at<8640000000000000) &&
      (!Object.hasOwn(state,'workNotes')||validNotes(state.tasks,state.workNotes)) &&
      (!Object.hasOwn(state,'workChecklists')||validChecklists(state.tasks,state.workChecklists));
  }
  // Deleting a parent also discards retained checklist snapshots for that ID.
  function pruneStepHistory(state,removed){
    if(!Array.isArray(state.workStepHistory))return state;
    return {...state,workStepHistory:state.workStepHistory.filter(entry=>!removed.has(entry?.id))};
  }
  // Two-phase changes. A preview never writes to the caller's state.
  function preview(state,cmd) {
    if (!valid(state)) return failure('invalid');
    const {kind,id,seconds} = cmd;
    const title = typeof cmd.title==='string' ? cmd.title.trim() : '';
    const draft = {kind:'draft',action:kind,revision:state.revision};
    if (kind==='clear') return draft;
    if (['add','rename','remind'].includes(kind) && !validTitle(title)) return failure('title');
    if (kind==='remind') {
      if (!idOk(seconds) || seconds>604800) return failure('duration');
      return {...draft,title,seconds};
    }
    if (kind==='dismiss') {
      const rem=state.reminders.find(r=>r.id===id);
      return rem ? {...draft,id,title:rem.title} : failure('missing');
    }
    if (['add','rename'].includes(kind) &&
        state.tasks.some(t=>t.id!==id && norm(t.title)===norm(title))) return failure('duplicate');
    if (kind==='add') return {...draft,title};
    if (!['rename','done','reopen','remove'].includes(kind)) return failure('unknown');
    const task=state.tasks.find(t=>t.id===id);
    if (!task) return failure('missing');
    if (kind==='remove' && linked(state,id)) return failure('linked');
    if (kind==='rename' && title===task.title) return failure('same');
    if ((kind==='done' && task.done) || (kind==='reopen' && !task.done)) return failure('same');
    return {...draft,id,title:kind==='rename'?title:task.title,before:task.title};
  }
  function apply(state,draft,now=Date.now()) {
    if (!valid(state) || !draft || draft.kind!=='draft' || draft.revision!==state.revision) return failure('stale');
    const verified=preview(state,{...draft,kind:draft.action});
    if (verified.kind!=='draft' || draft.before!==verified.before || draft.title!==verified.title) return failure('stale');
    const {action,id,title,seconds}=verified;
    let next={...state,revision:state.revision+1};
    switch(action) {
      case 'add': next.tasks=[...state.tasks,{id:next.nextId++,title,done:false}];break;
      case 'remind': next.reminders=[...state.reminders,{id:next.nextId++,title,at:now+1000*seconds}];break;
      case 'dismiss': next.reminders=state.reminders.filter(r=>r.id!==id);break;
      case 'remove':
        next.tasks=state.tasks.filter(t=>t.id!==id);
        next=pruneStepHistory(next,new Set([id]));
        break;
      case 'rename': next.tasks=state.tasks.map(t=>t.id===id?{...t,title}:t);break;
      case 'done': case 'reopen': next.tasks=state.tasks.map(t=>t.id===id?{...t,done:action==='done'}:t);break;
      case 'clear': next.tasks=[]; next.reminders=[]; delete next.workNotes; delete next.workChecklists; delete next.workStepHistory;break;
    }
    return valid(next)?{kind:'saved',state:next}:failure('invalid');
  }
  return Object.freeze({parse,resolveSpeech,initial,valid,validDate,validWork,validNotes,linked,noteLimit,pruneStepHistory,checklistError,checklistLimit,preview,apply,titleKey:norm,commandKey});
});
