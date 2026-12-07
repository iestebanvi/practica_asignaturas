import json, sys
topo = json.load(open(sys.argv[1]))
W, LON0, LON1, LAT0, LAT1 = 1000, -170, 190, 78, -56   # recorte (sin Antártida)
H = round(W * (LAT0 - LAT1) / (LON1 - LON0))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for arc in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in arc:
        x += dx; y += dy
        pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(idx):
    pts = []
    for i in idx:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts
def proj(lon, lat):
    if lon < LON0: lon += 360
    return ((lon - LON0) / (LON1 - LON0) * W, (LAT0 - lat) / (LAT0 - LAT1) * H)
obj = topo['objects'][sys.argv[2]]
noms = sys.argv[3].split(',') if len(sys.argv) > 3 else None
def camins(geoms):
  polys = []
  for g in geoms:
    if g['type'] == 'Polygon': polys.append(g['arcs'])
    elif g['type'] == 'MultiPolygon': polys.extend(g['arcs'])
  return polys
def dibuixa(polys):
 out = []
 for poly in polys:
    for r in poly:
        pts = [proj(*p) for p in ring(r)]
        if all(p[1] > H + 5 for p in pts): continue  # Antártida
        seg = []; prev = None
        cmds = []
        for x, y in pts:
            xi, yi = round(x, 1), round(y, 1)
            if prev and abs(xi - prev[0]) > W / 2:
                cmds.append('M'); 
            elif prev and (xi, yi) == prev: continue
            cmds.append((xi, yi)); prev = (xi, yi)
        d = ''; start = True
        for c in cmds:
            if c == 'M': start = True; continue
            d += ('M' if start else 'L') + f'{c[0]:g} {c[1]:g}'; start = False
        out.append(d + 'Z')
 return ''.join(out)
if noms:
  res = {n: dibuixa(camins([g for g in obj['geometries'] if g['properties']['name'] == n])) for n in noms}
else:
  res = {'ample': W, 'alt': H, 'lon0': LON0, 'lon1': LON1, 'lat0': LAT0, 'lat1': LAT1, 'd': dibuixa(camins(obj['geometries']))}
print(json.dumps(res))
