// Match literal, non-overlapping text. Report offsets in the original UTF-16 string.
(function(root,build){
  if(typeof module==='object'&&module.exports)module.exports=build;
  else root.JarvisTextSearch=build;
})(globalThis,source=>{
  'use strict';
  const fold=typeof Intl.Segmenter==='function'
    ? s=>s.normalize('NFC').toLocaleLowerCase('tr')
    : s=>s.replace(/İ/g,'i').replace(/I/g,'ı').toLowerCase();
  const text=fold(source);
  let offsets=null;
  // A decomposed character such as I + combining dot can shrink during folding.
  if(text.length!==source.length){
    offsets=new Map([[0,0]]);
    let pos=0;
    const segments=new Intl.Segmenter('tr',{granularity:'grapheme'});
    for(const {segment,index} of segments.segment(source)){
      pos+=fold(segment).length;
      offsets.set(pos,index+segment.length);
    }
  }
  // Index the original source once. CRLF is one break regardless of layout.
  const starts=[0];
  for(const match of source.matchAll(/\r\n|[\r\n]/g))starts.push(match.index+match[0].length);
  const find=query=>{
    const hits=[];
    if(typeof query!=='string'||!query.trim())return hits;
    const key=fold(query);
    for(let i=text.indexOf(key);i!==-1;i=text.indexOf(key,i+key.length)){
      const end=i+key.length;
      if(!offsets)hits.push([i,end]);
      else if(offsets.has(i)&&offsets.has(end))hits.push([offsets.get(i),offsets.get(end)]);
    }
    return hits;
  };
  // Count once on the original text. Internal apostrophes keep Turkish suffixes attached.
  const word=/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu;
  let words=0;
  while(word.test(source))words++;
  find.stats=Object.freeze({lines:source.length?starts.length:0,words});
  find.lineAt=offset=>{
    if(!Number.isInteger(offset)||offset<0||offset>=source.length)return null;
    let lo=0,hi=starts.length;
    while(lo<hi){
      const mid=Math.floor((lo+hi)/2);
      if(starts[mid]<=offset)lo=mid+1;
      else hi=mid;
    }
    return lo;
  };
  const row=line=>source.slice(starts[line-1],starts[line]).replace(/\r\n?$|\n$/,'');
  find.rowAt=offset=>{
    const line=find.lineAt(offset);
    return line===null?'':row(line);
  };
  find.contextAt=offset=>{
    const active=find.lineAt(offset);
    if(active===null)return '';
    const rows=[];
    for(let line=Math.max(1,active-1);line<=Math.min(starts.length,active+1);line++){
      rows.push((line===active?'› ':'  ')+line+'  │ '+row(line));
    }
    return rows.join('\n');
  };
  return find;
});
