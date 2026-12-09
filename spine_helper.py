import os
import re
import json
import gzip
import zlib
import struct
import sqlite3
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
PRIVATE_DIR = os.path.join(ROOT, '_private')
SPINE_INDEX_PATH = os.path.join(PRIVATE_DIR, 'spine-index.json')
SPINE_FILES_PATH = os.path.join(PRIVATE_DIR, 'spine-files.json')
ANIM_CACHE_DIR = os.path.join(PRIVATE_DIR, 'anim-cache')
APK_BASE = r'd:\Download\拳皇98终极之战OL_9.3'
APK_RELEASE = os.path.join(APK_BASE, 'assets', 'release')
APK_DB = os.path.join(APK_BASE, 'kof98_assets.db')

os.makedirs(ANIM_CACHE_DIR, exist_ok=True)

_SPINE_INDEX = None
_SPINE_FILES = None
_SPINE_ALPHA_CACHE = {}
_SPINE_PNG_BY_DIM = None


def _get_spine_files():
    global _SPINE_FILES
    if _SPINE_FILES is None:
        if os.path.exists(SPINE_FILES_PATH):
            with open(SPINE_FILES_PATH, 'r', encoding='utf-8') as f:
                _SPINE_FILES = json.load(f)
        else:
            _SPINE_FILES = {}
    return _SPINE_FILES


def get_spine_index():
    global _SPINE_INDEX
    if _SPINE_INDEX is None:
        if os.path.exists(SPINE_INDEX_PATH):
            with open(SPINE_INDEX_PATH, 'r', encoding='utf-8') as f:
                _SPINE_INDEX = json.load(f)
        else:
            _SPINE_INDEX = {}
    return _SPINE_INDEX


def has_spine_key(key):
    if not key:
        return False
    if key in get_spine_index():
        return True
    sfiles = _get_spine_files()
    return (f'asset/spine/{key}.spb' in sfiles) and (f'asset/spine/{key}.atlas' in sfiles)


def _get_png_by_dim(conn):
    global _SPINE_PNG_BY_DIM
    if _SPINE_PNG_BY_DIM is None:
        _SPINE_PNG_BY_DIM = {}
        for rel, w, h in conn.execute(
            'SELECT rel_path, width, height FROM png_assets WHERE width IS NOT NULL AND height IS NOT NULL'
        ).fetchall():
            _SPINE_PNG_BY_DIM.setdefault((w, h), []).append(rel.replace('\\', '/'))
    return _SPINE_PNG_BY_DIM


class PlaycrabSpineReader:
    def __init__(self, data):
        self.data = data
        self.pos = 0

    def u8(self):
        v = self.data[self.pos]
        self.pos += 1
        return v

    def i32(self):
        v = struct.unpack_from('<i', self.data, self.pos)[0]
        self.pos += 4
        return v

    def f32(self):
        v = struct.unpack_from('<f', self.data, self.pos)[0]
        self.pos += 4
        return round(v, 5)

    def s(self):
        ln = self.i32()
        if ln <= 0:
            return None
        val = self.data[self.pos:self.pos + ln].decode('utf-8', 'replace')
        self.pos += ln
        return val

    def parse(self):
        self.pos = 4
        h = self.s()
        ver = self.s()
        w, h_ = self.f32(), self.f32()
        _noness = self.i32()
        n_bones = self.i32()
        bones = []
        for _ in range(n_bones):
            parent = self.s()
            name = self.s()
            length, x, y, rot, sx, sy = [self.f32() for _ in range(6)]
            _inh_s, _inh_r, _flip_x, _flip_y = self.i32(), self.i32(), self.i32(), self.i32()
            b = {'name': name, 'x': x, 'y': y, 'rotation': rot, 'scaleX': sx, 'scaleY': sy, 'length': length}
            if parent:
                b['parent'] = parent
            bones.append(b)

        has_slots = self.i32()
        n_slots = self.i32() if has_slots else 0
        slots = []
        for _ in range(n_slots):
            bone = self.s()
            name = self.s()
            _color = self.s()
            att = self.s()
            blend = self.s()
            sl = {'name': name, 'bone': bone}
            if att:
                sl['attachment'] = att
            if blend:
                sl['blend'] = blend
            slots.append(sl)

        _n_skins_outer = self.i32()
        n_skins = self.i32()
        skins = {}
        for _ in range(n_skins):
            sname = self.s()
            n_slot_entries = self.i32()
            skin = {}
            for _ in range(n_slot_entries):
                slot_name = self.s()
                n_atts = self.i32()
                for _ in range(n_atts):
                    att_name = self.s()
                    atype = self.i32()
                    if atype == 0:
                        path = self.s() or att_name
                        _unk = self.i32()
                        x, y, sx, sy, rot, aw, ah = [self.f32() for _ in range(7)]
                        _col = self.s()
                        att_obj = {
                            'type': 'region', 'name': path, 'x': x, 'y': y,
                            'scaleX': sx, 'scaleY': sy, 'rotation': rot, 'width': aw, 'height': ah
                        }
                        if _col:
                            att_obj['color'] = _col
                        skin.setdefault(slot_name, {})[att_name] = att_obj
                    elif atype in (2, 3):
                        path = self.s() or att_name
                        _unk = self.i32()
                        n_uvs = self.i32()
                        uvs = [self.f32() for _ in range(n_uvs)]
                        n_tris = self.i32()
                        tris = [self.i32() for _ in range(n_tris)]
                        n_verts = self.i32()
                        verts = [self.f32() for _ in range(n_verts)]
                        n_edges = self.i32()
                        _edges = [self.i32() for _ in range(n_edges)]
                        _hull = self.f32()
                        mw, mh = self.f32(), self.f32()
                        _col = self.s()
                        att_obj = {
                            'type': 'mesh' if atype == 2 else 'skinnedmesh',
                            'name': path, 'uvs': uvs, 'triangles': tris, 'vertices': verts, 'width': mw, 'height': mh
                        }
                        if _col:
                            att_obj['color'] = _col
                        skin.setdefault(slot_name, {})[att_name] = att_obj
                    else:
                        raise ValueError(f'Unhandled attachment type {atype}')
            skins[sname] = skin

        has_ik = self.i32()
        n_ik = self.i32() if has_ik else 0
        for _ in range(n_ik):
            self.s()
            nb = self.i32()
            for _ in range(nb):
                self.s()
            self.s()
            self.i32()
            self.f32()

        has_ev = self.i32()
        n_ev = self.i32() if has_ev else 0
        for _ in range(n_ev):
            self.s(); self.i32(); self.f32(); self.s()

        has_anims = self.i32()
        n_anims = self.i32() if has_anims else 0
        animations = {}

        def read_curve():
            ct = self.i32()
            if ct == 1:
                return 'stepped'
            if ct == 2:
                return [self.f32() for _ in range(4)]
            return None

        for _ in range(n_anims):
            _tl_cnt = self.i32()
            aname = self.s()
            anim = {'slots': {}, 'bones': {}, 'duration': 0.0}
            max_t = 0.0
            has_st = self.i32()
            n_st = self.i32() if has_st else 0
            for _ in range(n_st):
                sname = self.s()
                anim['slots'][sname] = {}
                naf = self.i32()
                if naf:
                    tl = []
                    for _ in range(naf):
                        t = self.f32()
                        if t > max_t: max_t = t
                        tl.append({'time': t, 'name': self.s()})
                    anim['slots'][sname]['attachment'] = tl
                ncf = self.i32()
                if ncf:
                    tl = []
                    for _ in range(ncf):
                        t = self.f32()
                        if t > max_t: max_t = t
                        kf = {'time': t, 'color': self.s()}
                        c = read_curve()
                        if c: kf['curve'] = c
                        tl.append(kf)
                    anim['slots'][sname]['color'] = tl

            has_bt = self.i32()
            n_bt = self.i32() if has_bt else 0
            for _ in range(n_bt):
                bname = self.s()
                anim['bones'][bname] = {}
                nrot = self.i32()
                if nrot:
                    tl = []
                    for _ in range(nrot):
                        t = self.f32()
                        if t > max_t: max_t = t
                        kf = {'time': t, 'angle': self.f32()}
                        c = read_curve()
                        if c: kf['curve'] = c
                        tl.append(kf)
                    anim['bones'][bname]['rotate'] = tl
                ntra = self.i32()
                if ntra:
                    tl = []
                    for _ in range(ntra):
                        t = self.f32()
                        if t > max_t: max_t = t
                        kf = {'time': t, 'x': self.f32(), 'y': self.f32()}
                        c = read_curve()
                        if c: kf['curve'] = c
                        tl.append(kf)
                    anim['bones'][bname]['translate'] = tl
                nsca = self.i32()
                if nsca:
                    tl = []
                    for _ in range(nsca):
                        t = self.f32()
                        if t > max_t: max_t = t
                        kf = {'time': t, 'x': self.f32(), 'y': self.f32()}
                        c = read_curve()
                        if c: kf['curve'] = c
                        tl.append(kf)
                    anim['bones'][bname]['scale'] = tl
                nfx = self.i32()
                for _ in range(nfx): self.f32(); self.i32()
                nfy = self.i32()
                for _ in range(nfy): self.f32(); self.i32()

            has_ik_t = self.i32()
            nik_t = self.i32() if has_ik_t else 0
            for _ in range(nik_t):
                self.s()
                nf = self.i32()
                for _ in range(nf):
                    self.f32(); self.f32(); self.i32(); read_curve()

            has_ffd = self.i32()
            nffd = self.i32() if has_ffd else 0
            for _ in range(nffd):
                _sk = self.s()
                n_s = self.i32()
                for _ in range(n_s):
                    _sl = self.s()
                    n_at = self.i32()
                    for _ in range(n_at):
                        _at = self.s()
                        nf = self.i32()
                        for _ in range(nf):
                            self.f32()
                            _off = self.i32()
                            nv = self.i32()
                            for _ in range(nv): self.f32()
                            read_curve()

            has_do = self.i32()
            ndo = self.i32() if has_do else 0
            for _ in range(ndo):
                self.f32()
                cnt = self.i32()
                for _ in range(cnt): self.s(); self.i32()

            has_ev2 = self.i32()
            nev = self.i32() if has_ev2 else 0
            sounds = []
            for _ in range(nev):
                et = self.f32()
                en = self.s()
                self.i32(); self.f32()
                es = self.s()
                for blob in (en, es):
                    if blob:
                        for sm in re.finditer(r'\{SOUND:name="([^"]+)"\}', blob):
                            sounds.append({'t': round(et, 4), 'name': sm.group(1)})
            if sounds:
                anim['sounds'] = sounds

            anim['duration'] = round(max_t, 4)
            animations[aname] = anim

        return {
            'skeleton': {'hash': h, 'spine': ver, 'width': w, 'height': h_},
            'bones': bones, 'slots': slots, 'skins': skins, 'animations': animations
        }


def _load_single_spine_from_reslib(key):
    sfiles = _get_spine_files()
    spb_rel = sfiles.get(f'asset/spine/{key}.spb')
    atlas_rel = sfiles.get(f'asset/spine/{key}.atlas')
    if not spb_rel or not atlas_rel:
        return None
    spb_path = os.path.join(APK_RELEASE, spb_rel)
    atlas_path = os.path.join(APK_RELEASE, atlas_rel)
    if not os.path.exists(spb_path) or not os.path.exists(atlas_path):
        return None

    dec = zlib.decompress(open(spb_path, 'rb').read()[16:])
    skel_data = PlaycrabSpineReader(dec).parse()

    regions = {}
    matched = {}
    page_idx = 0
    cur_aid = None
    cur_reg = None

    with open(atlas_path, 'r', encoding='utf-8', errors='ignore') as f:
        for raw_line in f:
            line = raw_line.rstrip('\r\n')
            if not line.strip():
                cur_aid = None
                cur_reg = None
                continue
            if cur_aid is None:
                page_name = line.strip()
                page_idx += 1
                cur_aid = str(page_idx)
                png_rel = sfiles.get(page_name)
                if png_rel:
                    matched[cur_aid] = '/anim-png/' + png_rel.replace('\\', '/')
                cur_reg = None
                continue
            is_indented = line.startswith((' ', '\t'))
            s = line.strip()
            if not is_indented and ':' not in s:
                cur_reg = s
                regions[cur_reg] = {
                    'aid': cur_aid, 'x': 0, 'y': 0, 'w': 0, 'h': 0,
                    'ow': 0, 'oh': 0, 'ox': 0, 'oy': 0, 'rot': False
                }
            elif is_indented and cur_reg and ':' in s:
                k, v = [p.strip() for p in s.split(':', 1)]
                r = regions[cur_reg]
                if k == 'rotate':
                    r['rot'] = (v.lower() == 'true')
                elif k == 'xy':
                    parts = [int(p.strip()) for p in v.split(',')]
                    r['x'], r['y'] = parts[0], parts[1]
                elif k == 'size':
                    parts = [int(p.strip()) for p in v.split(',')]
                    r['w'], r['h'] = parts[0], parts[1]
                elif k == 'orig':
                    parts = [int(p.strip()) for p in v.split(',')]
                    r['ow'], r['oh'] = parts[0], parts[1]
                elif k == 'offset':
                    parts = [int(p.strip()) for p in v.split(',')]
                    r['ox'], r['oy'] = parts[0], parts[1]

    return {
        'spine': skel_data,
        'regions': regions,
        'matched': matched,
    }


def get_spine_anim(key, base_key=None):
    cache_tag = f'{key}__{base_key}' if base_key and base_key != key else key
    cache_file = os.path.join(ANIM_CACHE_DIR, f'spine_v5_{cache_tag}.json.gz')
    if os.path.exists(cache_file):
        with gzip.open(cache_file, 'rt', encoding='utf-8') as f:
            return json.load(f)

    # Prefer exact reslib+update.sql lookup
    exact = _load_single_spine_from_reslib(key)
    if exact:
        skel_data = exact['spine']
        regions = exact['regions']
        matched = exact['matched']
    else:
        idx = get_spine_index()
        entry = idx.get(key)
        if not entry:
            return None

    idx = get_spine_index()
    if not exact:
        spb_path = entry['spb']
        if not os.path.exists(spb_path) or not os.path.exists(APK_DB):
            return None

        dec = zlib.decompress(open(spb_path, 'rb').read()[16:])
        skel_data = PlaycrabSpineReader(dec).parse()

        # Gather all attachment region names
        att_names = set()
        for sk in skel_data['skins'].values():
            for sl in sk.values():
                for at in sl.values():
                    if at.get('name'):
                        att_names.add(at['name'])

        conn = sqlite3.connect(APK_DB)
        cur = conn.cursor()
        regions = {}
        atlases = {}

        if att_names:
            names_list = sorted(att_names)
            for i in range(0, len(names_list), 400):
                chunk = names_list[i:i + 400]
                ph = ','.join('?' for _ in chunk)
                rows = cur.execute(
                    f'''
                    SELECT r.atlas_id, r.region_name, r.x, r.y, r.w, r.h, r.orig_w, r.orig_h, r.off_x, r.off_y, r.rotated,
                           a.char_prefix, a.width, a.height
                    FROM spine_regions r
                    JOIN spine_atlases a ON a.id = r.atlas_id
                    WHERE r.region_name IN ({ph})
                    ''',
                    chunk,
                ).fetchall()
                for aid, rname, x, y, w, h, ow, oh, ox, oy, rot, prefix, aw, ah in rows:
                    if rname not in regions or prefix == key:
                        regions[rname] = {
                            'aid': str(aid), 'x': x, 'y': y, 'w': w, 'h': h,
                            'ow': ow, 'oh': oh, 'ox': ox, 'oy': oy, 'rot': bool(rot)
                        }
                        atlases.setdefault(str(aid), {'w': aw or 1024, 'h': ah or 1024, 'rects': []})
                        atlases[str(aid)]['rects'].append((x, y, w, h, bool(rot)))

        by_dim = _get_png_by_dim(conn)
        matched = {}
        for aid, info in atlases.items():
            cands = by_dim.get((info['w'], info['h']), [])
            rects = info['rects'][:15]
            best_rel, best_score = None, -1.0
            for rel in cands:
                cached_a = _SPINE_ALPHA_CACHE.get(rel)
                if cached_a is None:
                    fp = os.path.join(APK_BASE, rel)
                    try:
                        im = Image.open(fp).convert('RGBA')
                        alpha = im.getchannel('A')
                        cached_a = (im.size[0], im.size[1], alpha.tobytes())
                        _SPINE_ALPHA_CACHE[rel] = cached_a
                    except Exception:
                        continue
                W, H, abytes = cached_a
                in_hits = out_clean = out_total = 0
                for rx, ry, rw, rh, rot in rects:
                    sw, sh = (rh, rw) if rot else (rw, rh)
                    pts = [
                        (rx + sw // 2, ry + sh // 2),
                        (rx + sw // 4, ry + sh // 4),
                        (rx + (3 * sw) // 4, ry + (3 * sh) // 4),
                    ]
                    if any(0 <= px < W and 0 <= py < H and abytes[py * W + px] > 15 for px, py in pts):
                        in_hits += 1
                    cx, cy = min(W - 1, max(0, rx + sw // 2)), min(H - 1, max(0, ry + sh // 2))
                    for bx, by in [(rx - 1, cy), (rx + sw, cy), (cx, ry - 1), (cx, ry + sh)]:
                        if 0 <= bx < W and 0 <= by < H:
                            out_total += 1
                            if abytes[by * W + bx] <= 10:
                                out_clean += 1
                in_r = in_hits / max(1, len(rects))
                cl_r = (out_clean / out_total) if out_total else 0
                score = in_r * 0.45 + cl_r * 0.55
                if score > best_score:
                    best_score = score
                    best_rel = rel
                    if in_r >= 0.92 and cl_r >= 0.96:
                        break
            if best_rel:
                matched[aid] = '/anim-png/' + best_rel.replace('decoded_png/', '')

        conn.close()

    txb = _load_single_spine_from_reslib(f'{key}txb') or _load_single_spine_from_reslib(f'{key}xb') or _load_single_spine_from_reslib(f'{key}txb1')
    txf = _load_single_spine_from_reslib(f'{key}txf') or _load_single_spine_from_reslib(f'{key}xf') or _load_single_spine_from_reslib(f'{key}txf1') or _load_single_spine_from_reslib(f'{key}tx')
    if not txb and base_key and base_key != key:
        txb = _load_single_spine_from_reslib(f'{base_key}txb') or _load_single_spine_from_reslib(f'{base_key}xb') or _load_single_spine_from_reslib(f'{base_key}txb1')
    if not txf and base_key and base_key != key:
        txf = _load_single_spine_from_reslib(f'{base_key}txf') or _load_single_spine_from_reslib(f'{base_key}xf') or _load_single_spine_from_reslib(f'{base_key}txf1') or _load_single_spine_from_reslib(f'{base_key}tx')

    payload = {
        'type': 'spine',
        'key': key,
        'anim_names': sorted(skel_data['animations'].keys()),
        'spine': skel_data,
        'regions': regions,
        'matched': matched,
        'txb': txb,
        'txf': txf,
    }
    with gzip.open(cache_file, 'wt', encoding='utf-8', compresslevel=6) as f:
        json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    return payload
