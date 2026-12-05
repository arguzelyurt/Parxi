#!/usr/bin/env python3
"""Araca basınca çalan ses (slide.wav): kısa marş + motor çalışması. numpy ve scipy ister."""
import os
import numpy as np, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100
def bp(x,lo,hi): return sosfilt(butter(2,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f): return sosfilt(butter(2,f,fs=SR,output='sos'),x)
def starter(d,rate,whine,rng):
    t=np.arange(int(SR*d))/SR
    comp=0.5-0.5*np.cos(2*np.pi*rate*t)          # her sıkıştırmada yavaşlayan marş
    f=whine*(1-0.18*comp); ph=2*np.pi*np.cumsum(f)/SR
    s=sum(np.sin(h*ph)/h for h in range(1,8))*0.35+bp(rng.standard_normal(len(t)),200,2500)*1.2
    s*=0.25+0.75*comp
    return s*np.clip(t/0.02,0,1)*np.clip((d-t)/0.03,0,1)
def running(d,tpts,rpm,rng,res):
    n=int(SR*d); t=np.arange(n)/SR; f=np.interp(t,tpts,rpm)   # saniyedeki ateşleme
    imp=np.zeros(n); pos=0.0; k=0
    while pos<n:
        i=int(pos); imp[i]=(1.0,0.72,0.9,0.65)[k%4]*(1+0.15*rng.standard_normal())
        pos+=SR/f[i]*(1+0.025*rng.standard_normal()); k+=1
    ti=np.arange(int(SR*0.09))/SR
    ir=sum(a*np.sin(2*np.pi*hz*ti)*np.exp(-ti/tau) for hz,tau,a in res)
    s=fftconvolve(imp,ir)[:n]
    env=lp(np.abs(s),80)
    s=s/np.std(s)+0.35*bp(rng.standard_normal(n),150,1800)/0.3*env/env.max()
    return np.tanh(s*0.8)
def make(name,crank,rate,whine,run,tpts,rpm,res,seed):
    rng=np.random.default_rng(seed)
    a=starter(crank,rate,whine,rng); a/=np.abs(a).max()/0.55
    b=running(run,tpts,rpm,rng,res); b/=np.abs(b).max()
    b*=np.interp(np.arange(len(b))/SR,[0,0.03,run*0.65,run],[0,1,0.65,0])
    x=int(SR*0.05); out=np.zeros(len(a)+len(b)-x); out[:len(a)]+=a; out[len(a)-x:]+=b
    out=lp(sosfilt(butter(2,50,'highpass',fs=SR,output='sos'),out),3500)
    out*=10**(-5/20)/np.abs(out).max()
    with wave.open(name,'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes())
small=[(130,0.022,1.0),(290,0.014,0.8),(620,0.008,0.5),(1250,0.004,0.25)]
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','sounds','sky','slide.wav')
make(out,0.20,11,650,0.60,[0,.2,.6],[60,140,95],small,5)
