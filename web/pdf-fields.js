// Operate only on decoded rows. Never interpret text as markup or commands.
(function(root,make){
  if(typeof module==='object'&&module.exports)module.exports=make(require('./text-search.js'));
  else root.JarvisPdfFields=make(root.JarvisTextSearch);
})(globalThis,search=>{
  const limits={bytes:5*1024*1024,pages:40,chars:160000};
  function validate(data){
    if(!data.length||data.byteLength>limits.bytes)return false;
    const ascii=part=>new TextDecoder('latin1').decode(part);
    if(!/^%PDF-(1\.[0-7]|2\.0)[\r\n]/.test(ascii(data.subarray(0,12))))return false;
    const trailer=/startxref\s+(\d+)\s+%%EOF\s*$/.exec(ascii(data.slice(-1024)));
    if(!trailer)return false;
    const pos=Number(trailer[1]);
    return pos>0&&pos<data.length&&/^(?:xref\s|\d+\s+\d+\s+obj\b)/.test(ascii(data.subarray(pos,pos+64)));
  }
  function index(pages){
    if(!pages.length||pages.length>limits.pages)throw Error('limit');
    const rows=[],refs=[];
    let size=0;
    pages.forEach((page,i)=>{
      if(!page.trim())throw Error('empty');
      size+=page.length;
      if(size>limits.chars)throw Error('limit');
      for(const line of page.split(/\r\n?|\n/)){rows.push(line);refs.push(i+1)}
    });
    const find=search(rows.join('\n'));
    return q=>{
      const {status,value,lines}=find.answer(q);
      if(!['ok','conflict'].includes(status))return {status};
      const sources=lines.map(n=>({page:refs[n-1],quote:rows[n-1].trim()}));
      if(sources.some(r=>r.quote.length>650||/[\u202a-\u202e\u2066-\u2069\u2028\u2029]/.test(r.quote)))return {status:'unsafe'};
      return {status,value,sources};
    };
  }
  return Object.freeze({validate,index,limits:Object.freeze(limits)});
});
