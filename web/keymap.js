// Physical positions are data only. No keyboard events are emitted.
(function(root){
'use strict';
const positions=[
 ['Backquote',...'1234567890'.split('').map(d=>'Digit'+d),'Minus','Equal'],
 [...'QWERTYUIOP'.split('').map(k=>'Key'+k),'BracketLeft','BracketRight'],
 [...'ASDFGHJKL'.split('').map(k=>'Key'+k),'Semicolon','Quote','Backslash'],
 [...'ZXCVBNM'.split('').map(k=>'Key'+k),'Comma','Period','Slash']
];
const layouts=new Map();
function define(name,plain,shift,alt){
  const map=new Map();
  function add(key,base,upper,third){
    const glyphs=[base,upper,third];
    map.set(key,glyphs);
  }
  positions.forEach((row,i)=>{
    if(plain[i].length!==row.length||shift[i].length!==row.length)throw Error('Invalid row');
    row.forEach((key,j)=>add(key,plain[i][j],shift[i][j],alt[key]));
  });
  add('Space',' ',' ');
  if(name!=='en-US')add('IntlBackslash','<','>','|');
  layouts.set(name,map);
}
const common={KeyQ:'@',Digit3:'#',Digit7:'{',Digit8:'[',Digit9:']',Digit0:'}',Minus:'\\',Equal:'|',BracketRight:'~',Backslash:'\x60'};
define('tr-Q',['"1234567890*-','qwertyuıopğü','asdfghjklşi,','zxcvbnmöç.'],
 ["é!'^+%&/()=?_",'QWERTYUIOPĞÜ','ASDFGHJKLŞİ;','ZXCVBNMÖÇ:'],
 {...common,Digit4:'$',KeyE:'€',KeyT:'₺',KeyA:'â',KeyU:'û',KeyO:'ô'});
define('tr-F',['+1234567890/-','fgğıodrnhpqw','uieaütkmlyşx','jövcçzsb.,'],
 ['*!"^$%&\'()=?_','FGĞIODRNHPQW','UİEAÜTKMLYŞX','JÖVCÇZSB:;'],
 {...common,KeyD:'€',KeyH:'₺',KeyF:'â',KeyA:'û',KeyT:'ô',KeyS:'î'});
define('en-US',['\x601234567890-=','qwertyuiop[]',"asdfghjkl;'\\",'zxcvbnm,./'],
 ['~!@#$%^&*()_+','QWERTYUIOP{}','ASDFGHJKL:"|','ZXCVBNM<>?'],{});
function decode(layout,code,modifier=''){
  if(!['','Shift','AltGr'].includes(modifier))return null;
  return layouts.get(layout)?.get(code)?.[modifier==='Shift'?1:modifier==='AltGr'?2:0]??null;
}
function compile(layout,raw){
  const map=layouts.get(layout);
  if(!map||typeof raw!=='string'||!raw.length||raw.length>512)return null;
  const text=raw.replace(/\r\n?/g,'\n').normalize('NFC');
  if(!text.trim()||text.length>160||text.split('\n').length>6)return null;
  const strokes=[];
  for(const char of text){
    // A line separator is draft content. It has no physical key.
    if(char==='\n'){strokes.push(Object.freeze({code:'LineBreak',modifier:''}));continue}
    let found;
    for(const [code,values] of map){
      const n=values.indexOf(char);
      if(n!==-1){found=Object.freeze({code,modifier:['','Shift','AltGr'][n]});break}
    }
    if(!found)return null;
    strokes.push(found);
  }
  return Object.freeze({layout,text,strokes:Object.freeze(strokes)});
}
const api=Object.freeze({decode,compile});
if(typeof module==='object')module.exports=api;else root.JarvisKeys=api;
})(globalThis);
