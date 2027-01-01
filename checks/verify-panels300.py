from pathlib import Path
import zipfile, json,hashlib,base64
root=Path('.')
def extract(folder,n):
 html=(folder/f'dist/Jarvis-rc{n}-A03.html').read_text()
 script=html.split('<script>const releaseData=',1)[1].rsplit('</script>',1)[0]
 data=json.loads(script.split(';\n',1)[0])
 sha=base64.b64encode(hashlib.sha256(('const releaseData='+script).encode()).digest()).decode()
 assert "'sha256-"+sha+"'" in html.split('<script>const releaseData=',1)[0]
 assert len(data['releases'])==n-268
 for v,seq in data['releases'].items():
  path=folder/(f'releases/rc{v}.html' if int(v)!=300 else 'dist/Jarvis-Community-v0.57.0-rc.300-B01-B03-C03.html')
  assert '\n'.join(data['lines'][j] for i in seq for j in data['blocks'][i])==path.read_text()
 print('PASS',n,len(data['releases']),sha)
extract(root,299)
extract(root,300)
