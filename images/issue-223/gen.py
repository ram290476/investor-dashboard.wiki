import json,html
rows=json.load(open('/tmp/arkk_rows.json'))
TH={'dark':dict(bg='#0B0E13',surface='#12161D',s2='#1A2029',border='#2A323E',text='#E6EAF0',t2='#C5CDD8',muted='#9BA6B5',accent='#6CA6FF',warn='#E3B341'),
    'light':dict(bg='#F3F5F8',surface='#FFFFFF',s2='#F1F3F6',border='#D9DEE5',text='#111827',t2='#2F3A4A',muted='#4B5563',accent='#1A62D6',warn='#A15C00')}
WATCH={'TSLA','SPCX','COIN','HOOD'}
def money(v): return f"${v/1e9:.2f}B" if v>=1e9 else f"${v/1e6:.1f}M"
def page(theme,mode,width):
    c=TH[theme]; phone=width<500
    if mode=='empty':
        body=f'''<div class="hdr"><h2>Fund holdings</h2><span class="src">ARKVX · no public N-PORT parsed yet</span></div>
<div class="empty"><div class="icon">⧗</div><b>Holdings not published yet</b><p>N-PORT filings are public quarterly, about 60 days after the period ends. This panel fills in automatically after the next filing is parsed.</p><p class="muted">Source order: ARK daily (disabled: Terms of Use) → SEC N-PORT → Yahoo top holdings</p></div>'''
    else:
        show=rows if mode=='expanded' else rows[:10]
        trs=''
        for r in show:
            w=r['ticker'] in WATCH
            tk=html.escape(r['ticker'] or '--'); sub='' if r['ticker'] else f'<div class="cus">CUSIP {r["cusip"]}</div>'
            bar=f'<span class="bar" style="width:{min(r["pct"]*8,80):.0f}px"></span>'
            val='' if phone else f'<td class="num">{money(r["value"])}</td>'
            pv=f'<div class="cus">{money(r["value"])}</div>' if phone else ''
            trs+=f'<tr class="{"wl" if w else ""}"><td class="tk">{tk}{" ★" if w else ""}</td><td>{html.escape(r["name"].title())}{sub}</td>{val}<td class="num">{r["pct"]:.2f}%{pv} {"" if phone else bar}</td></tr>'
        btn=f'Show top 10' if mode=='expanded' else f'Show all {len(rows)} holdings'
        vh='' if phone else '<th class="num">Market value</th>'
        body=f'''<div class="hdr"><h2>Fund holdings</h2><span class="src">As of Jul 31, 2026 · <b>SEC N-PORT</b>, filed Sep 22, 2026 · <a>EDGAR ↗</a></span></div>
<div class="facts">Net assets $5.56B (N-PORT) · 47 holdings · Expense 0.75% · Mid-Cap Growth · ARK ETF Trust <span class="muted">(Yahoo Finance)</span></div>
<div class="note">Daily holdings unavailable (ARK Terms of Use); showing latest SEC filing.</div>
<div class="tools"><input placeholder="Search name, ticker or CUSIP…"><label><input type="checkbox"> Only my watchlist</label></div>
<table><thead><tr><th>Ticker</th><th>Name</th>{vh}<th class="num">% net assets ▼</th></tr></thead><tbody>{trs}</tbody></table>
<button aria-expanded="{str(mode=='expanded').lower()}">{btn}</button>
<div class="foot muted">★ on your watchlist · {"all "+str(len(rows)) if mode=="expanded" else "top 10 of "+str(len(rows))} by % of net assets · EXAMPLE layout, data from ARKK NPORT-P 2026-07-31</div>'''
    css=f'''body{{margin:0;background:{c['bg']};color:{c['text']};font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif;font-size:13px}}
.panel{{margin:16px;background:{c['surface']};border:1px solid {c['border']};border-radius:6px;padding:14px}}
.hdr{{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;justify-content:space-between}}h2{{margin:0;font-size:15px}}
.src{{color:{c['t2']};font-size:12px}}a{{color:{c['accent']}}}.muted{{color:{c['muted']}}}
.facts{{margin:8px 0 4px;color:{c['t2']};font-size:12px}}.note{{font-size:11px;color:{c['warn']};margin-bottom:8px}}
.tools{{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px;align-items:center}}.tools>input{{flex:1;min-width:200px;background:{c['s2']};border:1px solid {c['border']};color:{c['text']};padding:6px 8px;border-radius:4px}}
table{{width:100%;border-collapse:collapse}}th{{text-align:left;color:{c['muted']};font-weight:500;border-bottom:1px solid {c['border']};padding:6px}}
td{{padding:6px;border-bottom:1px solid {c['border']};vertical-align:top}}.num{{text-align:right;font-family:"IBM Plex Mono",Consolas,monospace;white-space:nowrap}}
.tk{{font-family:"IBM Plex Mono",Consolas,monospace;font-weight:600}}.cus{{font-size:11px;color:{c['muted']}}}
tr.wl td:first-child{{box-shadow:inset 3px 0 0 {c['accent']}}}.bar{{display:inline-block;height:8px;background:{c['accent']};opacity:.7;border-radius:2px;margin-left:6px;vertical-align:middle}}
button{{margin:10px 0 4px;background:transparent;color:{c['accent']};border:1px solid {c['accent']};border-radius:4px;padding:8px 12px;min-height:36px;font:inherit}}
.foot{{font-size:11px}}.empty{{text-align:center;padding:30px 10px;color:{c['t2']}}}.icon{{font-size:28px}}'''
    return f'<!doctype html><meta charset="utf-8"><style>{css}</style><div class="panel">{body}</div>'
jobs=[('01-panel-industrial-dark-top10','dark','collapsed',900),('02-panel-industrial-dark-expanded','dark','expanded',900),
('03-panel-clean-light-top10','light','collapsed',900),('04-panel-clean-light-expanded','light','expanded',900),
('05-phone-industrial-dark-top10','dark','collapsed',390),('06-empty-state-industrial-dark','dark','empty',900),('07-empty-state-clean-light','light','empty',900)]
for n,t,m,w in jobs:
    open(f'html/{n}.html','w').write(page(t,m,w)); print(n,w)
