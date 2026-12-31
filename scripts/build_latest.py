"""Builds data/latest.json for the page from newly collected figures.

python3 scripts/build_latest.py OLD OUT dams=FILE angat=FILE forecasts=FILE utilities=FILE allocation=FILE runs=FILE

OLD is the current data/latest.json and OUT is the new one. Each FILE holds one JSON object a line, {"id": ..., "data": {...}}.
Leave out a FILE that has nothing in it. Rows already published are kept, and a row that fails a check is left out and printed.
"""
import hashlib, json, re, sys

DAY = r'20\d\d-\d\d-\d\d'
UTIL = 'maynilad|manila-water-east|laguna-water|clark-water|boracay-water|mcwd|dcwd'
KINDS = {
    'dams': ('dams_new', 'ambuklao|angat|binga|caliraya|ipo|la-mesa|magat|pantabangan|san-roque', 'dam date level_m source url', 'change_24h_m added_at'),
    'angat': ('angat_daily', DAY, 'date level_m source url', ''),
    'forecasts': ('forecast_new', DAY, 'date level_m issued source url', ''),
    'utilities': ('utility_new', '(%s)-%s' % (UTIL, DAY), 'utility_id asof period source url', 'billed_mcm days demand_ml_day added_at'),
    'allocation': ('allocation_new', r'20\d\d-\d\d', 'month cms source url', ''),
    'runs': ('lastcheck', 'latest', 'checked_at', '')}
RANGE = {'level_m': (1, 900), 'cms': (20, 80), 'billed_mcm': (0.1, 900), 'days': (28, 366), 'demand_ml_day': (50, 900), 'change_24h_m': (-30, 30)}

def problem(d, must):
    for k in must:
        if d.get(k) in (None, ''): return 'no ' + k
    for k, v in d.items():
        if k in RANGE:
            if v is not None and (isinstance(v, bool) or not isinstance(v, (int, float)) or not RANGE[k][0] <= v <= RANGE[k][1]): return 'bad ' + k
        elif not isinstance(v, str) or len(v) > 300: return 'bad ' + k
        elif k in ('date', 'asof', 'issued') and not re.fullmatch(DAY, v): return 'bad ' + k
    if 'url' in d and not d['url'].startswith('https://'): return 'bad url'
    if d.get('source', '').startswith('Added on'): return 'typed in by hand, private'

old = json.load(open(sys.argv[1], encoding='utf-8'))
files = dict(a.split('=', 1) for a in sys.argv[3:])
out = {}
for kind, (name, ids, must, may) in KINDS.items():
    rows = {r['id']: r for r in old.get(name, [])}
    for line in open(files[kind], encoding='utf-8') if kind in files else []:
        if not line.strip(): continue
        doc = json.loads(line)
        if not re.fullmatch(ids, doc['id']): print('LEFT OUT', kind, doc['id'], 'not a public id'); continue
        d = {k: doc['data'][k] for k in (must + ' ' + may).split() if k in doc['data']}
        why = problem(d, must.split())
        if why: print('LEFT OUT', kind, doc['id'], why); continue
        was = rows.get(doc['id'])
        if kind == 'dams' and was and was['date'] > d['date']: continue
        rows[doc['id']] = {'id': doc['id'], **d}
    out[name] = [rows[k] for k in sorted(rows)]
    if len(out[name]) < len(old.get(name, [])): sys.exit('ERROR rows lost in ' + name)
text = '{\n' + ',\n'.join(json.dumps(n) + ': [' + ','.join('\n ' + json.dumps(r, ensure_ascii=False) for r in rs) + ('\n]' if rs else ']') for n, rs in out.items()) + '\n}\n'
assert json.loads(text) == out
size = len(text.encode())
if size > 60000: sys.exit('ERROR latest.json is too large to push: %d bytes' % size)
open(sys.argv[2], 'w', encoding='utf-8').write(text)
print('CHANGED' if out != old else 'SAME', {n: len(r) for n, r in out.items()}, 'newest dam date', max(r['date'] for r in out['dams_new']), 'checked', out['lastcheck'][0]['checked_at'])
print(size, 'bytes sha256', hashlib.sha256(text.encode()).hexdigest())
