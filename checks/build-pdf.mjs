import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const bytes=path=>readFile(new URL('../'+path,import.meta.url));
const text=async path=>(await bytes(path)).toString().replace(/\r\n?/g,'\n');
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'";
export async function buildPdf(){
  const dir='vendor/pdfjs/';
  const [lib,worker]=await Promise.all(['pdf.min.mjs','pdf.worker.min.mjs'].map(n=>bytes(dir+n)));
  if(createHash('sha256').update(lib).digest('hex')!=='0d29c4871eff0b72f3896825f2673ddf7dfbccf815a7095a5d14f5aa68fab0e5'||
     createHash('sha256').update(worker).digest('hex')!=='7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179')throw Error('PDF.js integrity');
  const css=await text('web/document.css')+'\n'+await text('web/pdf-panel.css');
  const scripts=await Promise.all(['text-search','pdf-fields','pdf-panel'].map(n=>text('web/'+n+'.js')));
  const mod=lib.toString().replace(/\r\n?/g,'\n');
  if([mod,...scripts].some(s=>/<\/script/i.test(s)))throw Error('embedded script');
  const policy="default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; worker-src blob:; style-src "+hash(css)+'; script-src '+[mod,...scripts].map(hash).join(' ');
  const licenses=['LICENSE',dir+'README.md',dir+'LICENSE',dir+'core-js-LICENSE'];
  const notice=(await Promise.all(licenses.map(text))).join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;');
  return (await text('web/pdf-panel.html')).replace('</head>',()=>'<meta http-equiv="Content-Security-Policy" content="'+policy+'"><style>'+css+'</style></head>')
    .replace('id="licenses">',()=>'id="licenses">'+notice)
    .replace('</body>',()=>'<script type="application/octet-stream" id="workerData">'+Buffer.from(worker.toString().replaceAll('import.meta.url','self.location.href').replace(/export{WorkerMessageHandler};$/,'')).toString('base64')+'</script><script type="module">'+mod+'</script>'+scripts.map(s=>'<script>'+s+'</script>').join('')+'</body>');
}
