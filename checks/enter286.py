import ctypes as c,os
assert os.environ.get("JARVIS_DUMMY")=="yes" and os.environ['DISPLAY']=='127.0.0.1:92'
x=c.CDLL('libX11.so.6')
xt=c.CDLL('libXtst.so.6')
x.XOpenDisplay.restype=c.c_void_p
d=c.c_void_p(x.XOpenDisplay(None))
assert d
import sys
u,v=map(int,sys.argv[1:3])
assert 0<=u<1364 and 0<=v<1364
if sys.argv[3]=="tab":
 xt.XTestFakeKeyEvent(d,23,1,0);xt.XTestFakeKeyEvent(d,23,0,80);x.XSync(d,0);sys.exit()
if sys.argv[3]=="key":
 xt.XTestFakeKeyEvent(d,36,1,0);xt.XTestFakeKeyEvent(d,36,0,80);x.XSync(d,0);sys.exit()
xt.XTestFakeMotionEvent(d,0,u,v,0)
if sys.argv[3]=='click':
 xt.XTestFakeButtonEvent(d,1,1,100)
 xt.XTestFakeButtonEvent(d,1,0,100)
x.XSync(d,0)
