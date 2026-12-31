"""Draws the hand-made SVG cards.  python tools/build_cards.py"""
import html, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
BG, P2, LINE, CR, CO, SG, IV, MU = "#0D090B", "#1A1215", "#3A2529", "#F03454", "#F0A054", "#96C8BA", "#FFF0E4", "#B79F98"
MONO = "font-family=\"Consolas,Menlo,'DejaVu Sans Mono',monospace\""
SANS = "font-family=\"'Segoe UI',Helvetica,Arial,sans-serif\""
def T(x, y, s, z, c=IV, w=400, fam=SANS, a="start", extra=""):
    return f'<text x="{x}" y="{y}" font-size="{z}" fill="{c}" font-weight="{w}" text-anchor="{a}" {fam}>{html.escape(s)}{extra}</text>'
def R(x, y, w, h, f, r=6, s="none", inner="", sw=1.5):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" stroke="{s}" stroke-width="{sw}">{inner}</rect>'
def A(attr, vals, dur, times=None, mode=None, begin=None):
    return (f'<animate attributeName="{attr}" values="{vals}" dur="{dur}s" repeatCount="indefinite"' + (f' keyTimes="{times}"' if times else "")
            + (f' calcMode="{mode}"' if mode else "") + (f' begin="{begin}s"' if begin else "") + "/>")
def save(name, w, h, label, b):
    open(f"{OUT}/{name}.svg", "w", encoding="utf8").write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{html.escape(label)}">'
        f'<defs><clipPath id="c"><rect width="{w}" height="{h}" rx="14"/></clipPath></defs><g clip-path="url(#c)"><rect width="{w}" height="{h}" fill="{BG}"/>{b}</g>'
        f'<rect x=".5" y=".5" width="{w-1}" height="{h-1}" rx="14" fill="none" stroke="{LINE}"/></svg>')

# ---------------------------------------------------------------- about
b = T(40, 72, "Models are only useful once someone can use them.", 34, IV, 700)
for i, l in enumerate(("So I work on both halves. I train and test the model, then build the API,",
                       "the database and the interface that put it in front of people. Lately that means",
                       "computer vision at traffic junctions and LLMs that read resumes.")):
    b += T(40, 116+i*29, l, 19, MU)
nodes = [(CR, "Data", "Pandas, NumPy, SQL"), (CO, "Model", "YOLOv8, XGBoost, Gemini"), (SG, "API", "Node.js, Express, JWT"), (IV, "Interface", "React, HTML, CSS")]
b += f'<line x1="52" y1="238" x2="800" y2="238" stroke="{LINE}" stroke-width="3"/>'
b += f'<circle cy="238" r="6" fill="{IV}">{A("cx","52;800;800",5,"0;.8;1")}{A("opacity","1;1;0",5,"0;.79;.8","discrete")}</circle>'
for i, (c, n, d) in enumerate(nodes):
    x = 52+i*249.3
    b += f'<circle cx="{x}" cy="238" r="12" fill="{BG}" stroke="{c}" stroke-width="4"/>' + T(x-12, 282, n, 20, c, 700) + T(x-12, 307, d, 16, MU)
save("intro", 1040, 336, "Models are only useful once someone can use them. I work across data, model, API and interface.", b)

# ---------------------------------------------------------------- job prep (wide)
b = ""
def doc(x, y, c, lines):
    o = R(x, y, 190, 236, IV, 8) + f'<circle cx="{x+34}" cy="{y+36}" r="15" fill="{c}"/>' + R(x+60, y+26, 96, 8, "#5B4448", 3) + R(x+60, y+42, 62, 6, "#BCA59D", 3)
    for i, w in enumerate(lines): o += R(x+20, y+72+i*18, w, 7, "#CDB9B0", 3)
    return o
b += doc(64, 54, CR, (150, 128, 142, 90, 150, 118, 136, 74)) + R(54, 54, 210, 4, CR, 2, inner=A("y", "54;286;54", 4))
b += R(54, 54, 210, 30, CR, 0).replace("<rect ", '<rect opacity=".13" ').replace("</rect>", A("y", "54;286;54", 4)+"</rect>")
b += T(159, 330, "Reads your resume", 20, IV, 700, a="middle")
for y in (100, 150, 200, 250):
    b += f'<path d="M280 {y} C330 {y} 330 172 372 172" fill="none" stroke="{LINE}" stroke-width="2"/><circle r="4" fill="{CO}"><animateMotion dur="2s" begin="-{y/100}s" repeatCount="indefinite" path="M280 {y} C330 {y} 330 172 372 172"/></circle>'
b += f'<path d="M410 122 Q418 164 460 172 Q418 180 410 222 Q402 180 360 172 Q402 164 410 122Z" fill="{CO}">{A("opacity","1;.6;1",2.4)}</path>' + T(410, 262, "Gemini API", 18, CO, 700, a="middle")
sk = [("Parsed skills", 1), ("Role match", 1), ("Skill gap", 0), ("Next steps", 1)]
for i, (n, ok) in enumerate(sk):
    y = 58+i*58; c = SG if ok else CR
    b += R(520, y, 210, 44, P2, 8, c, A("stroke-opacity", ".25;1;1;.25", 4, "0;.15;.85;1", begin=-4+i*.35)) + f'<circle cx="544" cy="{y+22}" r="6" fill="{c}"/>' + T(562, y+28, n, 18, IV, 600)
b += T(625, 330, "Finds what's missing", 20, IV, 700, a="middle")
b += f'<path d="M744 172 H790 M778 160 L791 172 L778 184" fill="none" stroke="{CO}" stroke-width="3"/>'
b += doc(812, 54, SG, (150, 150, 120, 150, 138, 150, 104, 146)) + R(920, 252, 100, 40, SG, 8) + T(970, 278, "ATS PDF", 18, BG, 700, a="middle")
b += T(907, 330, "Writes a better one", 20, IV, 700, a="middle")
save("project-job", 1040, 360, "Resume goes in, Gemini finds the skill gaps, an ATS-friendly PDF comes out", b)

# ---------------------------------------------------------------- traffic
W, H = 640, 420
b = R(0, 0, W, H, "#141012", 0) + R(0, 165, W, 90, "#262022", 0) + R(275, 0, 90, H, "#262022", 0)
b += f'<path d="M0 210 H268 M372 210 H640 M320 0 V158 M320 262 V420" stroke="{MU}" stroke-width="2" stroke-dasharray="14 12" opacity=".6"/>'
for i in range(5):
    b += R(256, 170+i*17, 14, 9, "#8D7C78", 1)+R(370, 170+i*17, 14, 9, "#8D7C78", 1)+R(280+i*17, 146, 9, 14, "#8D7C78", 1)+R(280+i*17, 260, 9, 14, "#8D7C78", 1)
D = 12
def cars(axis, sign, lane, phase, cols, lab):
    o = ""
    for k, c in enumerate(cols):
        L = W if axis == "x" else H; stop = (L/2)-sign*(104+k*76); go = L+140 if sign > 0 else -140; back = -140-k*76 if sign > 0 else L+140+k*76
        tr = lambda v: f"{v:.0f} {lane}" if axis == "x" else f"{lane} {v:.0f}"
        e = .27+.06*k
        rot = 0 if axis == "x" else 90
        body = R(-24, -13, 48, 26, c, 7) + R(-10 if sign > 0 else -4, -10, 14, 20, "#1B1517", 3)
        tw, dy = 44, -36
        box = R(-31, -20, 62, 40, "none", 2, CO, sw=2.5) if axis == "x" else R(-20, -31, 40, 62, "none", 2, CO, sw=2.5)
        o += (f'<g><animateTransform attributeName="transform" type="translate" dur="{D}s" begin="{phase}s" repeatCount="indefinite" values="{tr(stop)};{tr(go)};{tr(back)};{tr(back)};{tr(stop)};{tr(stop)}" keyTimes="0;{e:.2f};{e+.001:.3f};.56;{.8+.04*k:.2f};1"/>'
              f'<g transform="rotate({rot})">{body}</g>{box}</g>')
    return o
b += cars("x", 1, 232, 0, (CR, IV, SG), "car") + cars("x", -1, 187, 0, (SG, CR), "car") + cars("y", 1, 298, -6, (IV,), "bus") + cars("y", -1, 342, -6, (CR, CO), "car")
def light(x, y, ph):
    g = R(x, y, 24, 62, "#070506", 7, LINE)
    for j, (c, v) in enumerate((("#FF4058", ".12;.12;1;1"), ("#FFC04D", ".12;1;.12;.12"), ("#4FE0A0", "1;.12;.12;.12"))):
        g += f'<circle cx="{x+12}" cy="{y+12+j*19}" r="7" fill="{c}">{A("opacity", v, D, "0;.42;.5;1", "discrete", ph or None)}</circle>'
    return g
b += light(238, 268, 0) + light(378, 92, 0) + light(238, 92, -6) + light(378, 268, -6)
b += T(24, 42, "Green goes where", 25, IV, 700) + T(24, 72, "the queue is.", 25, IV, 700)
b += T(616, 372, "92% accuracy", 24, CO, 700, a="end") + T(616, 400, "at 30 FPS", 20, MU, a="end")
save("project-traffic", W, H, "Vehicles are detected at a four-way junction and the signals adapt. 92% accuracy at 30 FPS.", b)

# ---------------------------------------------------------------- EV
b = R(0, 330, W, 90, "#171113", 0) + R(60, 150, 92, 180, P2, 12, CO, sw=3) + R(78, 170, 56, 46, BG, 5)
b += f'<path d="M110 176 L94 197 H106 L102 211 L118 190 H106Z" fill="{CO}">{A("opacity","1;.35;1",1.4)}</path>'
cab = "M152 262 C200 262 188 330 236 316 C262 308 256 284 286 284"
b += f'<path d="{cab}" fill="none" stroke="{MU}" stroke-width="7" stroke-linecap="round"/><path d="{cab}" fill="none" stroke="{CO}" stroke-width="3" stroke-dasharray="10 16">{A("stroke-dashoffset","0;-52",1.2)}</path>'
b += f'<path d="M286 310 V276 Q288 256 316 250 L358 212 Q368 202 386 202 H474 Q492 202 504 214 L540 248 Q584 254 586 282 V310 Z" fill="{SG}"/><path d="M340 248 L374 218 H418 V248Z M430 218 H472 Q482 218 490 226 L510 248 H430Z" fill="{BG}"/>'
for x in (352, 520): b += f'<circle cx="{x}" cy="312" r="30" fill="#070506"/><circle cx="{x}" cy="312" r="13" fill="{MU}"/>'
b += R(396, 262, 90, 30, BG, 5, IV) + R(400, 266, 82, 22, CR, 3, inner=A("width", "6;82;82", 5, "0;.8;1")+A("fill", f"{CR};{CO};#4FE0A0;#4FE0A0", 5))
b += T(40, 66, "86% better than baseline", 32, IV, 700) + T(40, 100, "Trained on 59,265+ charging sessions", 21, MU)
b += T(40, 388, "Random Forest", 21, CO, 700) + T(600, 388, "R² 0.753, RMSE 0.7153", 21, IV, 400, MONO, "end")
save("project-ev", W, H, "EV charging demand model, 86% better than baseline, R squared 0.753", b)

# ---------------------------------------------------------------- AgentRank
b = T(36, 58, "What does an AI see", 29, IV, 700) + T(36, 94, "when it opens your store?", 29, IV, 700)
for i, (n, c) in enumerate((("ChatGPT", SG), ("Gemini", CO), ("Perplexity", CR))):
    y = 176+i*82
    b += f'<path d="M190 {y} L350 {200+i*58}" stroke="{c}" stroke-width="2.5" stroke-dasharray="7 9">{A("stroke-dashoffset","32;0",1.3)}</path>'
    b += R(36, y-25, 158, 50, P2, 25, c, sw=2) + f'<circle cx="62" cy="{y}" r="7" fill="{c}">{A("r","7;4;7",2,begin=-i*.6 or None)}</circle>' + T(80, y+7, n, 20, IV, 600)
b += R(352, 136, 252, 244, IV, 10) + f'<path d="M352 146 q0 -10 10 -10 H594 q10 0 10 10 V174 H352Z" fill="{CR}"/>' + T(370, 162, "your store", 18, IV, 700)
for i, (n, c) in enumerate((("Products", SG), ("Policies", CO), ("FAQs", CR), ("Metadata", SG))):
    y = 208+i*42; w = (104, 70, 42, 92)[i]
    b += T(370, y+6, n, 18, "#2B1D20", 600) + R(470, y-8, 114, 14, "#E3D2C7", 7) + R(470, y-8, w, 14, "#4F9682" if c == SG else c, 7, inner=A("width", f"0;{w};{w}", 5, "0;.3;1", begin=-5+i*.3))
save("project-agentrank", W, H, "ChatGPT, Gemini and Perplexity reading a Shopify store's products, policies, FAQs and metadata", b)

# ---------------------------------------------------------------- SmartFleet
b = R(0, 0, W, H, "#120E10", 0)
for x, y, w, h in ((30, 120, 130, 90), (200, 120, 170, 90), (410, 120, 200, 60), (30, 250, 130, 130), (200, 250, 90, 130), (330, 250, 120, 60), (490, 220, 120, 90), (330, 340, 280, 50)):
    b += R(x, y, w, h, "#1D1518", 8)
rs = ["M-20 230 H310 V325 H470 V200 H660", "M180 440 V230 H390 V90 H660", "M660 325 H310 V230 H180 V-20"]
for r in rs: b += f'<path d="{r}" fill="none" stroke="#33272A" stroke-width="16" stroke-linejoin="round"/>'
for i, (r, c, d) in enumerate(zip(rs, (CR, SG, CO), (13, 15, 11))):
    b += f'<path d="{r}" fill="none" stroke="{c}" stroke-width="2.5" stroke-dasharray="3 9" opacity=".75"/>'
    b += f'<g><circle r="18" fill="{c}" opacity=".25">{A("r","10;24;10",1.8)}</circle><circle r="9" fill="{c}" stroke="{IV}" stroke-width="2.5"/><animateMotion dur="{d}s" begin="-{3+i*3}s" repeatCount="indefinite" path="{r}"/></g>'
b += R(0, 0, W, 78, BG, 0) + T(28, 50, "Every vehicle, live on one map", 29, IV, 700)
b += R(24, 350, 230, 48, BG, 10, CR, sw=2) + f'<circle cx="48" cy="374" r="7" fill="{CR}">{A("opacity","1;.2;1",1.2)}</circle>' + T(66, 381, "Low fuel alert", 20, IV, 600)
save("project-fleet", W, H, "Live fleet map with moving vehicles and a low fuel alert", b)

# ---------------------------------------------------------------- experience
b = f'<line x1="52" y1="52" x2="52" y2="330" stroke="{LINE}" stroke-width="3"/>'
for y, c, role, co, when, ls in ((60, CR, "Full Stack Web Developer", "Codify Software Solutions", "Jan 2026 – Present, remote",
      ("Shipped a 25+ page React and Node.js site with 20+ reusable components", "Built 15+ REST endpoints on Express and MySQL, lifting data accuracy by 30%")),
     (214, CO, "Software Development Engineer", "Bluestock Fintech", "May 2025 – Jul 2025, remote",
      ("Built a responsive IPO dashboard covering 30+ listings", "Added secure login, plus listing-gain and return calculations at 99% accuracy"))):
    b += f'<circle cx="52" cy="{y-7}" r="9" fill="{c}" stroke="{BG}" stroke-width="4"/>' + T(84, y, role, 25, IV, 700) + T(84, y+30, co, 19, c, 600) + T(1000, y, when, 17, MU, a="end")
    for i, l in enumerate(ls): b += T(84, y+66+i*30, l, 19, "#DCC9C0")
save("experience", 1040, 346, "Experience: Full Stack Web Developer at Codify Software Solutions; Software Development Engineer at Bluestock Fintech", b)

# ---------------------------------------------------------------- skills as model.summary()
rowsx = [("languages", "Python   C++   JavaScript   SQL", CR), ("vision_and_ml", "YOLOv8   OpenCV   Scikit-learn   XGBoost", CO), ("llm", "Gemini API   Prompt Engineering", CO),
         ("data", "Pandas   NumPy   EDA   Feature Engineering", SG), ("web", "React   Node.js   Express   REST   JWT   HTML   CSS", SG), ("storage_and_tools", "MongoDB   MySQL   Git   GitHub   Postman", IV),
         ("foundations", "DSA   OOP   DBMS   Operating Systems   SDLC", IV)]
b = R(0, 0, 1040, 46, P2, 0) + "".join(f'<circle cx="{26+i*22}" cy="23" r="6.5" fill="{c}"/>' for i, c in enumerate((CR, CO, SG)))
b += T(40, 86, ">>> ", 19, CR, 700, MONO, extra=f'<tspan fill="{IV}">vaishnavi.summary()</tspan>')
b += T(40, 128, "Layer", 17, MU, 700, MONO) + T(320, 128, "Contents", 17, MU, 700, MONO) + f'<line x1="40" y1="142" x2="1000" y2="142" stroke="{MU}" stroke-opacity=".5"/>'
b += R(28, 152, 984, 34, CR, 6).replace("<rect ", '<rect opacity=".16" ').replace("</rect>", A("y", ";".join(str(152+i*36) for i in range(7)), 8.4, mode="discrete")+"</rect>")
for i, (n, v, c) in enumerate(rowsx):
    b += T(40, 175+i*36, n, 18, c, 700, MONO) + f'<text xml:space="preserve" x="320" y="{175+i*36}" font-size="18" fill="{IV}" {MONO}>{v}</text>'
b += f'<line x1="40" y1="410" x2="1000" y2="410" stroke="{MU}" stroke-opacity=".5"/>' + T(40, 440, "Status: still training", 18, SG, 700, MONO) + R(276, 425, 10, 19, SG, 0, inner=A("opacity", "1;0", 1.1, "0;.5", "discrete"))
save("model-summary", 1040, 466, "Skills shown as a model summary: languages, vision and ML, LLMs, data, web, storage and tools, foundations", b)

# ---------------------------------------------------------------- achievements
b = ""
for i, (big, h, d, c) in enumerate((("450+", "DSA problems solved", "LeetCode and Striver's A2Z", CR), ("Finalist", "Odoo Hackathon 2026", "Final round, 20,000+ teams", CO), ("Top 3,000", "Women Who Master 2026", "Out of 90,000+ participants", SG))):
    x = 40+i*336
    b += T(x-2, 82, big, 46, c, 700) + T(x, 122, h, 20, IV, 700) + T(x, 150, d, 17, MU)
b += f'<line x1="40" y1="180" x2="1000" y2="180" stroke="{LINE}"/>' + T(40, 214, "Also: Deutsche Bank Engineering Mentee (top 200 in India), and 97.73 percentile in Naukri Campus Young Turks 2025.", 17, "#DCC9C0")
save("awards", 1040, 240, "450+ DSA problems, Odoo Hackathon 2026 finalist, top 3,000 in Women Who Master 2026", b)

# ---------------------------------------------------------------- footer
b = T(520, 72, "Have a model that needs a product, or a product that needs a model?", 28, IV, 700, a="middle") + T(520, 112, "Let's talk.", 25, CO, 700, a="middle")
for i in range(52):
    b += f'<circle cx="{10+i*20}" cy="156" r="3" fill="{(CR,CO,SG)[i%3]}">{A("cy","156;144;156",3,begin=round(-i*.12,2) or None)}</circle>'
save("lets-talk", 1040, 180, "Have a model that needs a product, or a product that needs a model? Let's talk.", b)
