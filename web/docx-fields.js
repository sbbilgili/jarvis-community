(function(root){
  const word='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const rel='http://schemas.openxmlformats.org/package/2006/relationships';
  const type='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
  function check(ok,reason='invalid'){if(!ok)throw Error(reason)}
  function xml(source){
    check(!/<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i.test(source),'restricted');
    check(source.split('<',60001).length<=60000,'limit');
    const doc=new DOMParser().parseFromString(source,'application/xml');
    check(!doc.doctype&&!doc.querySelector('parsererror'));
    return doc.documentElement;
  }
  function inspect(files){
    let main=0,declared=0,body;
    for(const [name,data] of files){
      if(data===null)continue;
      const top=xml(data);
      if(name.endsWith('.rels')){
        check(top.localName==='Relationships'&&top.namespaceURI===rel);
        const ids=new Set();
        for(const edge of top.children){
          const get=k=>edge.getAttribute(k),target=get('Target'),kind=get('Type'),id=get('Id');
          check(edge.localName==='Relationship'&&edge.namespaceURI===rel&&id&&!ids.has(id));
          ids.add(id);
          check((!get('TargetMode')||get('TargetMode')==='Internal')&&target&&
            /^(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(target)&&
            !/(?:hyperlink|vba|oleObject|attachedTemplate|external|activeX|aFChunk)/i.test(kind),'restricted');
          const base=name.split('_rels/')[0];
          const path=target==='../customXml/item1.xml'&&base==='word/'?target.slice(3):base+target;
          check(files.has(path));
          if(name==='_rels/.rels'&&kind==='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument'){
            check(path==='word/document.xml');main++;
          }
        }
      }else if(name==='[Content_Types].xml'){
        check(top.localName==='Types'&&top.namespaceURI==='http://schemas.openxmlformats.org/package/2006/content-types');
        for(const node of top.children){
          const t=node.getAttribute('ContentType');
          check(t&&!/macro|vba|activex|oleobject|javascript/i.test(t),'restricted');
          if(node.getAttribute('PartName')==='/word/document.xml'){
            check(node.localName==='Override'&&t===type);declared++;
          }
        }
      }else if(name==='word/document.xml'){
        check(top.namespaceURI===word&&top.localName==='document'&&top.children.length===1);
        body=top.firstElementChild;
        check(body.namespaceURI===word&&body.localName==='body');
      }
      for(const n of top.getElementsByTagName('*')){
        check(!/^(?:attachedTemplate|object|altChunk|hyperlink|fldSimple|fldChar|instrText|subDoc|control|drawing|pict|vanish|webHidden|del|ins|moveFrom|moveTo|sdt|AlternateContent)$/i.test(n.localName),'restricted');
      }
    }
    check(main===1&&declared===1&&body);
    const rows=[];
    let length=0;
    for(const p of body.children){
      check(p.namespaceURI===word,'restricted');
      if(p.localName==='sectPr')continue;
      check(p.localName==='p','restricted');
      let row='';
      for(const r of p.children){
        check(r.namespaceURI===word,'restricted');
        if(['pPr','proofErr','bookmarkStart','bookmarkEnd'].includes(r.localName))continue;
        check(r.localName==='r','restricted');
        for(const t of r.children){
          check(t.namespaceURI===word,'restricted');
          if(t.localName==='rPr')continue;
          check(t.localName==='t'&&!t.childElementCount,'restricted');
          row+=t.textContent;
        }
      }
      check(!/[\r\n\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(row),'restricted');
      check(rows.length<3000&&(length+=row.length)<=160000,'limit');
      rows.push(row);
    }
    check(rows.some(x=>x.trim()),'empty');
    return rows;
  }
  function index(rows){
    const search=root.JarvisTextSearch(rows.join('\n'));
    return q=>{
      const {status,value,lines}=search.answer(q);
      if(!['ok','conflict'].includes(status))return {status};
      const sources=lines.map(paragraph=>({paragraph,quote:rows[paragraph-1].trim()}));
      return sources.some(s=>s.quote.length>650)?{status:'unsafe'}:{status,value,sources};
    };
  }
  root.JarvisDocxFields=Object.freeze({inspect,index});
})(globalThis);
