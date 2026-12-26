# lists the caption lines with the least speaking time for their length (possible cut-off audio)
import json,sys
from script import S
r=[]
for s,d in zip(S,json.load(open(sys.argv[1]+'/timing.json'))):
    t=[p.strip() for a,_ in s[2] for p in a.split('|')]
    r+=[(round(len(p)/max(.01,c[2]-c[0]),1),d['id'],round(c[0],1),p) for p,c in zip(t,d['caps'])]
for x in sorted(r,reverse=True)[:7]: print(*x)
