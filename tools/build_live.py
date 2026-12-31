"""Draws assets/telemetry.svg and assets/snake.svg from public GitHub data.
Standard library only. Runs daily from .github/workflows/live.yml."""
import datetime as dt, html, json, os, re, sys, urllib.request
USER = os.environ.get("GH_USER", "vaishbhagat")
OUT = sys.argv[1] if len(sys.argv) > 1 else "assets"
BG, LINE, CR, CO, SG, IV, MU = "#0D090B", "#3A2529", "#F03454", "#F0A054", "#96C8BA", "#FFF0E4", "#B79F98"
MONO = "font-family=\"Consolas,Menlo,'DejaVu Sans Mono',monospace\""
SANS = "font-family=\"'Segoe UI',Helvetica,Arial,sans-serif\""

def get(url):
    h = {"User-Agent": "profile-readme"}
    if "api.github.com" in url and os.environ.get("GITHUB_TOKEN"):
        h["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    return urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=30).read().decode()

page = get(f"https://github.com/users/{USER}/contributions")
tips = dict(re.findall(r'<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)', page))
days = []
for td in re.findall(r'<td[^>]*data-date[^>]*>', page):
    a = dict(re.findall(r'([\w-]+)="([^"]*)"', td))
    n = re.match(r'([\d,]+) contrib', tips.get(a["id"], ""))
    row, col = map(int, a["id"].split("-")[-2:])
    days.append((a["data-date"], col, row, int(a["data-level"]), int(n[1].replace(",", "")) if n else 0))
if len(days) < 300: sys.exit("contribution calendar could not be read; keeping the old images")
days.sort()
total = sum(d[4] for d in days)
top = max(days, key=lambda d: d[4])
repos = [r for r in json.loads(get(f"https://api.github.com/users/{USER}/repos?per_page=100")) if not r["fork"]]
since = (dt.date.today()-dt.timedelta(365)).isoformat()
fresh = sum(r["pushed_at"][:10] >= since for r in repos)
langs = {}
for r in repos:
    if r["language"]: langs[r["language"]] = langs.get(r["language"], 0)+1
langs = sorted(langs.items(), key=lambda x: -x[1])[:5]

def T(x, y, s, size, fill, fam=SANS, w=400, anchor="start"):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{w}" text-anchor="{anchor}" {fam}>{html.escape(str(s))}</text>'
def svg(w, h, label, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{html.escape(label)}">'
            f'<rect x=".5" y=".5" width="{w-1}" height="{h-1}" rx="14" fill="{BG}" stroke="{LINE}"/>{body}</svg>')

pretty = lambda s: f"{dt.date.fromisoformat(s):%b} {int(s[8:])}"
b = ""
for i, (v, l, c) in enumerate(((len(repos), "public projects", CR), (f"{total:,}", "contributions in a year", CO),
                               ("450+", "DSA problems solved", SG), (fresh, "projects updated this year", IV))):
    x = 36+(i % 2)*250; y = 84+(i//2)*112
    b += T(x, y, v, 50, c, w=700)+T(x, y+28, l, 16, MU)
b += T(36, 292, f"Busiest day: {pretty(top[0])}, {top[4]} contributions", 16, IV, MONO)
b += T(580, 54, "Main language, by project", 18, IV, w=700)
mx = langs[0][1] if langs else 1
for i, (n, c) in enumerate(langs):
    y = 92+i*44; w = 230*c/mx
    b += T(580, y+5, n, 16, MU)+f'<rect x="738" y="{y-10}" width="{w:.0f}" height="20" rx="4" fill="{[CR,CO,SG,CR,CO][i]}"><animate attributeName="width" from="0" to="{w:.0f}" dur="1.1s"/></rect>'+T(738+w+12, y+6, c, 16, IV, MONO, 700)
open(OUT+"/telemetry.svg", "w", encoding="utf8").write(svg(1040, 322, f"{total} contributions in the last year, {len(repos)} public projects", b))

# ---- snake: eats the calendar column by column, then the grid grows back
P, X0, Y0 = 18, 44, 62
cells = {(c, r): lv for _, c, r, lv, _ in days}
cols = max(c for c, _ in cells)+1
path = [(c, r) for c in range(cols) for r in (range(7) if c % 2 == 0 else range(6, -1, -1))]
N, DUR, EAT = len(path), 32, .88
xy = lambda c, r: (X0+c*P+7, Y0+r*P+7)
s = T(X0, 38, "Feeding the snake, one commit at a time.", 18, IV, w=700)
shade = ["#1E1518", "#5C1E2C", "#96283F", "#CF2F4D", "#FF5C74"]
for i, (c, r) in enumerate(path):
    if (c, r) not in cells: continue
    x, y = xy(c, r); lv = cells[c, r]; t = EAT*i/N
    an = f'<animate attributeName="fill" dur="{DUR}s" repeatCount="indefinite" calcMode="discrete" keyTimes="0;{max(t,.0005):.4f};.97" values="{shade[lv]};{shade[0]};{shade[lv]}"/>' if lv else ""
    s += f'<rect x="{x-7}" y="{y-7}" width="14" height="14" rx="3" fill="{shade[lv]}">{an}</rect>'
pts = " ".join(f"{'M' if i == 0 else 'L'}{xy(*p)[0]} {xy(*p)[1]}" for i, p in enumerate(path))
for k in range(9, -1, -1):
    z = 15-k*.7; d = EAT*k/N
    s += (f'<rect x="{-z/2:.1f}" y="{-z/2:.1f}" width="{z:.1f}" height="{z:.1f}" rx="{4 if k else 5}" fill="{SG if k else CO}">'
          f'<animateMotion dur="{DUR}s" repeatCount="indefinite" calcMode="linear" path="{pts}" keyPoints="0;0;1;1" keyTimes="0;{max(d,.0001):.4f};{EAT+d:.4f};1"/></rect>')
open(OUT+"/snake.svg", "w", encoding="utf8").write(svg(1040, 212, "A snake eating my GitHub contribution calendar", s))
print(total, fresh, len(repos), langs, top)
