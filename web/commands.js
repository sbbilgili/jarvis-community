/* A dependency-free command parser. No network, storage or speech permissions. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.JarvisCommands = api;
})(globalThis, () => {
  'use strict';
  const numbers = {
    bir:1, iki:2, uc:3, dort:4, bes:5, alti:6, yedi:7, sekiz:8, dokuz:9,
    on:10, 'on bes':15, yirmi:20, otuz:30, kirk:40, altmis:60,
    one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9,
    ten:10, fifteen:15, twenty:20, thirty:30, sixty:60
  };
  const norm = s => String(s).normalize('NFD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/ı/g,'i').replace(/[’‘]/g, "'").replace(/\s+/g,' ').trim();
  const clean = text => text.normalize('NFC').trim().replace(/\s+/g,' ')
    .replace(/[?!.]+$/u,'').trim().replace(/^[jc]arv[iİı]s[\s,:]+/iu,'');
  const commandKey = text => typeof text==='string' && text.length<=300 ? norm(clean(text)) : '';
  const num = s => Object.hasOwn(numbers, s) ? numbers[s] : /^\d+$/.test(s) ? Number(s) : 0;
  const failure = code => ({kind:'error', code});
  const taskId = s => num(s.replace(/^#/,'').replace(/\.$/,'').replace(/^(\d+)'(?:n?in|n?un|yi|yu|i|u)$/, '$1'));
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
    m = s.match(/^(?:gorev (\S+) (?:ad(?:i|ini)|ismini)|(\S+) gorev(?:i|in|inin) adini|rename task (\S+) to)\s*[:,]?\s+(.+?)(?: (?:olarak )?degistir)?$/d);
    if (m) {
      const id=taskId(m[1]||m[2]||m[3]);
      if (!id || /(?:^| )degistirme(?:yin)?$/.test(m[4])) return failure('unknown');
      if (/^(?:olarak )?degistir$/.test(m[4])) return failure('title');
      return {kind:'rename',id,title:capture(raw,m,4)};
    }
    m = s.match(/^(?:gorev (\S+)(?:'?(?:yi|yu|i|u))?|(\S+) gorevi) (tamamla|bitir|yeniden ac|geri al|sil)$/);
    if (m) return {kind:({tamamla:'done',bitir:'done','yeniden ac':'reopen','geri al':'reopen',sil:'remove'})[m[3]],id:taskId((m[1]||m[2]).replace(/^(\d+)'?(?:yi|yu|i|u)$/, '$1'))};
    m = s.match(/^(complete|finish|reopen|delete) task (\S+)$/);
    if (m) return {kind:({complete:'done',finish:'done',reopen:'reopen',delete:'remove'})[m[1]],id:taskId(m[2])};
    m = s.match(/^(?:hatirlat\s*[:,]?\s*|bana |remind me in )?(\d+|on bes|[a-z]+) (sn|saniye|dk|dakika|saat|seconds?|minutes?|hours?) (?:sonra |to )?(.+?)(?: hatirlat)?$/d);
    if (m && (/^remind me in |^hatirlat| sonra(?: |$)| hatirlat$/.test(s))) {
      if (/^(?:hatirlat|sonra|to)$/.test(m[3])) return failure('title');
      const factor = /^(sn|saniye|second)/.test(m[2])?1:/^(dk|dakika|minute)/.test(m[2])?60:3600;
      return {kind:'remind',seconds:num(m[1])*factor,title:capture(raw,m,3)};
    }
    return failure('unknown');
  }

  function initial() { return {revision:0, nextId:1, tasks:[], reminders:[]}; }
  const validTitle = v => typeof v === 'string' && v.trim().length>0 && v.length<=100 && !/[\u0000-\u001F\u007F]/.test(v);
  const idOk = n => Number.isSafeInteger(n) && n>0;
  function valid(state) {
    if(!state || !idOk(state.nextId) || !Number.isSafeInteger(state.revision) || state.revision<0 ||
      !Array.isArray(state.tasks) || !Array.isArray(state.reminders)) return false;
    const items = [...state.tasks,...state.reminders];
    return items.every(t=>t && idOk(t.id) && t.id<state.nextId && validTitle(t.title)) &&
      new Set(items.map(t=>t.id)).size===items.length &&
      state.tasks.every(t=>typeof t.done==='boolean') &&
      state.reminders.every(r=>idOk(r.at) && r.at<8640000000000000);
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
    if (kind==='rename' && title===task.title) return failure('same');
    if ((kind==='done' && task.done) || (kind==='reopen' && !task.done)) return failure('same');
    return {...draft,id,title:kind==='rename'?title:task.title,before:task.title};
  }
  function apply(state,draft,now=Date.now()) {
    if (!valid(state) || !draft || draft.kind!=='draft' || draft.revision!==state.revision) return failure('stale');
    const verified=preview(state,{...draft,kind:draft.action});
    if (verified.kind!=='draft' || draft.before!==verified.before || draft.title!==verified.title) return failure('stale');
    const {action,id,title,seconds}=verified;
    const next={...state,revision:state.revision+1};
    switch(action) {
      case 'add': next.tasks=[...state.tasks,{id:next.nextId++,title,done:false}];break;
      case 'remind': next.reminders=[...state.reminders,{id:next.nextId++,title,at:now+1000*seconds}];break;
      case 'dismiss': next.reminders=state.reminders.filter(r=>r.id!==id);break;
      case 'remove': next.tasks=state.tasks.filter(t=>t.id!==id);break;
      case 'rename': next.tasks=state.tasks.map(t=>t.id===id?{...t,title}:t);break;
      case 'done': case 'reopen': next.tasks=state.tasks.map(t=>t.id===id?{...t,done:action==='done'}:t);break;
      case 'clear': next.tasks=[]; next.reminders=[];break;
    }
    return valid(next)?{kind:'saved',state:next}:failure('invalid');
  }
  return Object.freeze({parse,initial,valid,preview,apply,titleKey:norm,commandKey});
});
