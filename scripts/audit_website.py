"""Read-only She Plays UK audit. Run from repository root with Python 3.10+."""
import argparse, csv, json, re, time
from collections import Counter
from pathlib import Path
from datetime import datetime
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from urllib.request import Request, urlopen
from urllib.error import HTTPError

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--root', type=Path, default=Path.cwd())
parser.add_argument('--online', action='store_true', help='Check public HTTP links as well as local files')
parser.add_argument('--report', type=Path, default=None)
args = parser.parse_args()
root = args.root.resolve()
# ===== AUDIT OUTPUT =====

# Create timestamp for the audit report.
timestamp = datetime.now().strftime('%Y-%m-%d_%H%M%S')

# Set the default audit report location.
if args.report is None:
    args.report = root / 'audit' / f'website-audit_{timestamp}.csv'

# Create the output folder if it does not already exist.
args.report.parent.mkdir(parents=True, exist_ok=True)

clubs = json.loads((root/'data/clubs.json').read_text(encoding='utf-8-sig'))
rows = []
cache = {}
def add(club, field, value, status, detail=''):
    rows.append([club.get('id',''), club.get('name','Website'), field, value, status, detail])
def valid_url(value):
    try:
        u = urlsplit(value)
        return u.scheme in ('http','https') and bool(u.hostname) and not u.username and not u.password and not any(c.isspace() for c in value)
    except ValueError:
        return False

def online(value):
    if value in cache: return cache[value]
    time.sleep(.25)
    try:
        with urlopen(Request(value, headers={'User-Agent':'ShePlaysUK-LinkAudit/1.0'}, method='GET'), timeout=10) as r:
            result = ('REDIRECT' if r.geturl()!=value else 'OK_HTTP', f'{r.status}: {r.geturl()}')
    except HTTPError as e:
        result = ('POSSIBLY_BROKEN' if e.code in (404,410) else 'MANUAL_REVIEW', f'HTTP {e.code}')
    except Exception as e:
        result = ('MANUAL_REVIEW', str(e))
    cache[value] = result
    return result

def check(club, field, value, base=root):
    value = str(value or '').strip()
    if not value: add(club,field,value,'MISSING_VALUE'); return
    if value.startswith(('http://','https://','//')) or field in ('website','social_link'):
        if value.startswith('//'): value='https:'+value
        if not valid_url(value): add(club,field,value,'INVALID_URL'); return
        if field=='social_link': add(club,field,value,'MANUAL_REVIEW','Social platforms may require login; verify in browser'); return
        status, detail = online(value) if args.online else ('NOT_CHECKED_ONLINE','URL syntax valid')
        add(club,field,value,status,detail); return
    u=urlsplit(value)
    if u.scheme: add(club,field,value,'MANUAL_REVIEW','Unsupported scheme'); return
    path = ((root if u.path.startswith('/') else base)/unquote(u.path.lstrip('/'))).resolve()
    if not path.is_relative_to(root): add(club,field,value,'INVALID_PATH'); return
    if path.is_dir(): path=path/'index.html'
    add(club,field,value,'OK_LOCAL' if path.is_file() else 'MISSING_FILE')

class Page(HTMLParser):
    def __init__(self): super().__init__(); self.ids=[]; self.refs=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get('id'): self.ids.append(a['id'])
        for key in ('href','src'):
            if a.get(key): self.refs.append((tag+'.'+key,a[key]))
        if tag=='meta' and (a.get('property')=='og:image' or a.get('name')=='twitter:image') and a.get('content'): self.refs.append(('meta.image',a['content']))
page=Page(); page.feed((root/'index.html').read_text(encoding='utf-8-sig'))
for field,value in dict.fromkeys(page.refs):
    if value.startswith('#'):
        add({},field,value,'OK_LOCAL' if value[1:] in page.ids else 'MISSING_ANCHOR')
    else: check({},field,value)
for key,count in Counter(page.ids).items():
    if count>1: add({},'html_id',key,'DUPLICATE_ID')
for key,count in Counter(c.get('id') for c in clubs).items():
    if count>1: add({'id':key},'club_id',key,'DUPLICATE_ID')
active=[c for c in clubs if str(c.get('validated','')).strip().lower()=='yes']
for c in active:
    for field in ('website','social_link'): check(c,field,(c.get('contact') or {}).get(field))
    check(c,'logo',(c.get('branding') or {}).get('logo') or c.get('logo'))
    for field in ('name','sport','league','tier','id'):
        if c.get(field) is None or c.get(field)=='': add(c,field,'','MISSING_VALUE')
# CSV is written outside website source files; neutralise spreadsheet formula prefixes.
def safe(v):
    s=str(v); return "'"+s if s.startswith(('=','+','-','@','\t','\r')) else s
with args.report.open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f); w.writerow(['club_id','club','field','value','status','detail']); w.writerows([[safe(v) for v in row] for row in rows])
print(f'{len(clubs)} records; {len(active)} validated clubs')
for status,count in sorted(Counter(row[4] for row in rows).items()): print(f'{status}: {count}')
print('Report:',args.report.resolve())
