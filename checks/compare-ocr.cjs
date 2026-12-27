const o=require('../web/synthetic-ocr.js'),{spawnSync}=require('node:child_process');
for(const x of [4,48]){
 const s={x,y:4,w:36,h:76,profile:1,revision:1,desktop:1,locked:false,local:true,indicator:true,canStop:true,mask:true,kind:'clean'};
 const {pixels}=o.crop(s),img=Buffer.alloc(400*110,255);
 for(let y=0;y<70;y++)for(let i=0;i<360;i++)if(pixels[Math.floor(y/10)*36+Math.floor(i/10)])img[(20+y)*400+20+i]=0;
 const result=spawnSync('tesseract',['stdin','stdout','-l','eng','--psm','7'],{input:Buffer.concat([Buffer.from('P5\n400 110\n255\n'),img])});
 if(result.error||result.status!==0)throw Error('Optional Tesseract unavailable');const expected=x===4?'RAPOR':'TASLAK',actual=result.stdout.toString().trim();console.log('Offline comparison',expected,actual,expected===actual?'match':'reject');pixels.fill(0);img.fill(0);
}
