"""Light maps for direction A: what the sun through one window does to a white desk. Multiplied over desk, paper and computer."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W,H=1600,1000
rng=np.random.default_rng(60)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def box(x,a,b,s): return smooth(a-s,a+s,x)*(1-smooth(b-s,b+s,x))
def window(cx,cy,ang,shear,w,h,cols=2,rows=3,bar=.05,soft=(.02,.06)):
    t=np.deg2rad(ang); X,Y=xx-cx,yy-cy; px=np.cos(t)*X+np.sin(t)*Y; py=-np.sin(t)*X+np.cos(t)*Y
    u=(px+shear*py)/w; v=py/h; s=soft[0]+(soft[1]-soft[0])*np.clip(v/rows,0,1)
    mu=sum(box(u,i+bar,i+1-bar,s) for i in range(cols)); mv=sum(box(v,i+bar,i+1-bar,s*w/h) for i in range(rows))
    return np.clip(mu*mv,0,1)
def leaf(d,x,y,l,wd,a,f):
    n=18; t=np.linspace(0,1,n); half=wd*np.sin(np.pi*t**.85)*.5
    pts=[(l*k,h) for k,h in zip(t,half)]+[(l*k,-h) for k,h in zip(t[::-1],half[::-1])]
    c,s=np.cos(a),np.sin(a); d.polygon([(x+c*p-s*q,y+s*p+c*q) for p,q in pts],fill=f)
def plant(x,y,scale,sway=0,blur=9,seed=5):
    r=np.random.default_rng(seed); im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im)
    for a0,length,bend in ((-2.25,560,.55),(-1.85,640,.25),(-1.45,520,-.35),(-2.65,430,.5)):
        a=a0; px,py=x,y; n=13
        for i in range(n):
            st=length*scale/n; a+=bend/n+sway/n; qx,qy=px+np.cos(a)*st,py+np.sin(a)*st; d.line((px,py,qx,qy),fill=255,width=max(2,int(4*scale)))
            if i>1:
                for side in(-1,1): leaf(d,qx,qy,(62+r.uniform(-12,16))*scale,(21+r.uniform(-4,5))*scale,a+side*(.75+r.uniform(-.18,.18)),255)
            px,py=qx,qy
        leaf(d,px,py,64*scale,20*scale,a,255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(blur*scale)),np.float32)/255
def save(name,mask,sun,shade,glow=0,vig=.16):
    r=((xx/W-.5)**2+(yy/H-.5)**2)*2; m=mask[...,None]; sun,shade=np.array(sun),np.array(shade)
    img=shade*(1-m)+sun*m; img=img*(1-vig*r[...,None])
    if glow: g=np.exp(-(((xx-W*.12)/(W*.7))**2+((yy-H*.05)/(H*.8))**2))[...,None]; img=img+g*glow*np.array([1,.86,.74])*(1-m)
    img=np.clip(img+rng.normal(0,.0035,img.shape),0,1); Image.fromarray((img*255+.5).astype(np.uint8)).save(f"{name}.webp",quality=88,method=6)
# afternoon: high sun, compact panes
P=plant(150,760,1.15,seed=5,blur=8)
m=window(210,-150,14,.30,520,400)*(1-.82*P)
save("light-day",m,(1.0,.965,.885),(.70,.765,.935))
# last light: low sun, long warm panes further right
P=plant(250,980,1.5,seed=5,blur=9)
m=window(360,-130,27,.55,640,520,soft=(.05,.12))*(1-.78*P)
save("light-low",m,(1.0,.81,.60),(.69,.675,.90),vig=.11)
# dusk: the sun has gone
moon=np.exp(-(((xx-W*.40)/(W*.30))**2+((yy-H*.52)/(H*.34))**2))
save("light-dusk",moon,(.56,.64,.95),(.285,.345,.60),vig=.36)
# next morning: pale light from the other side
P=plant(1500,820,1.0,seed=9,blur=10)[:, :]
m=window(1450,-160,-16,-.34,-500,420)*1.0
m=np.clip(window(620,-190,-15,-.30,520,430),0,1)*(1-.7*P)
save("light-morning",m,(1.0,.955,.93),(.77,.81,.93))
W,H=900,1800
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
P=plant(60,1050,1.0,seed=5,blur=8); m=window(330,-160,14,.30,430,410,rows=4)*(1-.82*P); save("tall-day",m,(1.0,.965,.885),(.70,.765,.935))
P=plant(120,1250,1.25,seed=5,blur=9); m=window(420,-160,24,.5,560,470,rows=4,soft=(.05,.11))*(1-.78*P); save("tall-low",m,(1.0,.81,.60),(.69,.675,.90),vig=.08)
moon=np.exp(-(((xx-W*.5)/(W*.62))**2+((yy-H*.27)/(H*.2))**2)); save("tall-dusk",moon,(.56,.64,.95),(.285,.345,.60),vig=.36)
P=plant(840,900,.95,seed=9,blur=9); m=window(330,-150,-15,-.30,430,410,rows=4)*(1-.7*P); save("tall-morning",m,(1.0,.955,.93),(.77,.81,.93))
W,H=1600,1000
import os
for n in("light-day","light-low","light-dusk","light-morning","tall-day","tall-low","tall-dusk","tall-morning"): print(n,os.path.getsize(n+".webp")//1024,"KB")
# paper and desk grain, made in frequency space so that it repeats without a seam
def seamless(n,parts,seed):
    r=np.random.default_rng(seed); k=np.hypot(*np.meshgrid(np.fft.fftfreq(n),np.fft.fftfreq(n)))*n; out=np.zeros((n,n))
    for lo,hi,a in parts:
        f=np.fft.fft2(r.normal(0,1,(n,n))); f[(k<lo)|(k>hi)]=0; g=np.real(np.fft.ifft2(f)); out+=a*g/g.std()
    return out
g=seamless(512,((60,256,.008),(14,60,.006),(2,9,.004)),3); Image.fromarray(np.clip((.988+g)*255,0,255).astype(np.uint8)).save("paper.webp",quality=82)
g=seamless(640,((90,320,.012),(20,90,.007),(1,6,.006)),4); Image.fromarray(np.clip((.985+g)*255,0,255).astype(np.uint8)).save("desk.webp",quality=82)
# torn edges: a mask 1600 px long; white = paper
def edge(name,seed,h=22):
    r=np.random.default_rng(seed); n=1600; e=np.zeros(n)
    for s,a in((110,5.5),(31,3.4),(9,2.0),(3,1.1)):
        k=n//s+2; v=r.uniform(-1,1,k); v[-1]=v[0]; e+=a*np.interp(np.arange(n),np.linspace(0,n,k),v)
    e=h*.5+e; im=np.zeros((h*2,n*1),np.uint8); Y=np.arange(h*2)[:,None]/2; a=np.clip((e[None]-Y)*1.6+.5,0,1); im=(a*255).astype(np.uint8)
    o=np.zeros(im.shape+(4,),np.uint8); o[...,:3]=255; o[...,3]=im; Image.fromarray(o).save(name+".webp",lossless=True)
edge("edge",11); edge("edge2",23)
