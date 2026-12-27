// Deliberately narrow ZIP profile. Never write archive paths to a filesystem.
(function(root){
  const maxBytes=5242880, totalLimit=8388608, partLimit=2097152;
  function check(ok,reason='invalid'){if(!ok)throw Error(reason)}
  const decoder=new TextDecoder('utf-8',{fatal:true});
  const table=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function crc(data){
    let n=0xffffffff;
    for(const byte of data)n=table[(n^byte)&255]^(n>>>8);
    return (n^0xffffffff)>>>0;
  }
  const wordParts=/^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:core\.xml|app\.xml|thumbnail\.jpeg)|word\/(?:_rels\/document\.xml\.rels|(?:document|styles|stylesWithEffects|settings|webSettings|fontTable|numbering|theme\/theme1)\.xml)|customXml\/(?:item1\.xml|itemProps1\.xml|_rels\/item1\.xml\.rels))$/;
  const sheetParts=/^(?:\[Content_Types\]\.xml|_rels\/\.rels|docProps\/(?:core|app)\.xml|xl\/(?:_rels\/workbook\.xml\.rels|(?:workbook|styles|sharedStrings|theme\/theme1|worksheets\/sheet[1-9][0-9]{0,4})\.xml))$/;
  async function decode(bytes,signal,allowed,main){
    check(bytes.length>=22&&bytes.length<=maxBytes);
    const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    const u=i=>v.getUint16(i,true),d=i=>v.getUint32(i,true);
    const end=bytes.length-22,count=u(end+10);
    check(d(end)===0x06054b50&&!d(end+4)&&!u(end+20)&&count===u(end+8));
    check(count>0&&count<=48,'limit');
    let pos=d(end+16),total=0;
    const start=pos,parts=new Map();
    check(start+d(end+12)===end);
    for(let i=0;i<count;i++){
      check(pos+46<=end&&d(pos)===0x02014b50&&!u(pos+34));
      const flags=u(pos+8),method=u(pos+10),sum=d(pos+16),compressed=d(pos+20),size=d(pos+24);
      const len=u(pos+28),local=d(pos+42);
      check(!(flags&~0x806)&&(method===0||method===8)&&!u(pos+30)&&!u(pos+32));
      check(size<=partLimit&&(total+=size)<=totalLimit,'limit');
      const name=decoder.decode(bytes.subarray(pos+46,pos+46+len));
      check(allowed.test(name)&&name.length===len&&!parts.has(name),'restricted');
      check(local+30<=start&&d(local)===0x04034b50&&u(local+6)===flags&&u(local+8)===method);
      check(d(local+14)===sum&&d(local+18)===compressed&&d(local+22)===size);
      check(u(local+26)===len&&!u(local+28)&&decoder.decode(bytes.subarray(local+30,local+30+len))===name);
      const offset=local+30+len;
      check(offset+compressed<=start);
      parts.set(name,{name,local,offset,compressed,method,size,sum});
      pos+=46+len;
    }
    check(pos===end);
    for(const key of ['[Content_Types].xml','_rels/.rels',main])check(parts.has(key));
    let cursor=0;
    const files=new Map();
    for(const part of [...parts.values()].sort((a,b)=>a.local-b.local)){
      signal?.throwIfAborted();
      const {name,local,offset,compressed,method,size,sum}=part;
      check(local===cursor);
      cursor=offset+compressed;
      let data=bytes.subarray(offset,cursor);
      if(method===8){
        const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'),{signal}).getReader();
        data=new Uint8Array(size);
        let used=0;
        try{
          for(;;){
            const {done,value}=await reader.read();
            if(done)break;
            check(used+value.length<=size,'limit');
            data.set(value,used);used+=value.length;
          }
          check(used===size);
        }finally{await reader.cancel().catch(()=>{})}
      }
      check(data.length===size&&crc(data)===sum);
      files.set(name,name.endsWith('.jpeg')?null:decoder.decode(data));
    }
    check(cursor===start);
    return files;
  }
  const unpack=(bytes,signal)=>decode(bytes,signal,wordParts,'word/document.xml');
  const unpackXlsx=(bytes,signal)=>decode(bytes,signal,sheetParts,'xl/workbook.xml');
  const api=Object.freeze({unpack,unpackXlsx,maxBytes});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JarvisDocxZip=api;
})(globalThis);
