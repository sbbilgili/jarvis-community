/* Optional, bundled text responses. Only use code you trust.
   This is a source extension point. It is not a sandbox or a dynamic loader. */
(function (root, build) {
  const answer=build();
  if (typeof module==='object' && module.exports) module.exports=answer;
  else root.JarvisReply=answer;
})(globalThis, () => {
  const units=[
    {
      id:"count",
      match:/^(kac gorevim kaldi|kalan gorevler|how many tasks are left|tasks left)$/,
      reply:({open,lang})=>lang==='tr' ? [open+' açık görev','Tamamlanmamış görev sayısı'] :
          [open+' open task'+(open===1?'':'s'),'Tasks still to do']
    }
  ];
  function find(text){
    const key=text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
      .replace(/\s+/g,' ').replace(/[.!?]+$/,'').replace(/^(jarvis|carvis)[,:\s]+/,'').trim();
    return units.find(u=>u.match.test(key));
  }
  const reply=(text,counts)=>find(text)?.reply(Object.freeze({...counts}));
  reply.matchId=text=>find(text)?.id;
  return reply;
});
