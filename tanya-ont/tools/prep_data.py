"""Ubah file export DPMIGNTE (.xlsx) jadi data/data.js dan data/rtwh_contoh.js.
Pemakaian: python tools/prep_data.py DPMIGNTE_xxx.xlsx data
Butuh: pip install pandas openpyxl
"""
import json, random, re, sys
from datetime import date, timedelta
import pandas as pd

src, out = sys.argv[1], sys.argv[2]
df = pd.read_excel(src)
BASE = date(2026, 11, 1)

def day(s):
    if pd.isna(s):
        return -1
    y, m, d = map(int, str(s)[:10].split('-'))
    return (date(y, m, d) - BASE).days

def sns(v):
    if pd.isna(v):
        return []
    return [p.strip() for p in re.findall(r'ONT\s*:\s*([^<]+)', str(v)) if p.strip()]

dict_cols = ['area', 'region', 'witel', 'service_area', 'sto', 'mitra', 'status', 'priority',
             'batch', 'submission_status', 'status_valid', 'invalid_notes']
dicts = {}
for c in dict_cols:
    vals = sorted(df[c].dropna().astype(str).unique())
    dicts[c] = vals
idx = {c: {v: i for i, v in enumerate(dicts[c])} for c in dict_cols}

def di(c, v):
    return -1 if pd.isna(v) else idx[c][str(v)]

rows = []
for r in df.itertuples(index=False):
    old, new = sns(r.sn_perangkat_old), sns(r.sn_perangkat_new)
    rows.append([
        di('area', r.area), di('region', r.region), di('witel', r.witel), di('service_area', r.service_area),
        di('sto', r.sto), '' if pd.isna(r.ticket_id) else str(r.ticket_id), str(r.no_inet), str(r.nik),
        di('mitra', r.mitra), di('status', r.status), di('priority', r.priority),
        '|'.join(old), '|'.join(new), day(r.last_activity_datestamp),
        di('batch', r.batch), di('submission_status', r.submission_status),
        -1 if pd.isna(r.group_paid) else int(r.group_paid), -1 if pd.isna(r.paid) else int(r.paid),
        di('status_valid', r.status_valid), di('invalid_notes', r.invalid_notes),
        day(r.submission_at),
    ])

meta = {'base': BASE.isoformat(), 'source': src.split('/')[-1].split('-', 1)[-1], 'rows': len(rows),
        'cols': ['area', 'region', 'witel', 'sa', 'sto', 'ticket', 'inet', 'nik', 'mitra', 'status', 'prio',
                 'snOld', 'snNew', 'day', 'batch', 'sub', 'gp', 'paid', 'valid', 'notes', 'subDay']}
with open(f'{out}/data.js', 'w') as f:
    f.write('window.TA_DATA=' + json.dumps({'meta': meta, 'dict': dicts, 'rows': rows}, separators=(',', ':')) + ';\n')

# ---- dummy RTWH (gudang) data -------------------------------------------
rnd = random.Random(20261212)
POSISI = 33  # 2026-12-04
area_rate = {'AREA JABOTABEK JABAR': 0.86, 'AREA JAWA BALI': 0.88, 'AREA PAMASUKA': 0.74, 'AREA SUMATERA': 0.70}
niks = sorted(df.nik.astype(str).unique())
lazy = set(rnd.sample(niks, 60))          # technicians who rarely return old ONTs
rt = []
for r in rows:
    old = r[11].split('|') if r[11] else []
    if not old or r[13] < 0:
        continue
    area = dicts['area'][r[0]]
    p = area_rate[area] * (0.35 if r[7] in lazy else 1)
    if rnd.random() > p:
        continue
    lag = min(int(rnd.expovariate(1 / 3.2)) + 1, 20)
    tgl = r[13] + lag
    if tgl > POSISI:
        continue
    giver = r[7] if rnd.random() > 0.02 else rnd.choice(niks)
    for sn in old:
        rt.append([sn, tgl, r[2], giver])
with open(f'{out}/rtwh_contoh.js', 'w') as f:
    f.write('window.TA_RTWH=' + json.dumps({'posisi': POSISI, 'uploadedAt': '2026-12-12T09:10', 'by': 'Adil',
                                           'file': 'RTWH_gudang_contoh.xlsx', 'rows': rt},
                                          separators=(',', ':')) + ';\n')
print(len(rows), 'rows;', len(rt), 'rtwh rows')
