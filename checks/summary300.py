from pathlib import Path
import csv,statistics as st
rows=[]
for p in sorted(Path('kanit-300').glob('paired.csv')):
 rows+=list(csv.reader(p.open(),delimiter=';'))[1:]
for rnd in ('1','2','all'):
 for n in ('100','500'):
  for version in ('299','300'):
   x=[r for r in rows if r[0]==version and r[2]==n and r[4]!='cancel' and rnd in ('all',r[13])]
   if not x:continue
   def vals(i):return [float(r[i]) for r in x if r[i]]
   slow=[r for r in x if float(r[7])>50]
   print(rnd,n,version,len(x),len(slow),max(vals(7)),round(max(vals(8))/1048576,2),round(max(vals(9))/1024,2),*[round(st.median(vals(i)),2) for i in [6,14,15,16,17,18,22,24]],sum(int(r[21]) for r in slow))
   if rnd=='all' and n=='500':
    for block in ('41','50','81-83','other','slow-no-task','normal'):
     group=[r for r in x if {'41':r[3]=='41','50':r[3]=='50','81-83':81<=int(r[3])<=83,'other':int(r[3]) not in (41,50,81,82,83),'slow-no-task':float(r[7])>50 and r[21]=='0','normal':float(r[7])<=50}[block]]
     if group:print(block,len(group),max(float(r[7]) for r in group),*[round(st.median(float(r[i]) for r in group if r[i]),2) for i in (6,14,15,22,24,8,9)])
