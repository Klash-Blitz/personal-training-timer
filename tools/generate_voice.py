#!/usr/bin/env python3
"""Generate synthetic English cue recordings offline; no workout data is read."""
import array, base64, json, math, pathlib, shutil, subprocess, tempfile, wave
SYNTH=shutil.which("espeak-ng") or shutil.which("espeak")
if not SYNTH: raise SystemExit("Install espeak-ng or espeak")
words = {str(n): str(n) for n in range(0,21)}
words.update({str(n):str(n) for n in range(30,100,10)})
words.update({x:x for x in ("hundred","thousand","seconds","second","minute","minutes","prepare","work","rest","round","final round","cycle complete","cycle rest","recovery","cooldown","workout complete")})
for n in (5,10,15,20,30,60):
    words[f"{n} seconds"] = "one minute" if n==60 else f"{n} seconds"
words["one minute"]="one minute"
def sample(text, directory):
    p=pathlib.Path(directory)/"clip.wav"
    subprocess.run([SYNTH,"-v","en-us","-s","190","-p","45","-a","100","-w",str(p),text],check=True)
    with wave.open(str(p),"rb") as f:
        assert f.getnchannels()==1 and f.getsampwidth()==2
        rate=f.getframerate(); a=array.array("h",f.readframes(f.getnframes()))
    import sys
    if sys.byteorder!="little": a.byteswap()
    peak=max(abs(x) for x in a)
    assert peak>100
    hits=[i for i,x in enumerate(a) if abs(x)>max(70,peak*.012)]
    lo=max(0,hits[0]-int(rate*.012)); hi=min(len(a),hits[-1]+int(rate*.025))
    a=a[lo:hi]
    target=16000
    out=array.array("h")
    gain=min(3,24000/max(abs(x) for x in a))
    for j in range(int(len(a)*target/rate)):
        pos=j*rate/target; k=int(pos); f=pos-k
        z=a[k]*(1-f)+a[min(k+1,len(a)-1)]*f
        env=min(1,j/80,(int(len(a)*target/rate)-j)/80)
        out.append(max(-30000,min(30000,round(z*gain*env))))
    if sys.byteorder!="little": out.byteswap()
    return base64.b64encode(out.tobytes()).decode("ascii")
with tempfile.TemporaryDirectory() as temp:
    bank={key:sample(value,temp) for key,value in words.items()}
out=pathlib.Path("voice-bank.json")
out.write_text(json.dumps({"version":1,"rate":16000,"voice":"eSpeak en-us synthetic","clips":bank},separators=(",",":")),encoding="utf-8")
assert len(bank)>=40
assert all(len(base64.b64decode(bank[x]))<16000*2 for x in ("1","2","3"))
print(f"Generated {len(bank)} voice clips, {out.stat().st_size} bytes")
