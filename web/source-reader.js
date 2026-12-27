// Text only. No module resolution, parsing as markup, or execution of file content.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build(require('./document-reader.js'));
  else root.JarvisSourceReader=build(root.JarvisDocumentReader);
})(globalThis,createReader=>{
  const controls=/[\p{Cf}\u0080-\u009f\u2028\u2029]/u;
  const types=new Set(['','text/plain','application/javascript','text/javascript','application/x-javascript',
    'text/x-python','text/x-python-script','application/x-python-code','text/typescript','application/typescript','video/mp2t']);
  // Reject the entire file before indexing, including multi-line or split assignments.
  // Heuristic guard, not a general secret detector.
  function sensitive(text){
    const plain=text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').replaceAll('ı','i');
    const compact=plain.replace(/[^a-z0-9]/g,'');
    return /password|passwd|passphrase|parola|sifre|gizlianahtar|erisimanahtari|apikey|accesskey|privatekey|secret|token|bearer|authorization|credential|connectionstring|databaseurl|sessionid|cookie|clientkey|sshkey|recoverycode|kurtarmakodu/.test(compact)||
      /\b(?:pwd|key|pin|auth|pass|dsn)\b["']?\s*[:=]|:\/\/[^\s/]+@|\b(?:gh[pousr]_|github_pat_|sk-|akia|asia|xox[baprs]-|aiza|eyj)[a-z0-9_-]{6,}|[a-z0-9_+/-]{32,}|[\w.+-]{1,64}@[\w.-]{1,255}\.[a-z]{2,}/i.test(plain);
  }
  function valid(file){
    return !!file&&!file.webkitRelativePath&&typeof file.name==='string'&&file.name.length<=120&&
      /^[\p{L}\p{N}_-][\p{L}\p{N}_ .-]*\.(?:py|js|mjs|cjs|ts|jsx|tsx)$/iu.test(file.name)&&
      !file.name.includes('..')&&!/(?:^|\.)env\./i.test(file.name)&&!sensitive(file.name)&&
      Number.isInteger(file.size)&&file.size>0&&file.size<=65536&&typeof file.type==='string'&&types.has(file.type.toLowerCase());
  }
  function makeLookup(rows){
    return query=>{
      if(typeof query!=='string'||query.length>80)return {status:'invalid'};
      const term=query.trim();
      const range=/^([1-9]\d{0,4})(?:\s*-\s*([1-9]\d{0,4}))?$/.exec(term);
      const hits=[];
      if(range){
        const first=Number(range[1]),last=Number(range[2]||first);
        if(last<first||last-first>=5||last>rows.length)return {status:'invalid'};
        for(let i=first;i<=last;i++)hits.push(i);
      }else{
        if(!/^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(term))return {status:'invalid'};
        for(let i=0;i<rows.length;i++){
          if(rows[i].split(/[^\p{L}\p{N}_$]+/u).includes(term))hits.push(i+1);
        }
      }
      if(!hits.length)return {status:'missing'};
      if(hits.slice(0,5).some(n=>rows[n-1].length>500))return {status:'long'};
      return {status:'ok',count:hits.length,sources:hits.slice(0,5).map(line=>({line,quote:rows[line-1]}))};
    };
  }
  function create(clock){
    const reader=createReader(clock);
    let generation=0;
    function cancel(){generation++;reader.cancel()}
    async function open(file,read){
      cancel();
      const id=generation;
      if(!valid(file)||typeof read!=='function')return {status:'invalid'};
      // Only after source metadata validation, use the same bounded UTF-8 transport as TXT.
      const result=await reader.open([{kind:'file',name:'source.txt',type:'text/plain',size:file.size,read}]);
      if(id!==generation)return {status:'cancelled'};
      if(result.status!=='ok')return result;
      if(controls.test(result.text)||sensitive(result.text))return {status:'blocked'};
      const rows=result.text.split(/\r\n?|\n/);
      if(rows.at(-1)==='')rows.pop();
      if(rows.length>5000)return {status:'large'};
      return {status:'ok',lines:rows.length,lookup:makeLookup(rows)};
    }
    return Object.freeze({open,cancel});
  }
  return Object.freeze({create,valid});
});
