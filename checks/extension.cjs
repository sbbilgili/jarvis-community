// Validate a local command pack using exactly the panel's parser. No network.
const {readFileSync,statSync}=require('node:fs');
const {join}=require('node:path');
const replies=require('../web/extensions.js');
const paths=process.argv.slice(2);
if(!paths.length)paths.push(join(__dirname,'../examples/workload.json'));
function read(path){
  const stat=statSync(path);
  if(!stat.isFile())throw Error('invalid');
  if(stat.size>replies.maxBytes)throw Error('large');
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path));
}
try {
  if(paths.length>replies.maxPacks)throw Error('limit');
  const pack=replies.withPacks(paths.map(read));
  for(const lang of ['tr','en']){
    for(const item of pack.entries(lang)){
      const sample=pack(item.phrases[0],{lang,open:2,done:1,scheduled:3,due:1});
      console.log(lang.toUpperCase(),item.id,'·',item.phrases[0],'→',sample.join(' / '));
    }
  }
  console.log('OK · '+pack.entries().length);
} catch (err) {
  const known=['large','conflict','placeholder','invalid','limit'];
  console.error('ERROR · '+(known.includes(err.message)?err.message:'invalid')+' · EXTENSIONS.md');
  process.exitCode=1;
}
