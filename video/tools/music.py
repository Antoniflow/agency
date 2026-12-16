# Builds an original soundtrack from Apple Loops (GarageBand content, royalty-free for your own video soundtracks).
# 100 bpm, E. One bar = 2.4 s. The arrangement follows the video's sections (bars). No drums: pad, bells, bass and a
# synth line carry the cuts, the calm register of a research lab rather than a club.
import numpy as np, subprocess, sys
SR=48000; BAR=2.4; NB=19
A="/Library/Audio/Apple Loops/Apple/07 Chillwave/"
def load(name):
    raw=subprocess.run(['ffmpeg','-v','error','-i',A+name+'.caf','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.float32).reshape(-1,2).copy()
L={k:load(v) for k,v in {
 'pad':'Ghost Harmonics Synth','bass':'Chill Melody Bass 01','bass2':'Chill Melody Bass 02',
 'syn':'Chill Melody Synth 01','syn2':'Chill Melody Synth 02','bell':'Cosmic Bell Layers 01','bell2':'Cosmic Bell Layers 02',
 'gtr':'Chill Melody Guitar Chords'}.items()}
total=int((NB*BAR+0.5)*SR)
mix=np.zeros((total,2),np.float32)
def place(k,b0,b1,gain=1.0,fin=0.0,fout=0.0):
    x=L[k]; n=len(x); s0=int(b0*BAR*SR); s1=int(b1*BAR*SR)
    # every loop is phase-locked to one grid anchored on the drop (bar 5), so layers that enter later stay on the
    # same chord as the ones already playing
    ph=(s0-int(5*BAR*SR))%n
    seg=np.tile(x,(int(np.ceil((s1-s0+ph)/n))+1,1))[ph:ph+s1-s0]*gain
    env=np.ones(len(seg),np.float32)
    if fin: m=int(fin*SR); env[:m]=np.linspace(0,1,m)**2
    if fout: m=int(fout*SR); env[-m:]=np.linspace(1,0,m)**2
    mix[s0:s1]+=seg*env[:,None]
# the film's cuts, in bars (src/timeline.ts): ladder 1.5, queue 5.25, autonomy 8, guard 12.75, end card 16.5 to 19.
# Layers enter on the cut that opens their section.
place('pad',0,12.75,0.85,fin=0.6)
place('bell2',0,1.5,0.45,fin=0.3,fout=0.1)        # the questions piling up: pad and bells
place('bass',1.5,8,0.75)                          # the answer lands with the bass
place('syn',1.5,8,0.6,fin=0.2)
place('bell',5.25,8,0.35,fin=0.4)                 # one queue: one more layer
place('bass',8,12.75,0.75)                        # the learning: a second line
place('syn2',8,12.75,0.6)
place('bell',8,12.75,0.4)
place('pad',12.75,16.5,0.9)                       # the guard: sparser, held
place('bass2',12.75,16.5,0.6)
place('bell2',16.5,19,0.6,fout=2.0)               # end card, rings out
place('pad',16.5,19,0.9,fout=2.5)
place('gtr',16.5,19,0.4,fout=2.0)
peak=np.abs(mix).max(); mix=mix/peak*0.89
out=sys.argv[1]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-c:a','pcm_s16le',out],input=mix.astype(np.float32).tobytes())
print(out, round(len(mix)/SR,1),'s')
