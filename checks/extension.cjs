// Validate a local command pack using exactly the panel's parser. No network.
const {readFileSync,statSync}=require('node:fs');
const {join}=require('node:path');
const replies=require('../web/extensions.js');
const path=process.argv[2]||join(__dirname,'../examples/workload.json');
try {
  const stat=statSync(path);
  if(!stat.isFile())throw Error('invalid');
  if(stat.size>replies.maxBytes)throw Error('large');
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path));
  const pack=replies.withPack(raw);
  for(const lang of ['tr','en']){
    for(const item of pack.entries(lang)){
      const sample=pack(item.phrases[0],{lang,open:2,done:1,scheduled:3,due:1});
      console.log(lang.toUpperCase(),item.id,'·',item.phrases[0],'→',sample.join(' / '));
    }
  }
  console.log('OK · '+pack.entries().length);
} catch (err) {
  const known=['large','conflict','placeholder','invalid'];
  console.error('ERROR · '+(known.includes(err.message)?err.message:'invalid')+' · EXTENSIONS.md');
  process.exitCode=1;
}
