"""Swap the carousel palette (green) for the Crestview maroon / tan / cream brand palette."""
import re,sys
HEX={'07251f':'75161e','041a16':'3a0a0f','0d3229':'85222b','eaf9e1':'faf6f0','a9c9bb':'e8d3c8',
     'e7c27d':'d6b47f','b8924a':'a9834f','f5f0e6':'faf6f0','10261f':'561219','5b6b64':'7b655a'}
def rgb(h):return ','.join(str(int(h[i:i+2],16)) for i in (0,2,4))
RGB={rgb(k):rgb(v) for k,v in HEX.items()}
for f in sys.argv[1:]:
    s=open(f).read()
    for k,v in HEX.items(): s=re.sub('#'+k+r'\b','#'+v,s,flags=re.I)
    s=re.sub(r'rgba\((\d+,\d+,\d+),',lambda m:'rgba('+RGB.get(m.group(1),m.group(1))+',',s)
    open(f,'w').write(s)
