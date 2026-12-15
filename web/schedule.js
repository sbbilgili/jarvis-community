/* Convert a bounded calendar phrase into editable fields only. No storage or execution. */
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./commands.js'),require('./work.js'),require('./calendar.js'));
  else root.JarvisSchedule=build(root.JarvisCommands,root.JarvisWork,root.JarvisCalendar);
})(globalThis,(C,W,K)=>{
  'use strict';
  const names=(tr,en)=>new Map([tr,en].flatMap(list=>list.split(' ').map((name,i)=>[name,i+1])));
  const days=names('pazartesi sali carsamba persembe cuma cumartesi pazar',
    'monday tuesday wednesday thursday friday saturday sunday');
  const months=names('ocak subat mart nisan mayis haziran temmuz agustos eylul ekim kasim aralik',
    'january february march april may june july august september october november december');
  const pad=n=>String(n).padStart(2,'0');
  function offset(day,n){
    const result=K.shift(day,n);
    if(!result)throw Error('range');
    return result;
  }
  function clockValue(token,suffix){
    const match=token.match(/^(\d{1,2})(?:[:.](\d{2}))?(?:(am|pm)|'(?:da|de|ta|te))?$/);
    if(!match||(suffix&&(match[3]||token.includes("'"))))throw Error('time');
    let hour=Number(match[1]);
    const minute=Number(match[2]??0),period=match[3]||suffix;
    if(period){
      if(hour<1||hour>12)throw Error('time');
      hour=hour%12+(period==='pm'?12:0);
    }
    if(hour>23||minute>59)throw Error('time');
    return pad(hour)+':'+pad(minute);
  }
  function checkTitle(title){
    const folded=C.titleKey(title);
    if(!folded||title.length>87||!/[\p{L}\p{N}]/u.test(folded))throw Error('title');
    // Unconsumed date/time or range fragments need an explicit correction.
    const terms=folded.split(/[\s,;]+/);
    const connectors=['ve','and','or','veya','ile','for','am','pm','at','through','to','from','on','between'];
    const reserved=['bugun','yarin','tomorrow','today','her','every','saat','until','boyunca','kadar','except','haric'];
    if(/\bfor\s+\S+\s+(?:days?|weeks?|months?)\b/.test(folded))throw Error('duration');
    if(connectors.includes(terms[0])||terms.some(x=>days.has(x)||reserved.includes(x))||
       /^(?:[,;:]|\d{1,2}(?:\s|$))/.test(folded)||
       /\b(?:at\s+\d|\d{1,2}:\d+|\d{1,2}(?:am|pm)\b|\d{4}-\d\d-\d\d|\d{1,2}\.\d{1,2}\.\d{4}|\d+\s+(?:gun|hafta|days?|weeks?)\b)/.test(folded))
      throw Error('ambiguous');
  }
  function span(count,unit){
    const n=Number(count)*(['hafta','week','weeks'].includes(unit)?7:1);
    if(!Number.isInteger(n)||n<1||n>28)throw Error('duration');
    return n;
  }
  function parse(text,today=W.day()){
    if(!C.validDate(today))throw Error('date');
    if(typeof text!=='string'||text.length>240||/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(text))
      throw Error('input');
    // Token offsets point into the original text. Folding "İ" or accents must not
    // change title boundaries, punctuation or capitalization.
    const tokens=Array.from(text.matchAll(/[^\s,]+|,/gu),m=>({word:C.titleKey(m[0]),at:m.index}));
    let pos=0;
    const word=(n=0)=>tokens[pos+n]?.word??'';
    const consume=(...options)=>{
      if(!options.includes(word()))return false;
      pos++;return true;
    };
    if(consume('jarvis'))consume(',');
    let duration;
    if(/^\d+$/.test(word())&&['gun','hafta'].includes(word(1))&&word(2)==='boyunca'){
      duration=span(word(),word(1));pos+=3;
    }else if(consume('for')){
      if(!/^\d+$/.test(word())||!['day','days','week','weeks'].includes(word(1)))throw Error('duration');
      duration=span(word(),word(1));pos+=2;
    }
    let frequency='once',start=today,end,time='';
    const weekdays=[];
    if(consume('her','every')){
      if(consume('gun','day'))frequency='daily';
      else if(consume('ay','month'))frequency='monthly';
      else{
        frequency='weekly';
        if(consume('weekday'))weekdays.push(1,2,3,4,5);
        else if(consume('weekend'))weekdays.push(6,7);
        else if(consume('hafta')){
          if(consume('ici'))weekdays.push(1,2,3,4,5);
          else if(consume('sonu'))weekdays.push(6,7);
          else throw Error('days');
        }else{
          for(;;){
            const day=days.get(word());
            if(!day||weekdays.includes(day))throw Error('days');
            weekdays.push(day);pos++;
            if(word()===','&&(days.has(word(1))||['ve','and'].includes(word(1)))){
              pos++;consume('ve','and');
            }else if(!consume('ve','and'))break;
          }
        }
      }
    }else if(consume('bugun','today'))start=today;
    else if(consume('yarin','tomorrow'))start=offset(today,1);
    else if(days.has(word())){
      const weekday=new Date(today+'T00:00:00Z').getUTCDay()||7;
      start=offset(today,(days.get(word())-weekday+7)%7);
      pos++;
    }else{
      const numeric=word().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if(numeric){start=numeric[3]+'-'+pad(numeric[2])+'-'+pad(numeric[1]);pos++}
      else if(/^\d{1,2}$/.test(word())&&months.has(word(1))&&/^\d{4}$/.test(word(2))){
        start=word(2)+'-'+pad(months.get(word(1)))+'-'+pad(word());pos+=3;
      }else if(/^\d{4}-\d{2}-\d{2}$/.test(word())){start=word();pos++}
      else throw Error('syntax');
      if(!C.validDate(start)||start<today)throw Error('date');
    }
    consume(',');
    const marker=consume('saat','at');
    if(marker||/^\d{1,2}(?:[:.]\d|am|pm)/.test(word())){
      const token=word();pos++;
      const suffix=['am','pm'].includes(word())?word():'';
      time=clockValue(token,suffix);
      if(suffix)pos++;
      consume(',');
    }
    if(!tokens[pos])throw Error('title');
    let title=text.slice(tokens[pos].at).trim();
    // Match only a final instruction, slicing the original so accents and case survive.
    const suffix=title.match(/[.,;]\s*([^\s,.;!?]+\s+[^\s,.;!?]+\s+[^\s,.;!?]+)[.!]?$/u);
    const skipClosed=!!suffix&&['kapali gunleri atla','skip closed days'].includes(C.titleKey(suffix[1]));
    if(skipClosed)title=title.slice(0,suffix.index).trim();
    if(/(?:^|[\s,.;])(?:kapali gunleri atla|skip closed days)(?:$|[\s,.;!?])/.test(C.titleKey(title)))
      throw Error('ambiguous');
    const tail=title.match(/\s+for\s+(\d+)\s+(days?|weeks?)$/i);
    if(tail){
      if(duration)throw Error('duration');
      duration=span(tail[1],tail[2].toLowerCase());
      title=title.slice(0,tail.index).trim();
    }
    if(duration&&['once','monthly'].includes(frequency))throw Error('duration');
    checkTitle(title);
    if(frequency==='once')end=start;
    else if(frequency==='monthly'){
      // End at the close of the third calendar month, including short February.
      const second=K.changeMonth(start,1),third=second&&K.changeMonth(second,1);
      if(!third)throw Error('range');
      end=K.month(third).filter(Boolean).at(-1);
    }else end=offset(start,(duration??(frequency==='weekly'?14:7))-1);
    return Object.freeze({title,start,end,frequency,weekdays:Object.freeze(weekdays),time,
      ...(skipClosed?{skipClosed:true}:{})});
  }
  return Object.freeze({parse});
});
