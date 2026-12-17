"""Rebuild the optional reference asset with NumPy and SciPy, offline.
Source: R. Fukuchi, C. Fukuchi & M. Duarte, Figshare 4543435.v5 (CC BY 4.0).
Pass a directory of RBDS...markers.txt files, info.txt (39452932) and
f.json (the Figshare version 5 article API response). No personal data needed.
"""
import csv
import hashlib
import json
from pathlib import Path
import sys
import numpy as np
from scipy.signal import find_peaks

root = Path(sys.argv[1])
manifest = json.loads((root/'f.json').read_text())
assert manifest['doi'] == '10.6084/m9.figshare.4543435.v5'
files = {item['name']: item for item in manifest['files']}
def verify(path, entry):
    assert hashlib.md5(path.read_bytes()).hexdigest() == entry['computed_md5']
info = root/'info.txt'
verify(info, next(f for f in manifest['files'] if f['id'] == 39452932))
with info.open(encoding='latin1') as f:
    eligible = {row['FileName'] for row in csv.DictReader(f, delimiter='\t')
                if row['Level'] == 'Elite' and '42' in row['RaceDist']}
out = []
for rid in ('004','006','010'):
    for speed in (25,35,45):
        name = f'RBDS{rid}runT{speed}markers.txt'
        assert name in eligible, name
        path = root/'raw'/name
        verify(path, files[name])
        with path.open() as f:
            h = f.readline().strip().split('\t')
        cols = [h.index('R.'+point+axis) for point in ('Heel.Top','MT1','MT5') for axis in 'XZY']
        points = np.loadtxt(path, skiprows=1, usecols=cols).reshape(-1,3,3)
        assert points.shape == (4500,3,3)
        heel = points[:,0]
        fore = points[:,1:].mean(1)
        proxy = .4*heel + .6*fore
        peaks = find_peaks(heel[:,0], distance=65, prominence=300)[0]
        cycles = []
        for i,j in zip(peaks,peaks[1:]):
            if not 69 <= j-i <= 142 or not np.isfinite(points[i:j+1]).all():
                continue
            # Close each trace by removing linear treadmill drift in 3D.
            paths = []
            for series in (proxy, heel, fore):
                pts = series[i:j+1] - series[i]
                pts -= np.linspace(0,1,len(pts))[:,None]*pts[-1]
                paths.append(pts/10)
            cycles.append((i,j,paths))
        assert len(cycles) >= 20
        # Keep a real cycle near the median in duration and proxy excursion.
        stats = np.array([[j-i,*np.ptp(p[0],axis=0)] for i,j,p in cycles])
        median = np.median(stats,axis=0)
        rank = np.linalg.norm((stats-median)/median,axis=1)
        i,j,paths = cycles[int(np.argmin(rank))]
        out.append(dict(id=rid,speed=speed/10,file=files[name]['id'],start=int(i),
                        end=int(j),count=len(cycles),spm=round(18000/(j-i),1),
                        paths=np.round(paths,2).tolist()))
        print(rid,speed,len(cycles),i,j,median.round(1))
target = Path(__file__).resolve().parents[1]/'Web'/'reference.json'
target.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')
