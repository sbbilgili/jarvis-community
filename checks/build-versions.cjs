'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const lines=[],index=new Map(),releases={},hashes=new Set();
for(const n of [269,270,271,272,273,274,275,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300]){
 const page=read(n===300?'dist/Jarvis-Community-v0.57.0-rc.300-B01-B03-C03.html':'releases/rc'+n+'.html');
 releases[n]=page.split('\n').map(line=>{
  if(!index.has(line)){index.set(line,lines.length);lines.push(line)}
  return index.get(line);
 });
 for(const match of page.matchAll(/'sha256-[A-Za-z0-9+/=]+'/g))hashes.add(match[0]);
}
// Intern shared sequences across release panels, expanding just the selected panel.
const blocks=[],lookup=new Map();
for(const [version,ids] of Object.entries(releases)){
 const refs=[];
 for(let i=0;i<ids.length;i+=32){
  const part=ids.slice(i,i+32),key=part.join(',');
  if(!lookup.has(key)){lookup.set(key,blocks.length);blocks.push(part)}
  refs.push(lookup.get(key));
 }
 releases[version]=refs;
}
const deps=['chat','commands','spaces','modules','profiles','chat-memory','task-context','transfer','collection','versions','recovery','drafts','persistent','versions-ui'];
const js='const releaseData='+JSON.stringify({lines,releases,blocks}).replaceAll('<','\\u003c')+';\n'+deps.map(d=>read('web/'+d+'.js')).join('\n;\n');
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";
const html=read('web/versions.html'),style=html.split('<style>')[1].split('</style>')[0];
const rules="default-src 'none'; connect-src 'none'; frame-src 'self' about:; base-uri 'none'; form-action 'none'; img-src data:; script-src "+hash(js)+' '+[...hashes].join(' ')+'; style-src '+hash(style)+' '+[...hashes].join(' ');
fs.writeFileSync(path.join(__dirname,'../dist/Jarvis-rc300-A03.html'),html.replace('<title>','<meta http-equiv="Content-Security-Policy" content="'+rules+'"><title>').replace('</body>',()=>'<script>'+js+'</script></body>'));
