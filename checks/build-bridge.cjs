'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const releases={},hashes=new Set();
for(const n of [269,270,271,272,273,274,275,276,277,278,279,280,281,282]){
 const page=read('releases/rc'+n+'.html');
 releases[n]=Buffer.from(page).toString('base64');
 for(const match of page.matchAll(/'sha256-[A-Za-z0-9+/=]+'/g))hashes.add(match[0]);
}
const deps=['chat','commands','spaces','modules','profiles','chat-memory','task-context','transfer','collection','versions','recovery','drafts','persistent','versions-ui'];
const js='const releases='+JSON.stringify(releases)+';\n'+deps.map(d=>read((['persistent','versions','versions-ui'].includes(d)?'bridge282/':'web/')+d+'.js')).join('\n;\n');
const hash=s=>"'sha256-"+crypto.createHash('sha256').update(s).digest('base64')+"'";
const html=read('bridge282/versions.html'),style=html.split('<style>')[1].split('</style>')[0];
const rules="default-src 'none'; connect-src 'none'; frame-src 'self' about:; base-uri 'none'; form-action 'none'; img-src data:; script-src "+hash(js)+' '+[...hashes].join(' ')+'; style-src '+hash(style)+' '+[...hashes].join(' ');
fs.writeFileSync(path.join(__dirname,'../dist/Jarvis-rc300-Kopru.html'),html.replace('<title>','<meta http-equiv="Content-Security-Policy" content="'+rules+'"><title>').replace('</body>',()=>'<script>'+js+'</script></body>'));
