/* Guided practice shares the parser and the two-phase editor. Each run lives in memory. */
(function (root,build){
  if(typeof module==='object' && module.exports)module.exports=build(require('./commands.js'),require('./extensions.js'));
  else root.JarvisPilot=build(root.JarvisCommands,root.JarvisReply);
})(globalThis,(C,replies)=>{
  'use strict';
  const version='0.57.0-rc.249';
  const stages=[
    {action:'add',tr:'Görev ekle Sunum provası',en:'Add task Presentation rehearsal'},
    {action:'rename',tr:'Görev 1 adını Son prova olarak değiştir',en:'Rename task 1 to Final rehearsal'},
    {action:'done',tr:'Görev 1 tamamla',en:'Complete task 1'},
    {action:'summary',tr:'Görev özeti',en:'Task summary'}
  ];
  const reasons=['unclear','recognition','display','suggestion','other'];
  function create(){
    let state=C.initial(),draft=null,index=0,status='ready',lang='tr';
    function view(){
      const task=state.tasks[0],complete=index===stages.length;
      const done=state.tasks.filter(x=>x.done).length;
      return {
        version,lang,index,status,complete,stage:stages[index]?.action||'finished',
        phrase:stages[index]?.[lang]||'',task:task?{...task}:null,draft:draft?{...draft}:null,
        summary:complete?replies(stages[3][lang],{lang,open:state.tasks.length-done,done}):null
      };
    }
    function submit(value){
      if(draft || index===stages.length)return view();
      const cmd=C.parse(value),wanted=stages[index].action;
      if(wanted==='summary' && replies.matchId(value)==='summary' && state.tasks.length===1 && state.tasks[0].done){
        index++;status='finished';
      }else if(cmd.kind!==wanted){
        status='wrong-command';
      }else{
        const next=C.preview(state,cmd);
        if(next.kind==='draft'){
          draft=next;status='preview';
        }else{
          status=next.code==='same'?'same':next.code==='missing'?'missing':'invalid';
        }
      }
      return view();
    }
    function confirm(){
      if(!draft)return view();
      const result=C.apply(state,draft);
      draft=null;
      if(result.kind==='saved'){
        state=result.state;
        index++;status='saved';
      }else status='invalid';
      return view();
    }
    function cancel(){
      if(draft){draft=null;status='cancelled'}
      return view();
    }
    function language(next){
      if(next==='tr'||next==='en')lang=next;
      return view();
    }
    function reset(){
      state=C.initial();draft=null;index=0;status='ready';return view();
    }
    function report(reason){
      // Explicit allowlist. No typed text, task names, storage contents or device IDs.
      const topic=reasons.includes(reason)?reason:'other';
      return [
        'Jarvis Community '+version+' · guided demo',
        'Language = '+lang.toUpperCase(),
        'Completed steps = '+index+'/'+stages.length,
        'Stage = '+(stages[index]?.action||'finished'),
        'Status = '+status,
        'Topic = '+topic
      ].join('\n');
    }
    return Object.freeze({view,submit,confirm,cancel,language,reset,report});
  }
  return Object.freeze({create,version});
});
