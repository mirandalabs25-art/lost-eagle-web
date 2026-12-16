# Publica la Beta 3 de Lost Eagle en here.now (anónimo, temporal). Receta: Obsidian/resources/publicar-web-temporal-here-now.md
# Uso (desde paginas web de Rodrigo/lost-eagle): python beta/publicar-here-now.py . [--solo-lista] [--actualizar] [--raiz] [--versionar] [--clave=archivo.json]
# --actualizar sube una versión nueva al MISMO enlace (clave en ~/.herenow/lost-eagle-beta3.json, fuera del vault).
import sys, re, json, mimetypes, hashlib, concurrent.futures, urllib.request as u, urllib.error as e
from pathlib import Path
R = Path(sys.argv[1]).resolve(); B = R / 'beta'
# --pagina=cuatro.html publica otra beta (por defecto tres.html); sus CSS y JS se leen de la propia página
PAGINA = next((x.split('=', 1)[1] for x in sys.argv if x.startswith('--pagina=')), 'tres.html')
textos = [B / 'tres.html', B / 'css/beta.css', R / 'assets/css/style.css', R / 'assets/vendor/lenis.css'] + \
         [B / 'js' / n for n in ['portada3.js', 'cinta.js', 'galeria.js', 'visor.js', 'globo3.js', 'tierra3.js', 'tierra.js', 'estrellas.js', 'main.js', 'ui.js']]
EXT = r'(?:webp|jpg|jpeg|png|svg|gif|mp4|webm|js|mjs|css|json|woff2?|ttf|ico)'
pat = re.compile(r'''["'(\s]([^"'()\s,]+?\.''' + EXT + r''')(?:\?[^"'()\s]*)?(?=["')\s,])''')
if PAGINA != 'tres.html':
    _h = (B / PAGINA).read_text(encoding='utf8')
    textos = [B / PAGINA, R / 'assets/css/style.css', R / 'assets/vendor/lenis.css'] + \
             [B / m for m in re.findall(r'''(?:src|href)="((?:js|css)/[^"?]+)"''', _h)] + [B / 'js' / n for n in ['visor.js', 'estrellas.js', 'main.js', 'tierra.js', 'tierra3.js', 'portada3.js']]
    textos = [t for t in dict.fromkeys(textos) if t.is_file()]
archivos = {B / PAGINA}
for t in textos:
    s = t.read_text(encoding='utf8')
    for m in pat.findall(s):
        if m.startswith(('http', '//', 'data:')) or '$' in m or '{' in m: continue
        for base in (B, t.parent):
            p = (base / m).resolve()
            if p.is_file() and R in p.parents: archivos.add(p)
archivos |= {p.resolve() for p in (B / 'media/cinta').iterdir() if p.is_file()}
# también lo que importan los JS incluidos (p. ej. three.module.min.js → three.core.min.js)
imp = re.compile(r'''(?:from|import)\s*\(?\s*["'](\.{1,2}/[^"']+\.m?js)["']''')
pend = [p for p in archivos if p.suffix in ('.js', '.mjs')]
while pend:
    f = pend.pop()
    for m in imp.findall(f.read_text(encoding='utf8', errors='ignore')):
        q = (f.parent / m).resolve()
        if q.is_file() and R in q.parents and q not in archivos: archivos.add(q); pend.append(q)
faltan = []
for t in textos:
    if not t.is_file(): faltan.append(str(t))
# fuera los archivos de trabajo que algún comentario pueda nombrar (generador, servidor local, este script)
NO_SUBIR = {'beta/construir.js', 'beta/construir4.js', 'beta/ver.js', 'beta/publicar-here-now.py'}
archivos = {p for p in archivos if p.relative_to(R).as_posix() not in NO_SUBIR and p.suffix not in ('.py', '.md')}
rel = {p.relative_to(R).as_posix(): p for p in archivos}
# --raiz: la página va en el index del sitio (beta/X → X, beta/tres.html → index.html; assets/ queda igual:
#         «../assets» desde la raíz apunta a /assets, así que no hay que tocar ninguna ruta)
RAIZ = '--raiz' in sys.argv
def destino(k):
    if not RAIZ: return k
    if k == 'beta/' + PAGINA: return 'index.html'
    return k[5:] if k.startswith('beta/') else k
# --versionar: cada referencia a un archivo propio lleva ?v=<huella de su contenido>; así el navegador nunca mezcla
#              archivos viejos guardados en caché con los nuevos (here.now guarda JS y CSS hasta 1 h + 24 h)
VERSIONAR = '--versionar' in sys.argv
CLAVE = next((x.split('=', 1)[1] for x in sys.argv if x.startswith('--clave=')), 'lost-eagle-beta3.json')
idx = b'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><meta http-equiv="refresh" content="0; url=beta/tres.html"><title>Lost Eagle \xc2\xb7 Beta 3</title></head><body><a href="beta/tres.html">Lost Eagle \xc2\xb7 Beta 3</a></body></html>'
contenido = {k: v.read_bytes() for k, v in sorted(rel.items())}
if VERSIONAR:
    pat_v = re.compile(r'''(["'(\s])([^"'()\s,?]+?\.''' + EXT + r''')(?=["')\s,])''')
    texto = [k for k in contenido if k.endswith(('.html', '.css', '.js'))]
    def resolver(k, m):
        if m.startswith(('http', '//', 'data:')) or '$' in m or '{' in m: return None
        for base in (B, rel[k].parent):
            q = (base / m).resolve()
            if q.is_file() and R in q.parents:
                kk = q.relative_to(R).as_posix()
                if kk in contenido: return kk
        return None
    huella = {k: hashlib.sha256(d).hexdigest()[:8] for k, d in contenido.items()}
    nuevo = dict(contenido)
    for _ in range(8):
        for k in texto:
            t = contenido[k].decode('utf8')
            nuevo[k] = pat_v.sub(lambda mm: mm.group(1) + mm.group(2) + ('?v=' + huella[r] if (r := resolver(k, mm.group(2))) else ''), t).encode('utf8')
        nh = {k: hashlib.sha256(d).hexdigest()[:8] for k, d in nuevo.items()}
        if nh == huella: break
        huella = nh
    contenido = nuevo
files = {destino(k): d for k, d in contenido.items()}
if not RAIZ: files['index.html'] = idx
total = sum(map(len, files.values()))
print(len(files), 'archivos,', round(total / 1048576, 1), 'MB', '| faltan:', faltan or 'ninguno')
carpeta = next((x.split('=', 1)[1] for x in sys.argv if x.startswith('--a-carpeta=')), None)
if carpeta:  # prueba en seco: escribe el sitio tal cual se publicaría
    for k, d in files.items():
        q = Path(carpeta) / k; q.parent.mkdir(parents=True, exist_ok=True); q.write_bytes(d)
    print('escrito en', carpeta); sys.exit()
if '--solo-lista' in sys.argv:
    for k in files: print(' ', k, round(len(files[k]) / 1024), 'KB')
    sys.exit()

def req(url, method, data, headers, t=120):
    try:
        with u.urlopen(u.Request(url, data, headers, method=method), timeout=t) as r: return r.read()
    except e.HTTPError as ex: raise RuntimeError((ex.code, ex.read()[:250])) from None
H = {'Content-Type': 'application/json', 'X-HereNow-Client': 'claude-code'}
cuerpo = json.dumps({'files': [{'path': n, 'size': len(d), 'contentType': mimetypes.guess_type(n)[0] or ('image/webp' if n.endswith('.webp') else 'application/octet-stream')} for n, d in files.items()]}).encode()
j = None
clave = Path.home() / '.herenow' / CLAVE
previo = json.loads(clave.read_text(encoding='utf8')) if clave.is_file() else None
if '--actualizar' in sys.argv and previo and previo.get('claimToken'):
    slug = previo['siteUrl'].split('//')[1].split('.')[0]
    try:
        # sitio anónimo: el claimToken va en el cuerpo JSON, no como cabecera Authorization (respuesta 401 de here.now, 15/12/2026)
        cuerpo_act = json.dumps(dict(json.loads(cuerpo), claimToken=previo['claimToken'])).encode()
        j = json.loads(req('https://here.now/api/v1/publish/' + slug, 'PUT', cuerpo_act, H))
        j.setdefault('siteUrl', previo['siteUrl']); j.setdefault('claimToken', previo['claimToken'])
        print('actualizando el mismo sitio:', slug, '| claves de respuesta:', sorted(k for k in j if 'token' not in k.lower()))
    except Exception as ex: print('no se pudo actualizar el sitio anterior:', str(ex)[:200]); j = None
if not j:
    for api in ('https://here.now', 'https://api.here.now'):
        try: j = json.loads(req(api + '/api/v1/publish', 'POST', cuerpo, H)); break
        except Exception as ex: print('intento fallido en', api, str(ex)[:160])
if not j: sys.exit('No se pudo crear la publicación')
up = j['upload']
def put(t): req(t['url'], 'PUT', files[t['path']], t['headers'], 300)
with concurrent.futures.ThreadPoolExecutor(5) as pool: list(pool.map(put, up['uploads']))
fin = json.loads(req(up['finalizeUrl'], 'POST', json.dumps({'versionId': up['versionId'], 'claimToken': j.get('claimToken')}).encode(),
                     H | ({'Authorization': 'Bearer ' + j['claimToken']} if j.get('claimToken') else {})))
# El token para actualizar va fuera del vault y del proyecto; nunca se imprime
clave.parent.mkdir(exist_ok=True)
clave.write_text(json.dumps({'siteUrl': j['siteUrl'], 'expiresAt': j.get('expiresAt') or (previo or {}).get('expiresAt'), 'claimToken': j.get('claimToken'), 'claimUrl': j.get('claimUrl') or (previo or {}).get('claimUrl')}), encoding='utf8')
print('URL:', j['siteUrl'], '| en vivo:', fin.get('isLive'), '| vence:', j.get('expiresAt'))
base = j['siteUrl'].rstrip('/') + '/'
for n in [destino(x) for x in ['beta/' + PAGINA, 'beta/css/beta.css', 'assets/css/style.css'] + [k for k in rel if k.startswith('beta/js/') and k.split('/')[-1][:5] in ('cinta', 'globo', 'porta')][:3]]:
    rem = req(base + n, 'GET', None, {'User-Agent': 'Mozilla/5.0'}, 60)
    print(' ', n, 'OK' if hashlib.sha256(rem).hexdigest() == hashlib.sha256(files[n]).hexdigest() else 'DIFERENTE')
