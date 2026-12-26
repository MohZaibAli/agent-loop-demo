# Geometry of the Switch logo, read from the approved drawing. Everything else is built from these pieces.
import re
S='../../switch/'
def paths(f): return dict((m[0],(m[1],m[2])) for m in re.findall(r'<path id="(\w+)" fill="(#\w+)"(?: fill-rule="\w+")? d="([^"]+)"',open(S+f).read()))
G,B,Y='#1E3B2E','#F3EEE2','#F0B64A'
L=paths('lockup.svg'); D=paths('lockup-dark.svg'); M=paths('mark.svg'); MD=paths('mark-dark.svg'); MS=paths('mark-small.svg'); MSD=paths('mark-small-dark.svg')
if __name__=='__main__':
    for n,p in (('L',L),('D',D)): print(n,list(p)); 
    print(re.search(r'viewBox="[^"]+"',open(S+'lockup-dark.svg').read()).group(0))
