set -e
../door/env/bin/python film.py poster > /dev/null
D=/home/user/obitoooo/public/door/3; mkdir -p $D
C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv"; IN="-f rawvideo -pix_fmt rgb24 -s 1120x1424 -r 30 -i -"; V="scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"
(cat raw000 raw038 raw076 raw113 | ffmpeg -v error -y $IN -vf $V $C -c:v libx264 -preset slow -tune animation -profile:v high -level:v 4.0 -refs 4 -bf 3 -crf 19 -maxrate 5M -bufsize 8M -movflags +faststart -an $D/boy.mp4) &
(cat raw000 raw038 raw076 raw113 | ffmpeg -v error -y $IN -vf $V $C -c:v libvpx-vp9 -b:v 0 -crf 30 -row-mt 1 -tile-columns 2 -threads 4 -deadline good -cpu-used 3 -an $D/boy.webm) & wait
../door/env/bin/python - <<'PY'
from PIL import Image; import os
D='/home/user/obitoooo/public/door/3/'; i=Image.open('poster.png').convert('RGB'); print(i.size)
for w,q in((800,62),(1120,60),(1600,58)): i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(f'{D}boy-{w}.avif',quality=q,speed=3)
i.resize((1120,1424),Image.LANCZOS).save(D+'boy-1120.webp',quality=86,method=6)
b=Image.open('../eye/base.png'); b.resize((480,480),Image.LANCZOS).save(D+'eye.webp',quality=86,method=6); s=Image.open('../eye/shine.png'); s.resize((360,360),Image.LANCZOS).save(D+'shine.webp',quality=80,method=6)
for f in sorted(os.listdir(D)): print(f,os.path.getsize(D+f)//1024,'KB')
PY
ffmpeg -v error -y -i $D/boy.mp4 -vf "select='not(mod(n,19))',scale=420:-1,tile=4x2" -frames:v 1 sheet.png
../door/env/bin/python - <<'PY'
import numpy as np
S=1120*1424*3; f=lambda p,n: np.fromfile(p,np.uint8,S,offset=n*S).astype(int); a,b,c=f('raw000',0),f('raw113',36),f('raw113',35); print('step at the seam',round(np.abs(a-b).mean(),3),'| normal step',round(np.abs(b-c).mean(),3))
PY
echo packed
