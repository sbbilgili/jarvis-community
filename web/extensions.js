/* Optional, bundled text responses. Only use code you trust.
   This is a source extension point. It is not a sandbox or a dynamic loader. */
(function (root, build) {
  const answer=build();
  if (typeof module==='object' && module.exports) module.exports=answer;
  else root.JarvisReply=answer;
})(globalThis, () => {
  const units=[
    {
      match:/^(kac gorevim kaldi|kalan gorevler|how many tasks are left|tasks left)$/,
      reply:({open,lang})=>lang==='tr' ? [open+' açık görev','Tamamlanmamış görev sayısı'] :
          [open+' open task'+(open===1?'':'s'),'Tasks still to do']
    }
  ];
  return (text,counts)=>{
    const key=text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
      .replace(/[.!?]+$/,'').replace(/^(jarvis|carvis)[,:\s]+/,'').trim();
    return units.find(u=>u.match.test(key))?.reply(Object.freeze({...counts}));
  };
});
