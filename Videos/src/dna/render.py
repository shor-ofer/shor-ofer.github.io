import sys,base64,subprocess,os
from playwright.sync_api import sync_playwright
mode=sys.argv[1];ts=[float(v) for v in sys.argv[2].split(',')]
def shot(p,t):return base64.b64decode(p.evaluate("t=>{draw(t);return c.toDataURL('image/jpeg',.93).slice(23)}",t))
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--allow-file-access-from-files']);p=b.new_page(viewport={'width':1920,'height':1080});p.on('pageerror',lambda e:print(e))
    p.goto('file://'+os.path.abspath('page.html')+(os.environ.get('LG') and '#it' or ''))
    p.evaluate("Promise.all(['500 20px R','800 20px R'].flatMap(f=>[document.fonts.load(f,'א'),document.fonts.load(f,'H')]))")
    if mode=='s':
        for i,t in enumerate(ts):open(f's{i:02d}.jpg','wb').write(shot(p,t))
    else:
        out=sys.argv[3];a,e=int(ts[0]*30),int(ts[1]*30)
        f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-crf','21','-preset','veryfast','-threads','1','tmp_'+out],stdin=subprocess.PIPE)
        for n in range(a,e):f.stdin.write(shot(p,n/30))
        f.stdin.close();assert f.wait()==0;os.rename('tmp_'+out,out)
