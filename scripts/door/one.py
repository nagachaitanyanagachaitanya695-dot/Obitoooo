import json
F=[[5,8,5],[80,98,55],[84,98,55],[86,95,55]]
def pose(tap=0,**k):      # tap: the finger bends a little and stretches again
    d=dict(f=[[5+16*tap,8+13*tap,5+7*tap]]+F[1:],t=[22,27,36],ts=2,tw=-42,v=[214,0,20],z=.23,c=[.02,-.004,-.035]); d.update(k); return d
