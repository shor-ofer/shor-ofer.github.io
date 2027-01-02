import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
R=44100;N=110*R;o=np.zeros((N,2));g=np.random.default_rng(11)
f=lambda m:440*2**((m-69)/12)
def add(t,s,p=0,v=1):
    i=int(t*R);s=s[:N-i]*v;o[i:i+len(s),0]+=s*np.cos((p+1)*np.pi/4);o[i:i+len(s),1]+=s*np.sin((p+1)*np.pi/4)
T=lambda d:np.arange(int(d*R))/R
def pad(m,d):
    t=T(d+2);e=np.minimum(t/1.5,1)*np.clip((d+2-t)/2.2,0,1)
    return sum(np.sin(2*np.pi*f(m)*k*(1+dt)*t+k)/k**1.8 for k in(1,2,3,4) for dt in(-.002,.002))*e
def bell(m,d=2.2):
    t=T(d);return (np.sin(2*np.pi*f(m)*t+1.2*np.exp(-t*6)*np.sin(2*np.pi*f(m)*3*t))+.3*np.sin(4*np.pi*f(m)*t)*np.exp(-t*3))*np.exp(-t*2.6)*np.minimum(t/.004,1)
ch=[(45,57,60,64,71),(41,53,60,64,69),(48,55,60,64,67),(43,55,59,62,69)]
for b in range(19):
    t0=b*6;c=ch[b%4] if b<17 else ch[2]
    for j,m in enumerate(c):add(t0,pad(m,6),(j-2)*.35,.045 if j else .08)
    for k in range(12):
        t=t0+k*.5
        if t>105 or t<1:continue
        add(t,bell(c[[1,3,4,2,3,1,4,3,2,4,3,2][k]]+12,1.6),.6*np.sin(k*2+b),.05)
def pop(t,m,v=.16):add(t,bell(m,1.6),0,v)
def whoosh(t,d,v,up=True):
    n=g.standard_normal(int(d*R));x=T(d)/d;n=sosfilt(butter(2,[300,2200],'band',fs=R,output='sos'),n);add(t,n*(x**2.5 if up else (1-x)**3),0,v)
for t,m in ((6.4,76),(21.4,72),(37.4,76),(51.4,72),(75.4,76)):
    pop(t,m,.12);pop(t+.12,m+7,.1)
whoosh(14.6,2.4,.16);whoosh(25.6,1.6,.08)
for t in (31.3,32.2):pop(t,79,.14)
whoosh(41.9,1.9,.08);whoosh(46.3,3.4,.1)
for i,t in enumerate((56.2,57.3,58.4,59.5,60.9,62.4,70,71.1,72.1,73.1)):pop(t+.2,[72,74,76,79,81,84][i%6],.13)
t=T(.5);add(65.8,np.sign(np.sin(2*np.pi*(190-60*t)*t))*np.exp(-t*6),0,.1);whoosh(67.3,1.5,.14,False);pop(70.2,88,.12)
whoosh(75.6,3,.1)
for i in range(4):pop(94.2+i*.75,[76,79,81,84][i],.12)
whoosh(96.6,1.5,.14);[pop(98+.1*i,m,.13) for i,m in enumerate((60,67,72,76))];[pop(104.5+.12*i,m,.14) for i,m in enumerate((60,67,72,76,79,84))]
ir=g.standard_normal((int(2.8*R),2))*np.exp(-T(2.8)*2.3)[:,None];ir/=np.sqrt((ir**2).sum(0))
o=o+.33*np.stack([fftconvolve(o[:,i],ir[:,i])[:N] for i in(0,1)],1)
o*=np.minimum(1,np.minimum(np.arange(N)/R/.6,(N-np.arange(N))/R/2.2))[:,None]
wavfile.write('a.wav',R,(np.tanh(o/np.abs(o).max()*1.25)*.8*32767).astype('int16'))
