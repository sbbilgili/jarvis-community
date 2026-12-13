/* Exact phrases and text templates. A JSON pack can only format numerical counts. */
(function (root, build) {
  if (typeof module==='object' && module.exports) module.exports=build(require('./commands.js'));
  else root.JarvisReply=build(root.JarvisCommands);
})(globalThis, C => {
  'use strict';
  const maxBytes=65536;
  const keys=['open','done','total','percent','due','scheduled','reminders'];
  const reserved=['confirm','cancel','add','done','reopen','remove','remind','rename','dismiss',
    'clear','time','date','list','help','error','count','summary'];
  const defaults=new Map([
    ['kaç görevim kaldı','count'],['kalan görevler','count'],
    ['how many tasks are left','count'],['tasks left','count'],
    ['görev özeti','summary'],['görev özetimi göster','summary'],
    ['task summary','summary'],['show my progress','summary']
  ].map(([phrase,id])=>[C.commandKey(phrase),id]));
  const count=n=>Number.isSafeInteger(n) && n>=0?n:0;
  function numbers(input){
    const open=count(input.open),done=count(input.done),total=open+done;
    const due=count(input.due),scheduled=count(input.scheduled);
    return {open,done,total,percent:total?Math.round(100*done/total):0,due,scheduled,reminders:due+scheduled};
  }
  function requireValid(condition,code='invalid'){
    if(!condition)throw Error(code);
  }
  function schema(obj,fields){
    requireValid(obj && typeof obj==='object' && !Array.isArray(obj) &&
      Object.keys(obj).length===fields.length && fields.every(k=>Object.hasOwn(obj,k)));
  }
  function text(s,max){
    requireValid(typeof s==='string' && s.trim() && s.length<=max &&
      !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s));
  }
  function template(s,max){
    text(s,max);
    const rest=s.replace(/\{([a-z]+)\}/g,(_,name)=>{
      requireValid(keys.includes(name),'placeholder');
      return '';
    });
    requireValid(!/[{}]/.test(rest),'placeholder');
  }
  function fill(s,counts){
    return s.replace(/\{([a-z]+)\}/g,(_,name)=>String(counts[name]));
  }
  function compile(commands){
    const phrases=new Map(defaults),byId=new Map();
    for(const entry of commands){
      schema(entry,['id','tr','en']);
      const id=entry.id;
      requireValid(typeof id==='string' && /^[a-z][a-z0-9-]{0,39}$/.test(id));
      requireValid(!reserved.includes(id) && !byId.has(id),'conflict');
      for(const lang of ['tr','en']){
        const part=entry[lang];
        schema(part,['phrases','title','detail']);
        template(part.title,80);template(part.detail,240);
        requireValid(Array.isArray(part.phrases) && part.phrases.length>=1 && part.phrases.length<=6);
        for(const phrase of part.phrases){
          text(phrase,80);
          const key=C.commandKey(phrase);
          requireValid(/[\p{L}\p{N}]/u.test(key));
          requireValid(!phrases.has(key) && C.parse(phrase).code==='unknown','conflict');
          phrases.set(key,id);
        }
      }
      byId.set(id,entry);
    }
    function matchId(value){return phrases.get(C.commandKey(value))}
    function reply(value,input={}){
      const id=matchId(value);
      if(!id)return;
      const lang=input.lang==='en'?'en':'tr',tr=lang==='tr';
      const stats=numbers(input);
      const {open,done,total,percent}=stats;
      if(id==='count')return tr ? [open+' açık görev','Tamamlanmamış görev sayısı'] :
        [open+' open task'+(open===1?'':'s'),'Tasks still to do'];
      if(id==='summary')return tr ? [done+' / '+total+' tamamlandı',open+' açık görev · %'+percent+' ilerleme'] :
        [done+' of '+total+' complete','Open tasks · '+open+' · Progress '+percent+'%'];
      const part=byId.get(id)[lang];
      return [fill(part.title,stats),fill(part.detail,stats)];
    }
    // Only custom commands are listed. Expose copies, never the internal registry.
    function entries(lang='tr'){
      return commands.map(entry=>{
        const {phrases,title,detail}=entry[lang==='en'?'en':'tr'];
        return {id:entry.id,phrases:[...phrases],title,detail};
      });
    }
    return Object.freeze(Object.assign(reply,{entries,matchId,withPack,readFile,maxBytes}));
  }
  function withPack(raw){
    requireValid(typeof raw==='string');
    requireValid(raw.length<=maxBytes && new TextEncoder().encode(raw).length<=maxBytes,'large');
    let pack;
    try {pack=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw Error('invalid')}
    schema(pack,['format','version','commands']);
    requireValid(pack.format==='jarvis-community-replies' && pack.version===1);
    requireValid(Array.isArray(pack.commands) && pack.commands.length>0 && pack.commands.length<=12);
    return compile(pack.commands);
  }
  async function readFile(file){
    requireValid(file && file.size>0);
    requireValid(file.size<=maxBytes,'large');
    let text;
    try {text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
    catch{throw Error('invalid')}
    return withPack(text);
  }
  return compile([]);
});
