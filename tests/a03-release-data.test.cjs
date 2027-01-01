const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8');
// The generated panels are excluded from source control.
const {execFileSync}=require('node:child_process');
for(const build of ['build-pilot.mjs','build-versions.cjs','build-bridge.cjs']){
 execFileSync(process.execPath,[path.resolve(__dirname,'../checks',build)],{cwd:path.resolve(__dirname,'..')});
}
const html=read('dist/Jarvis-rc300-A03.html');
const raw=html.split('const releaseData=')[1].split(';\n')[0];
const {lines,releases,blocks}=JSON.parse(raw);
test('A03 release dictionary contains no raw markup',()=>a.ok(!raw.includes('<')));
test('A03 dictionary entries are unique',()=>a.equal(new Set(lines).size,lines.length));
for(let n=269;n<=300;n++)test('A03 exact embedded panel '+n,()=>{
 const panel=releases[n].flatMap(b=>blocks[b]).map(i=>{a.ok(Number.isInteger(i)&&i>=0&&i<lines.length);return lines[i]}).join('\n');
 a.equal(panel,read(n===300?'dist/Jarvis-Community-v0.57.0-rc.300-B01-B03-C03.html':'releases/rc'+n+'.html'));
});
