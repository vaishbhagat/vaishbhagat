"""Turns a photo into the animated ASCII hero.  python build_portrait.py photo out_dir"""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
F = "C:/Windows/Fonts/"
W, H, CW, CH = 1040, 560, 6, 9   # glyphs are drawn at 2x, then halved
BG = (13, 9, 11)
im = cv2.cvtColor(np.array(Image.open(src).convert("RGB")), cv2.COLOR_RGB2BGR)
# ---- cut the subject out of the patterned curtain
m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8)
cv2.ellipse(m, (455, 960), (225, 365), 0, 0, 360, cv2.GC_PR_FGD, -1)
cv2.fillPoly(m, [np.array([[90,1600],[110,1250],[165,1030],[270,970],[640,1000],[760,1130],[830,1600]])], cv2.GC_PR_FGD)
cv2.ellipse(m, (430, 860), (125, 175), -8, 0, 360, cv2.GC_FGD, -1)
cv2.fillPoly(m, [np.array([[150,1600],[190,1150],[330,1080],[640,1090],[730,1200],[780,1600]])], cv2.GC_FGD)
cv2.fillPoly(m, [np.array([[300,760],[380,660],[480,640],[570,700],[610,850],[660,1050],[690,1200],[560,1200],[560,800],[420,700]])], cv2.GC_FGD)
cv2.fillPoly(m, [np.array([[560,600],[600,730],[628,850],[900,850],[900,600]])], cv2.GC_BGD)
cv2.grabCut(im, m, None, np.zeros((1,65)), np.zeros((1,65)), 6, cv2.GC_INIT_WITH_MASK)
a = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(a)
a = np.where(lab == 1 + st[1:, 4].argmax(), 255, 0).astype(np.uint8)
a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((7,7))), (7,7), 0)
# ---- crop, tone, sample to the character grid
X0, Y0, S = 128, 600, 640
crop, al = im[Y0:Y0+S, X0:X0+S], a[Y0:Y0+S, X0:X0+S]
g = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
g = cv2.addWeighted(g, 1.9, cv2.GaussianBlur(g, (0,0), 6), -.9, 0)
dark = np.clip((95-cv2.GaussianBlur(g,(0,0),2).astype(float))/70, 0, 1)
hair = cv2.createCLAHE(9, (7,7)).apply(cv2.GaussianBlur(cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY),(0,0),1.6)).astype(float)
g = (g*(1-dark) + dark*np.maximum(g, hair*.62)).astype(np.uint8)
cols, rows = 186, 124
rz = lambda q: cv2.resize(q, (cols, rows), interpolation=cv2.INTER_AREA)
L, A, C = rz(g)/255., rz(al)/255., rz(crop)[..., ::-1].astype(float)
L = .55*L + .45*rz(cv2.erode(g, np.ones((5,5))))/255.   # keeps glasses and brows crisp
L = np.clip((L-.07)/.64, 0, 1)**1.1
hsv = cv2.cvtColor(rz(crop), cv2.COLOR_BGR2HSV)
red = ((hsv[...,0] < 6) | (hsv[...,0] > 168)) & (hsv[...,1] > 165) & (np.arange(rows)[:,None] > 70)
ivory, crim = np.array([255,232,212.]), np.array([240,52,84.])
col = np.where(red[..., None], crim, ivory)
L = np.where(red, np.maximum(L, .42), np.maximum(L, .12))
ramp = " .:-=+*coaO0#%@"
font = ImageFont.truetype(F+"consolab.ttf", 11)
f = lambda n, s: ImageFont.truetype(F+n, s)
rng = np.random.default_rng(7)
PW = cols*CW//2
PX = W-PW-4
def portrait(t, shimmer=0.):
    """t 0..1 = how far the scan line has travelled down"""
    img = Image.new("RGB", (cols*CW, rows*CH+4), BG); d = ImageDraw.Draw(img)
    for r in range(rows):
        k = (t*(rows+14) - r)/14
        if k <= 0: continue
        for c in range(cols):
            if A[r,c] < .45: continue
            v = L[r,c]
            if k < 1 and rng.random() > k: ch, b = "01"[rng.integers(2)], .35
            else:
                ch = ramp[min(len(ramp)-1, int(v*(len(ramp)-1)+.5))]
                b = .42+1.3*v + .22*np.exp(-((c+r*.6-shimmer)/7)**2)
            d.text((c*CW, r*CH), ch, font=font, fill=tuple(int(x) for x in np.clip(col[r,c]*b, 0, 255)))
    return img.resize((PW, (rows*CH+4)//2), Image.LANCZOS)
CR, CO, SG, IV, MU = (240,52,84), (240,160,84), (150,200,186), (255,240,228), (168,146,140)
def frame(t, sh, box, typed, cur):
    im = Image.new("RGB", (W,H), BG); d = ImageDraw.Draw(im)
    for x in range(20, W, 26):
        for y in range(20, H, 26): d.point((x,y), fill=(52,36,40))
    im.paste(portrait(t, sh), (PX, 0)) if t > 0 else None
    d = ImageDraw.Draw(im)
    if 0 < t < 1:
        y = int(t*H); d.line((PX,y,W-8,y), fill=CR, width=2)
    if box > 0:
        x0,y0,x1,y1 = PX+100, 10, PX+430, 384; k = int(40*box)
        for (x,y,sx,sy) in ((x0,y0,1,1),(x1,y0,-1,1),(x0,y1,1,-1),(x1,y1,-1,-1)):
            d.line((x,y,x+sx*k,y), fill=CO, width=3); d.line((x,y,x,y+sy*k), fill=CO, width=3)
        if box >= 1:
            d.rectangle((x1-134,y1+8,x1+1,y1+32), fill=CO); d.text((x1-124,y1+12), "class: builder", font=f("consolab.ttf",14), fill=BG)
    d.text((44,64), "hello, I'm", font=f("consolab.ttf",19), fill=CR)
    d.text((40,112), "Vaishnavi", font=f("segoeuib.ttf",74), fill=IV)
    d.text((40,190), "Bhagat", font=f("segoeuib.ttf",74), fill=IV)
    d.text((44,304), "AI Engineer", font=f("segoeuib.ttf",27), fill=CO)
    d.text((44,340), "Full Stack Developer", font=f("segoeuib.ttf",27), fill=SG)
    s = "I teach machines to see,\nthen build the app around them."
    p = s[:typed]
    d.multiline_text((44,404), p, font=f("consola.ttf",19), fill=(226,208,198), spacing=9)
    if cur:
        ls = p.split("\n"); y = 404+(len(ls)-1)*28; x = 46+d.textlength(ls[-1], font=f("consola.ttf",19)); d.rectangle((x,y+1,x+9,y+20), fill=CR)
    d.text((44,494), "IIIT Pune  /  Pune, India", font=f("consola.ttf",16), fill=MU)
    return im
N = 56
seq = [(1, -40+i*17, 1, N, (i//3)%2) for i in range(16)]             # hold, light sweeps through hair
seq += [(1, -40, .5, N, 1), (0, 0, 0, 0, 1)]
seq += [((i+1)/20, -40, 0, int(N*(i+1)/20), 1) for i in range(20)]     # materialise
seq += [(1, -40, .4, N, 1), (1, -40, .75, N, 1)]
fr = [frame(*q) for q in (seq[4:5] if "--still" in sys.argv else seq)]
if "--still" in sys.argv: fr[0].save(out+"/portrait.png"); sys.exit()
fr[4].save(out+"/portrait.png", optimize=True)
pal = Image.new("RGB", (W, H*2)); pal.paste(fr[4],(0,0)); pal.paste(fr[30],(0,H)); pal = pal.quantize(52, method=Image.Quantize.MEDIANCUT)
fix = [BG, CR, CO, SG, IV, MU, (226,208,198), (52,36,40)] + [tuple((a+b)//2 for a,b in zip(BG,c)) for c in (CR,CO,SG,IV)]
pal.putpalette(pal.getpalette()[:156] + [v for c in fix for v in c])
q = [x.quantize(palette=pal, dither=Image.Dither.NONE) for x in fr]
dur = [230]*16+[90,260]+[75]*20+[90,110]
q[0].save(out+"/portrait.gif", save_all=True, append_images=q[1:], duration=dur, loop=0, optimize=False)
