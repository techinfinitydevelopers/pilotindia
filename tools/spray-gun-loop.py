import cv2, numpy as np, subprocess, sys
ORDER=[7,10,13,11,19,12,14,9,15,20]
SEG=59          # every clip contributes exactly this many frames (centre cut) -> identical hold time
N=18            # every transition is exactly 18 frames (0.6 s)
K=40; SHUTTER=0.7; W,H=1920,1080
OUT=sys.argv[1]; SRC=sys.argv[2]
def load(n):
    cap=cv2.VideoCapture(f'{SRC}/{n}.mp4'); fr=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        fr.append(f)
    s=(len(fr)-SEG)//2
    return fr[s:s+SEG]
def ease(u):
    u=np.clip(u,0,1)
    return u*u*u*(u*(u*6-15)+10)   # smootherstep: soft start and end, no whip
def whip(A,B,k):
    strip=np.concatenate([A,B],axis=1); acc=np.zeros((H,W,3),np.float32)
    for s in range(K):
        u=(k+0.5+((s+0.5)/K-0.5)*SHUTTER)/N
        x=int(round(float(ease(u))*W)); acc+=strip[:,x:x+W]
    return np.clip(acc/K+0.5,0,255).astype(np.uint8)
ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','slow','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','-an',OUT],stdin=subprocess.PIPE)
cur=load(ORDER[0]); total=0
for i,n in enumerate(ORDER):
    nxt=load(ORDER[(i+1)%len(ORDER)])
    for f in cur[N:SEG-N]: ff.stdin.write(f.tobytes()); total+=1
    for k in range(N): ff.stdin.write(whip(cur[SEG-N+k],nxt[k],k).tobytes()); total+=1
    print(i,n,flush=True); cur=nxt
ff.stdin.close(); ff.wait(); print('total frames',total,round(total/30,2),'s')
