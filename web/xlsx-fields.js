// Strict read-only OOXML subset. Never evaluate expressions or use cached formula results.
(function(root){
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkg='http://schemas.openxmlformats.org/package/2006/';
  const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  function check(ok,reason='invalid'){if(!ok)throw Error(reason)}
  function address(input){
    if(typeof input!=='string'||input.length>16)return null;
    const match=/^([A-Za-z]{1,3})([1-9][0-9]{0,6})$/.exec(input.trim());
    if(!match||Number(match[2])>1048576)return null;
    const col=match[1].toUpperCase();
    let n=0;
    for(const ch of col)n=n*26+ch.charCodeAt(0)-64;
    return n<=16384?col+match[2]:null;
  }
  const unsafe=/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/;
  const is=(e,key)=>e?.namespaceURI===ns&&e.localName===key;
  function only(parent,key){
    const matches=[...parent.children].filter(e=>is(e,key));
    check(matches.length===1);
    return matches[0];
  }
  function parse(data){
    check(!/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(data),'restricted');
    check(data.split('<',80001).length<=80000,'limit');
    const doc=new DOMParser().parseFromString(data,'application/xml');
    check(!doc.doctype&&!doc.querySelector('parsererror'));
    for(const n of doc.getElementsByTagName('*')){
      if(/^(?:f|formula\d*|definedName|calculatedColumnFormula)$/i.test(n.localName))throw Error('formula');
      if(is(n,'workbookProtection')){
        check(!n.attributes.length&&!n.childNodes.length,'protected');
        continue;
      }
      check(!is(n,'sheetProtection'),'protected');
      check(!/^(?:hyperlink|externalReference|oleObject|control|connection|webPublishItem|ddeLink|AlternateContent|sheetProtection|workbookProtection|mergeCells|extLst)$/i.test(n.localName),'restricted');
      check(!n.hasAttribute('hidden')||/^(?:false|0)$/.test(n.getAttribute('hidden')),'restricted');
    }
    return doc.documentElement;
  }
  function relationships(files,part,base){
    const top=files.get(part),edges=new Map();
    check(top?.namespaceURI===pkg+'relationships'&&top.localName==='Relationships');
    for(const item of top.children){
      const id=item.getAttribute('Id'),target=item.getAttribute('Target'),kind=item.getAttribute('Type');
      check(item.namespaceURI===top.namespaceURI&&item.localName==='Relationship'&&id&&!edges.has(id)&&kind);
      check((!item.hasAttribute('TargetMode')||item.getAttribute('TargetMode')==='Internal')&&target&&
        /^\/?[A-Za-z0-9_./-]+$/.test(target)&&!target.includes('..'),'restricted');
      const path=target.startsWith('/')?target.slice(1):base+target;
      check(files.has(path));
      const valid=base?['worksheet','styles','sharedStrings','theme'].map(t=>rel+'/'+t):
        [rel+'/officeDocument',rel+'/extended-properties',pkg+'relationships/metadata/core-properties'];
      check(valid.includes(kind),'restricted');
      edges.set(id,{path,kind});
    }
    return edges;
  }
  function simpleText(e){
    const text=only(e,'t');
    check(e.childElementCount===1&&!text.childElementCount,'restricted');
    return text.textContent;
  }
  function cellValue(c,strings){
    const kind=c.getAttribute('t')||'n';
    if(c.childElementCount===0){check(kind==='n'||kind==='inlineStr');return ''}
    check(c.childElementCount===1);
    if(kind==='inlineStr')return simpleText(only(c,'is'));
    const v=only(c,'v');
    check(!v.childElementCount);
    const raw=v.textContent;
    if(kind==='s'){
      check(/^(0|[1-9]\d*)$/.test(raw)&&Number(raw)<strings.length);
      return strings[Number(raw)];
    }
    if(kind==='b'){check(/^[01]$/.test(raw));return raw==='1'?'TRUE':'FALSE'}
    check(kind==='n'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(raw)&&Number.isFinite(Number(raw)));
    return raw;
  }
  function inspect(parts){
    const files=new Map();
    for(const [key,data] of parts)files.set(key,parse(data));
    const types=files.get('[Content_Types].xml'),overrides=new Map();
    check(types.namespaceURI===pkg+'content-types'&&types.localName==='Types');
    for(const n of types.children){
      const t=n.getAttribute('ContentType'),path=n.getAttribute('PartName');
      check(t&&!/macro|vba|activex|oleobject|externalLink/i.test(t),'restricted');
      if(path){check(!overrides.has(path)&&n.localName==='Override');overrides.set(path,t)}
    }
    const main=[...relationships(files,'_rels/.rels','').values()].filter(e=>e.kind===rel+'/officeDocument');
    check(main.length===1&&main[0].path==='xl/workbook.xml'&&overrides.get('/xl/workbook.xml')===mime+'sheet.main+xml');
    const edges=relationships(files,'xl/_rels/workbook.xml.rels','xl/');
    const book=files.get('xl/workbook.xml'),pool=files.get('xl/sharedStrings.xml');
    check(is(book,'workbook'));
    const strings=[];
    if(pool){
      check(is(pool,'sst')&&[...edges.values()].some(e=>e.kind===rel+'/sharedStrings'&&e.path==='xl/sharedStrings.xml'));
      for(const si of pool.children){check(is(si,'si'));strings.push(simpleText(si))}
    }
    const sheets=only(book,'sheets'),result=new Map(),seen=new Set(),paths=new Set(),ids=new Set();
    check(sheets.childElementCount>0&&sheets.childElementCount<=16,'limit');
    let count=0,chars=0;
    for(const sheet of sheets.children){
      const name=sheet.getAttribute('name'),sid=sheet.getAttribute('sheetId');
      check(is(sheet,'sheet')&&name?.trim()&&name.length<=31&&!unsafe.test(name)&&!/[\\/?*:\[\]]/.test(name));
      check(!sheet.hasAttribute('state')||sheet.getAttribute('state')==='visible','hidden');
      const key=name.normalize('NFC').toUpperCase();
      check(!seen.has(key)&&sid&&!ids.has(sid));seen.add(key);ids.add(sid);
      const edge=edges.get(sheet.getAttributeNS(rel,'id'));
      check(edge?.kind===rel+'/worksheet'&&!paths.has(edge.path)&&edge.path.startsWith('xl/worksheets/'));
      paths.add(edge.path);
      const page=files.get(edge.path),cells=new Map();
      check(is(page,'worksheet')&&overrides.get('/'+edge.path)===mime+'worksheet+xml');
      let last=0;
      for(const row of only(page,'sheetData').children){
        const no=row.getAttribute('r');
        check(is(row,'row')&&/^[1-9]\d{0,6}$/.test(no)&&Number(no)>last&&Number(no)<=1048576);
        last=Number(no);
        for(const c of row.children){
          const ref=c.getAttribute('r');
          check(is(c,'c')&&ref&&address(ref)===ref&&ref.replace(/^[A-Z]+/,'')===no&&!cells.has(ref));
          const value=cellValue(c,strings);
          check(!unsafe.test(value),'restricted');
          check(++count<=10000&&(chars+=value.length)<=160000,'limit');
          cells.set(ref,value);
        }
      }
      result.set(name,cells);
    }
    check(paths.size===[...files.keys()].filter(k=>k.startsWith('xl/worksheets/')).length);
    check(count>0,'empty');
    return result;
  }
  const api=Object.freeze({address,inspect});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JarvisXlsxFields=api;
})(globalThis);
