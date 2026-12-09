import os
import re
import json
import gzip
import struct
import sqlite3
import plistlib

ROOT = os.path.dirname(os.path.abspath(__file__))
PRIVATE_DIR = os.path.join(ROOT, '_private')
ANIM_INDEX_PATH = os.path.join(PRIVATE_DIR, 'anim-index.json')
ANIM_CACHE_DIR = os.path.join(PRIVATE_DIR, 'anim-cache')
APK_BASE = r'd:\Download\拳皇98终极之战OL_9.3'
APK_DB = os.path.join(APK_BASE, 'kof98_assets.db')
APK_RESLIB = os.path.join(APK_BASE, 'assets', 'reslib')
APK_UPDATE_SQL = os.path.join(APK_BASE, 'assets', 'update.sql')
APK_RELEASE = os.path.join(APK_BASE, 'assets', 'release')
APK_DECODED_PNG = os.path.join(APK_BASE, 'decoded_png')

os.makedirs(ANIM_CACHE_DIR, exist_ok=True)

_ANIM_INDEX = None
_RESLIB_CACHE = None


def get_anim_index():
    global _ANIM_INDEX
    if _ANIM_INDEX is None:
        if os.path.exists(ANIM_INDEX_PATH):
            with open(ANIM_INDEX_PATH, 'r', encoding='utf-8') as f:
                _ANIM_INDEX = json.load(f)
        else:
            _ANIM_INDEX = {'by_key': {}, 'slug_to_key': {}}
    return _ANIM_INDEX


def _get_reslib_maps():
    global _RESLIB_CACHE
    if _RESLIB_CACHE is not None:
        return _RESLIB_CACHE
    fn_to_url = {}
    url_to_fn = {}
    by_base = {}
    if os.path.exists(APK_RESLIB):
        conn = sqlite3.connect(APK_RESLIB)
        try:
            tbls = [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()]
            ver_tbl = next((t for t in tbls if t.startswith('version_')), None)
            if ver_tbl:
                for fn, url in conn.execute(f'SELECT filename, url FROM {ver_tbl}'):
                    fn_to_url[fn] = url
        finally:
            conn.close()
    if os.path.exists(APK_UPDATE_SQL):
        with open(APK_UPDATE_SQL, 'r', encoding='utf-8', errors='ignore') as f:
            upd_txt = f.read()
        for m in re.finditer(
            r"\('([^']*)','([^']*)','\d+','[^']*','([^']*)',\d+\)",
            upd_txt,
        ):
            _, fn, url = m.groups()
            fn_to_url[fn] = url
    for fn, url in fn_to_url.items():
        norm_url = url.replace('\\', '/')
        url_to_fn[norm_url] = fn
        by_base.setdefault(os.path.basename(fn), []).append((fn, norm_url))
    _RESLIB_CACHE = (fn_to_url, url_to_fn, by_base)
    return _RESLIB_CACHE


def _parse_pair_ints(s):
    if not s or not isinstance(s, str):
        return None
    nums = re.findall(r'-?\d+', s)
    return (int(nums[0]), int(nums[1])) if len(nums) >= 2 else None


def _parse_rect_ints(s):
    if not s or not isinstance(s, str):
        return None
    nums = re.findall(r'-?\d+', s)
    return (int(nums[0]), int(nums[1]), int(nums[2]), int(nums[3])) if len(nums) >= 4 else None


class BMCXReader:
    def __init__(self, data):
        self.data = data
        self.pos = 16

    def read_u8(self):
        v = self.data[self.pos]
        self.pos += 1
        return v

    def read_int(self):
        tag = self.read_u8()
        if tag == 0x42:
            return self.read_u8()
        if tag == 0x69:
            v = struct.unpack_from('<H', self.data, self.pos)[0]
            self.pos += 2
            return v
        if tag == 0x49:
            v = struct.unpack_from('<I', self.data, self.pos)[0]
            self.pos += 4
            return v
        raise ValueError(f'Unknown int tag {tag:#x}')

    def read_val(self):
        tag = self.read_u8()
        if tag == 0x42:
            return self.read_u8()
        if tag == 0x69:
            v = struct.unpack_from('<H', self.data, self.pos)[0]
            self.pos += 2
            return v
        if tag == 0x49:
            v = struct.unpack_from('<I', self.data, self.pos)[0]
            self.pos += 4
            return v
        if tag == 0x64:
            v = struct.unpack_from('<f', self.data, self.pos)[0]
            self.pos += 4
            return round(v, 5)
        if tag == 0x44:
            v = struct.unpack_from('<d', self.data, self.pos)[0]
            self.pos += 8
            return round(v, 5)
        if tag == 0x73:
            ln = self.read_int()
            s = self.data[self.pos:self.pos + ln].decode('utf-8', 'replace')
            self.pos += ln
            return s
        if tag == 0x61:
            cnt = self.read_int()
            d = {}
            for _ in range(cnt):
                k = self.read_val()
                d[str(k)] = self.read_val()
            return d
        if tag in (0x41, 0x6c):
            cnt = self.read_int()
            return [self.read_val() for _ in range(cnt)]
        if tag == 0x54:
            return True
        if tag == 0x46:
            return False
        raise ValueError(f'Unknown tag {tag:#x}')


def has_bmcx_key(key):
    if not key:
        return False
    idx = get_anim_index()
    if key in idx.get('by_key', {}):
        return True
    fn_to_url, _, _ = _get_reslib_maps()
    return f'asset/anim/{key}.animxml.bobj' in fn_to_url


def get_fighter_anim(key):
    idx = get_anim_index()
    entry = idx.get('by_key', {}).get(key)
    if entry:
        bobj_path = entry['bobj']
        cn_name = entry.get('cn', '')
    else:
        fn_to_url, _, _ = _get_reslib_maps()
        u = fn_to_url.get(f'asset/anim/{key}.animxml.bobj')
        if not u:
            return None
        bobj_path = os.path.join(APK_RELEASE, u.replace('/', os.sep))
        cn_name = key

    cache_file = os.path.join(ANIM_CACHE_DIR, f'bmcx_v2_{key}.json.gz')
    if os.path.exists(cache_file):
        with gzip.open(cache_file, 'rt', encoding='utf-8') as f:
            return json.load(f)

    if not os.path.exists(bobj_path) or not os.path.exists(APK_DB):
        return None

    with open(bobj_path, 'rb') as f:
        data = f.read()
    obj = BMCXReader(data).read_val()
    symbols = obj.get('6', {})

    bmcx_pngs = sorted(
        set(v.get('9') for v in symbols.values() if isinstance(v, dict) and v.get('8') == 'bitmap' and v.get('9'))
    )

    conn = sqlite3.connect(APK_DB)
    cur = conn.cursor()
    plist_frames = {}
    sheets = {}

    if bmcx_pngs:
        placeholders = ','.join('?' for _ in bmcx_pngs)
        rows = cur.execute(
            f'''
            SELECT f.sheet_id, f.frame_name, f.x, f.y, f.w, f.h, f.rotated, s.plist_path, s.texture_name
            FROM sprite_frames f
            JOIN sprite_sheets s ON s.id = f.sheet_id
            WHERE f.frame_name IN ({placeholders})
            ''',
            bmcx_pngs,
        ).fetchall()
        for sid, fname, x, y, w, h, rot, plist_path, tex_name in rows:
            plist_frames[fname] = {'sid': str(sid), 'x': x, 'y': y, 'w': w, 'h': h, 'rot': bool(rot)}
            sheets.setdefault(str(sid), {'plist_path': plist_path or '', 'texture_name': tex_name or ''})

    conn.close()

    fn_to_url, url_to_fn, by_base = _get_reslib_maps()
    matched = {}
    for sid, info in sheets.items():
        rel_pp = info['plist_path'].replace('\\', '/')
        if rel_pp.startswith('assets/release/'):
            rel_pp = rel_pp[len('assets/release/'):]
        plist_fn = url_to_fn.get(rel_pp)
        tn = info['texture_name']
        png_url = None
        if plist_fn and plist_fn.endswith('.plist'):
            png_url = fn_to_url.get(plist_fn[:-6] + '.png')
        if not png_url and tn:
            png_url = fn_to_url.get(f'asset/anim/{tn}') or fn_to_url.get(f'asset/spine/{tn}')
            if not png_url:
                base_hits = [u for fn, u in by_base.get(tn, []) if fn.endswith('.png')]
                if len(base_hits) == 1:
                    png_url = base_hits[0]
        if png_url:
            norm_png = png_url.replace('\\', '/')
            if os.path.isfile(os.path.join(APK_DECODED_PNG, norm_png.replace('/', os.sep))):
                matched[sid] = '/anim-png/' + norm_png

        plist_url = fn_to_url.get(plist_fn) if plist_fn else None
        if plist_url:
            plist_fp = os.path.join(APK_RELEASE, plist_url.replace('/', os.sep))
            if os.path.isfile(plist_fp):
                try:
                    with open(plist_fp, 'rb') as pf:
                        pl = plistlib.load(pf)
                    frames_dict = pl.get('frames', {})
                    for fname, fmeta in plist_frames.items():
                        if fmeta['sid'] != sid:
                            continue
                        fd = frames_dict.get(fname)
                        if not fd:
                            continue
                        ss = _parse_pair_ints(fd.get('sourceSize'))
                        scr = _parse_rect_ints(fd.get('sourceColorRect'))
                        if ss and scr and (ss[0] != fmeta['w'] or ss[1] != fmeta['h'] or scr[0] or scr[1]):
                            fmeta['ow'], fmeta['oh'] = ss[0], ss[1]
                            fmeta['scx'], fmeta['scy'] = scr[0], scr[1]
                except Exception:
                    pass

    mc_names = sorted(
        [k for k, v in symbols.items() if isinstance(v, dict) and v.get('8') != 'bitmap' and '16' in v]
    )

    payload = {
        'key': key,
        'cn': cn_name,
        'mc_names': mc_names,
        'symbols': symbols,
        'plist': plist_frames,
        'matched': matched,
    }
    with gzip.open(cache_file, 'wt', encoding='utf-8', compresslevel=6) as f:
        json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    return payload
