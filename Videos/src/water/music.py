import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
R=44100;N=72*R;o=np.zeros((N,2));g=np.random.default_rng(4)
f=lambda m:440*2**((m-69)/12)
def add(t,s,p=0,v=1):
    i=int(t*R);s=s[:N-i]*v;o[i:i+len(s),0]+=s*np.cos((p+1)*np.pi/4);o[i:i+len(s),1]+=s*np.sin((p+1)*np.pi/4)
T=lambda d:np.arange(int(d*R))/R
def pad(m,d):
    t=T(d+2);e=np.minimum(t/1.5,1)*np.clip((d+2-t)/2.2,0,1)
    return sum(np.sin(2*np.pi*f(m)*k*(1+dt)*t+k)/k**1.8 for k in(1,2,3,4) for dt in(-.002,.002))*e
def bell(m,d=2.2):
    t=T(d);return (np.sin(2*np.pi*f(m)*t+1.2*np.exp(-t*6)*np.sin(2*np.pi*f(m)*3*t))+.3*np.sin(4*np.pi*f(m)*t)*np.exp(-t*3))*np.exp(-t*2.6)*np.minimum(t/.004,1)
ch=[(50,57,62,66,69),(47,54,62,66,69),(43,55,59,62,69),(45,57,61,64,69)]
for b in range(12):
    t0=b*6;c=ch[b%4]
    if b==11:c=ch[0]
    for j,m in enumerate(c):add(t0,pad(m,6),(j-2)*.35,.045 if j else .08)
    if b in(6,):dens=0
    for k in range(8):
        t=t0+k*.75
        if 37.8<t<41.5 or t>67.5 or t<1:continue
        add(t,bell(c[[1,3,2,4,3,2,4,3][k]]+12),.6*np.sin(k*2+b),.06)
def pop(t,m,v=.16):add(t,bell(m,1.6),0,v)
def whoosh(t,d,v,up=True):
    n=g.standard_normal(int(d*R));x=T(d)/d;n=sosfilt(butter(2,[300,2200],'band',fs=R,output='sos'),n);add(t,n*(x**2.5 if up else (1-x)**3),0,v)
for i in range(6):pop(13.8+i*.22,74+[0,2,4,7,9,12][i],.07)
pop(6.8,74,.1);pop(12.6,62,.12);whoosh(24,2.5,.12);[pop(26.55+.06*i,m,.14) for i,m in enumerate((62,69,74,78))]
for t in np.arange(38.5,39.6,.045):add(t,g.standard_normal(600)*np.exp(-np.arange(600)/90),g.uniform(-.6,.6),.1*g.random())
whoosh(38.2,1.2,.25);t=T(3);add(39.42,np.sin(2*np.pi*(45*t+14*(1-np.exp(-t*9))))*np.exp(-t*2.2),0,.55);whoosh(39.42,2.4,.3,False)
[pop(42.2+.08*i,m,.13) for i,m in enumerate((62,66,69,74))];pop(49.4,69);pop(52.3,66);whoosh(61,3.2,.1)
t=T(.35);add(66.6,np.sin(2*np.pi*(500*t+1500*t*t))*np.exp(-t*13),0,.4);add(66.85,np.sin(2*np.pi*(800*t+2000*t*t))*np.exp(-t*18),.3,.2)
[pop(67.1+.12*i,m,.15) for i,m in enumerate((62,69,74,78,81))]
ir=g.standard_normal((int(2.8*R),2))*np.exp(-T(2.8)*2.3)[:,None];ir/=np.sqrt((ir**2).sum(0))
o=o+.33*np.stack([fftconvolve(o[:,i],ir[:,i])[:N] for i in(0,1)],1)
o*=np.minimum(1,np.minimum(np.arange(N)/R/.6,(N-np.arange(N))/R/2.2))[:,None]
wavfile.write('a.wav',R,(np.tanh(o/np.abs(o).max()*1.25)*.8*32767).astype('int16'))
