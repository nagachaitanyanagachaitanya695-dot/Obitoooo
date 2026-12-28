"""Every instrument on its own track, balanced here."""
from syn import *
Z=np.load('tracks.npz'); kicks,L,b=Z['kicks'],float(Z['L']),float(Z['b']); B={k[2:]:Z[k].astype(np.float64) for k in Z.files if k.startswith('t_')}
G=dict(pad=1.7,choir=1.9,koto=.95,taiko=.85,flute=1.05,fx=1.2,snare=3.0,hat=3.0,drone=.6,bass=.62,kick=.95)
n=int(round(L*SR)); ir=room(3.2); small=room(1.1); ring=lambda x: (lambda y: (y.__setitem__((slice(None),slice(0,x.shape[1]-n)),y[:,:x.shape[1]-n]+x[:,n:]) or y))(x[:,:n].copy())   # what rings on after the end is heard at the start
pump=np.ones(n); s=int(.26*SR); shape=1-.42*np.exp(-np.arange(s)/(.075*SR))
for q in kicks: i=int(q*SR); e=min(n,i+s); pump[i:e]=np.minimum(pump[i:e],shape[:e-i])
send=dict(pad=.18,choir=.35,koto=.34,taiko=.20,flute=.45,fx=.35,snare=.0,hat=.0,drone=0,bass=0,kick=0); out=np.zeros((2,n)); rms={}
for k,x in B.items():
    x=x*G[k]; y=ring(x)
    if send[k]: z=filt(x,220,'high'); y=y+ring(wet(np.pad(z,((0,0),(0,4*SR))),ir)[:,:n+min(n,14*SR)])*send[k]
    if k=='snare': y=y+ring(wet(np.pad(x,((0,0),(0,2*SR))),small)[:,:n+13*SR])*.28
    if k in('koto','flute'):   # an echo in time with the beat
        for r,(g,sw) in enumerate(((.22,1),(.10,-1))): y=y+np.roll(filt(y[::sw],2600),int((r+1)*.75*b*SR),1)*g*(.9 if k=='koto' else .6)
    if k in('pad','choir','drone','flute','koto'): y=y*(pump if k!='koto' else pump**.45)
    if k in('pad','choir'): y=filt(y,150,'high')
    if k=='bass': y=filt(np.tanh(y*1.9)*.62,3200)+filt(np.tanh(y*4),[160,1400],'band')*.16   # overtones, so a phone's small speaker lets you hear the bass line
    rms[k]=round(20*np.log10(np.sqrt((y**2).mean())+1e-9),1); out+=y
low=filt(out,120); out=out-low+low.mean(0); out=filt(np.concatenate([out[:,-SR:],out],1),28,'high')[:,SR:]; out/=np.percentile(np.abs(out),99.9); np.save('beat.npy',out); print(rms)
out=limit(np.concatenate([out[:,-SR:],out,out[:,:SR]],1),.86,.9)   # one second more on both sides: the player jumps inside it, unheard
write('beat.wav',out); print('loop',round(L,4),'s | jump at the seam',np.abs(out[:,SR+n]-out[:,SR]).max().round(5))
F=np.abs(np.fft.rfft(out[0]))**2; fr=np.fft.rfftfreq(out.shape[1],1/SR); tot=F.sum(); print({f'{lo}-{hi}':round(10*np.log10(F[(fr>=lo)&(fr<hi)].sum()/tot),1) for lo,hi in((25,60),(60,120),(120,250),(250,500),(500,1000),(1000,2000),(2000,4000),(4000,8000),(8000,16000))})
