"""The dive into the orb: air is sucked in, glass sings, then a deep soft thump."""
from syn import *
N=int(1.5*SR); o=np.zeros((2,N)); w=sweep(.82,[(0,260,.05),(.6,1500,.7),(.93,4200,1),(1,5200,0)],.5)*.20; o[:,:w.shape[1]]+=w
t=T(.82); g=(t/.82)**2.4
for r,p in((1,-.4),(1.5,.4),(2.02,-.2),(3.01,.3)): o[:,:len(t)]+=pan(np.sin(TAU*np.cumsum(330*r*(1+1.1*g))/SR)*g*env(len(t),.05,.015),p)*.16/r
z=shing(.8,3000,.08)*.35; o[:,:z.shape[1]]+=z; i=int(.80*SR); t=T(.68); o[:,i:i+len(t)]+=np.tanh(2.2*np.sin(TAU*np.cumsum(42*(1+2.6*np.exp(-t*18)))/SR))*np.exp(-t*5.5)*env(len(t),.002,.2)*.62
o+=wet(o,room(1.8))[:,:N]*.4; write('orb.wav',limit(filt(o,32,'high')/np.abs(o).max(),1.2,.72)*env(N,.004,.25))
