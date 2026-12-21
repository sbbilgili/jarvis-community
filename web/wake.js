// Text-only exercise. No persistent state, permissions or command output.
(function(root,detect){
  if(typeof module==='object'&&module.exports)module.exports=detect;
  else root.JarvisWake=detect;
})(globalThis,input=>{
  'use strict';
  if(input?.final!==true||!['tr','en'].includes(input.language))return false;
  const text=input.text;
  if(typeof text!=='string'||text.length>64)return false;
  // Accept Turkish dotted uppercase I without folding arbitrary lookalikes.
  const normalized=text.replace(/I\u0307|İ/g,'I');
  if(/[^A-Za-z ,.?!]/.test(normalized))return false;
  const phrase=normalized.trim().toLowerCase();
  return input.language==='tr'
    ? /^(?:(?:merhaba|hey),? +)?jarvis[.!?]?$/.test(phrase)
    : /^(?:(?:hello|hey),? +)?jarvis[.!?]?$/.test(phrase);
});
