"""Optional Linux audit of printable simulated keys. No device or display access."""
import ctypes as C
import json
import subprocess
from pathlib import Path
lib=C.CDLL('libxkbcommon.so.0')
P,U,S=C.c_void_p,C.c_uint32,C.c_char_p
class Names(C.Structure):
    _fields_=[(k,S) for k in ('rules','model','layout','variant','options')]
def fn(name,result,*args):
    f=getattr(lib,'xkb_'+name)
    f.restype=result
    f.argtypes=args
    return f
ctx=fn('context_new',P,U)(0)
make=fn('keymap_new_from_names',P,P,C.POINTER(Names),U)
keycode=fn('keymap_key_by_name',U,P,S)
symbols=fn('keymap_key_get_syms_by_level',C.c_int,P,U,U,U,C.POINTER(C.POINTER(U)))
unicode=fn('keysym_to_utf32',U,U)
keys={'Backquote':'TLDE','Minus':'AE11','Equal':'AE12','BracketLeft':'AD11','BracketRight':'AD12',
      'Semicolon':'AC10','Quote':'AC11','Backslash':'BKSL','Comma':'AB08','Period':'AB09','Slash':'AB10',
      'IntlBackslash':'LSGT','Space':'SPCE'}
for row,letters in [('AE','1234567890'),('AD','QWERTYUIOP'),('AC','ASDFGHJKL'),('AB','ZXCVBNM')]:
    for i,c in enumerate(letters,1):
        keys[('Digit' if c.isdigit() else 'Key')+c]=row+str(i).zfill(2)
root=Path(__file__).resolve().parents[1]
failures=[]
for layout,code,variant in [('tr-Q',b'tr',b''),('tr-F',b'tr',b'f'),('en-US',b'us',b'')]:
    km=make(ctx,C.byref(Names(b'evdev',b'pc105',code,variant,b'')),0)
    assert km
    script="""const k=require('./web/keymap.js'),[layout,codes]=JSON.parse(process.argv[1]);
    console.log(JSON.stringify(codes.map(code=>['','Shift','AltGr'].map(m=>k.decode(layout,code,m)))));"""
    data=json.loads(subprocess.check_output(['node','-e',script,json.dumps([layout,list(keys)])],cwd=root))
    count=0
    for (position,key),levels in zip(keys.items(),data):
        for level,sim in enumerate(levels):
            if sim is None:continue
            ptr=C.POINTER(U)()
            num=symbols(km,keycode(km,key.encode()),0,0 if key=='SPCE' else level,C.byref(ptr))
            ref=chr(unicode(ptr[0])) if num==1 else None
            if sim!=ref:failures.append((layout,position,level,sim,ref))
            count+=1
    print(layout,count,'supported position/level combinations compared')
    fn('keymap_unref',None,P)(km)
fn('context_unref',None,P)(ctx)
if failures:raise ValueError(failures)
print('PASS local XKB comparison')
