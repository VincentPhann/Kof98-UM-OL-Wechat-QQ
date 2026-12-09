import { escapeHtml } from '../utils.js';

let _indexCache = null;
let _soundIdxCache = null;

async function fetchAnimIndex() {
  if (_indexCache) return _indexCache;
  const res = await fetch('/api/anim-index');
  if (!res.ok) throw new Error('Không tải được danh sách animation');
  _indexCache = await res.json();
  return _indexCache;
}

async function fetchSoundIndex() {
  if (_soundIdxCache) return _soundIdxCache;
  try {
    const res = await fetch('/api/sound-index');
    _soundIdxCache = res.ok ? await res.json() : {};
  } catch (_) {
    _soundIdxCache = {};
  }
  return _soundIdxCache;
}

export function renderAnimViewerSection(fighter) {
  return `
    <section id="apk-anim-section" class="rounded-2xl border border-rose-500/40 bg-arcade-800 p-4 sm:p-5 shadow-xl space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-arcade-700">
        <div class="flex items-center gap-3">
          <span class="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-xl shrink-0">🎬</span>
          <div>
            <span class="inline-block px-2 py-0.5 rounded text-[10px] font-black tracking-wider uppercase bg-rose-500/20 text-rose-300 border border-rose-500/30 mb-0.5">REVIEW SKILL & ANIMATION</span>
            <h2 class="text-base sm:text-lg font-black text-white">${escapeHtml(fighter.name)}</h2>
          </div>
        </div>

        <div id="apk-anim-controls" class="flex flex-wrap items-center gap-2">
          <button id="apk-anim-load-btn" type="button" class="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-black shadow cursor-pointer">▶ Tải & Xem Animation</button>
          <select id="apk-anim-speed" class="px-2.5 py-1.5 rounded-xl bg-arcade-950 border border-arcade-600 text-xs font-bold text-slate-200">
            <option value="0.5">0.5x</option>
            <option value="1" selected>1x</option>
            <option value="1.5">1.5x</option>
          </select>
          <select id="apk-anim-zoom" class="px-2.5 py-1.5 rounded-xl bg-arcade-950 border border-arcade-600 text-xs font-bold text-slate-200">
            <option value="0.4">Zoom 0.4x</option>
            <option value="0.55" selected>Zoom 0.55x</option>
            <option value="0.75">Zoom 0.75x</option>
            <option value="1.0">Zoom 1.0x</option>
          </select>
          <button id="apk-anim-toggle" type="button" class="px-3 py-1.5 rounded-xl bg-arcade-900 border border-arcade-600 hover:bg-arcade-700 text-white text-xs font-black cursor-pointer">⏸ Tạm dừng</button>
          <button id="apk-audio-mute" type="button" class="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 text-amber-300 text-xs font-black cursor-pointer">🔊 Âm thanh</button>
        </div>
      </div>

      <div id="apk-anim-empty" class="hidden py-4 text-center text-xs text-slate-400">
        Chưa có dữ liệu animation trong gói APK/Hot-update cho võ sĩ này.
      </div>

      <div id="apk-anim-body" class="space-y-3">
        <div id="apk-anim-skins" class="hidden flex flex-wrap items-center gap-1.5 pb-2 border-b border-arcade-700/70"></div>
        <div id="apk-anim-moves" class="flex flex-wrap gap-1.5"></div>

        <div class="relative rounded-2xl overflow-hidden border border-arcade-700 bg-gradient-to-b from-slate-950 via-[#1a1026] to-slate-950 flex flex-col items-center">
          <div id="apk-anim-loading" class="hidden absolute inset-0 z-10 bg-black/70 flex items-center justify-center text-sm font-bold text-rose-300">
            ⏳ Đang tải animation của ${escapeHtml(fighter.name)}...
          </div>
          <canvas id="apk-anim-canvas" width="760" height="460" class="w-full max-w-[660px] h-auto block"></canvas>
        </div>
      </div>
    </section>
  `;
}

export async function mountAnimViewer(root, fighter) {
  const canvas = root.querySelector('#apk-anim-canvas');
  const controlsEl = root.querySelector('#apk-anim-controls');
  const emptyEl = root.querySelector('#apk-anim-empty');
  const bodyEl = root.querySelector('#apk-anim-body');
  const movesWrap = root.querySelector('#apk-anim-moves');
  const skinsWrap = root.querySelector('#apk-anim-skins');
  const loadingEl = root.querySelector('#apk-anim-loading');
  const speedSel = root.querySelector('#apk-anim-speed');
  const zoomSel = root.querySelector('#apk-anim-zoom');
  const toggleBtn = root.querySelector('#apk-anim-toggle');
  const loadBtn = root.querySelector('#apk-anim-load-btn');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let animData = null;
  let images = {};
  let txbImages = {};
  let txfImages = {};
  let curMC = '';
  let frame = 1;
  let spineTime = 0;
  let last = 0;
  let lastSpineMs = performance.now();
  let paused = false;
  let rafId = null;

  // ---- BMCX HELPERS ----
  function parsePair(s, defX = 0, defY = 0) {
    if (!s || typeof s !== 'string') return [defX, defY];
    const m = s.match(/[-\d.]+/g);
    return m && m.length >= 2 ? [parseFloat(m[0]), parseFloat(m[1])] : [defX, defY];
  }

  function drawBitmap(sym) {
    const pf = animData.plist[sym['9']];
    if (!pf) return;
    const img = images[pf.sid];
    if (!img || !img.complete || !img.naturalWidth) return;
    const [ax, ay] = parsePair(sym['10'], 0, 0);
    const sw = pf.rot ? pf.h : pf.w;
    const sh = pf.rot ? pf.w : pf.h;
    const fullW = ax < -1 ? -ax * 2 : (pf.ow || pf.w);
    const fullH = ay < -1 ? -ay * 2 : (pf.oh || pf.h);
    const ow = pf.ow || pf.w;
    const oh = pf.oh || pf.h;
    const scX = ow ? fullW / ow : 1;
    const scY = oh ? fullH / oh : 1;
    const dw = pf.w * scX;
    const dh = pf.h * scY;
    const offX = (pf.scx || 0) * scX;
    const botTrim = pf.oh ? Math.max(0, oh - (pf.scy || 0) - pf.h) : 0;
    const offY = botTrim * scY;
    ctx.save();
    ctx.translate(ax + offX, -(ay + offY));
    if (pf.rot) {
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(img, pf.x, pf.y, sw, sh, 0, 0, dh, dw);
    } else {
      ctx.drawImage(img, pf.x, pf.y, sw, sh, 0, -dh, dw, dh);
    }
    ctx.restore();
  }

  function drawMC(mcName, fIdx, depth = 0) {
    if (depth > 6 || !animData) return;
    const mc = animData.symbols[mcName];
    if (!mc) return;
    if (mc['8'] === 'bitmap') {
      drawBitmap(mc);
      return;
    }
    const total = Math.max(1, Math.round(mc['12'] || 1));
    const curF = ((fIdx - 1) % total) + 1;
    const layers = Object.entries(mc['16'] || {})
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map((e) => e[1]);

    for (const layer of layers) {
      const kfs = layer['21'] || {};
      const keys = Object.keys(kfs).map(Number).sort((a, b) => a - b);
      let activeIdx = -1;
      for (let i = 0; i < keys.length; i++) {
        if (keys[i] <= curF) activeIdx = i;
        else break;
      }
      if (activeIdx < 0) continue;
      const k1 = keys[activeIdx];
      const activeKf = kfs[String(k1)];
      if (!activeKf || !activeKf['23']) continue;

      let [px, py] = parsePair(activeKf['10'], 0, 0);
      let [sx, sy] = parsePair(activeKf['26'], 1, 1);
      let [rx, ry] = parsePair(activeKf['27'], 0, 0);
      let alpha = activeKf['14'] !== undefined ? activeKf['14'] : 1;

      if (activeIdx + 1 < keys.length) {
        const k2 = keys[activeIdx + 1];
        const nextKf = kfs[String(k2)];
        if (nextKf && nextKf['23'] === activeKf['23'] && k2 > k1) {
          const t = (curF - k1) / (k2 - k1);
          const [px2, py2] = parsePair(nextKf['10'], px, py);
          const [sx2, sy2] = parsePair(nextKf['26'], sx, sy);
          const [rx2, ry2] = parsePair(nextKf['27'], rx, ry);
          const a2 = nextKf['14'] !== undefined ? nextKf['14'] : 1;
          const lerpAngle = (a, b, u) => a + (((b - a + 540) % 360) - 180) * u;
          px += (px2 - px) * t;
          py += (py2 - py) * t;
          sx += (sx2 - sx) * t;
          sy += (sy2 - sy) * t;
          rx = lerpAngle(rx, rx2, t);
          ry = lerpAngle(ry, ry2, t);
          alpha += (a2 - alpha) * t;
        }
      }

      const rxRad = (rx * Math.PI) / 180;
      const ryRad = (ry * Math.PI) / 180;
      ctx.save();
      if (activeKf['54'] === 1) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha *= Math.max(0, Math.min(1, alpha));
      ctx.transform(sx * Math.cos(ryRad), sx * Math.sin(ryRad), -sy * Math.sin(rxRad), sy * Math.cos(rxRad), px, -py);
      drawMC(activeKf['23'], curF - k1 + 1, depth + 1);
      ctx.restore();
    }
  }

  // ---- SPINE 2.1.27 HELPERS ----
  function sampleTimeline(tl, t, fields, isAngle = false) {
    if (!tl || !tl.length) return null;
    if (t <= tl[0].time) return tl[0];
    if (t >= tl[tl.length - 1].time) return tl[tl.length - 1];
    for (let i = 0; i < tl.length - 1; i++) {
      const k1 = tl[i], k2 = tl[i + 1];
      if (t >= k1.time && t <= k2.time) {
        if (k1.curve === 'stepped') return k1;
        let u = (t - k1.time) / Math.max(1e-6, k2.time - k1.time);
        if (Array.isArray(k1.curve) && k1.curve.length >= 4) {
          // Approximate bezier ease
          const [cx1, cy1, cx2, cy2] = k1.curve;
          const inv = 1 - u;
          u = 3 * inv * inv * u * cy1 + 3 * inv * u * u * cy2 + u * u * u;
        }
        const out = {};
        for (const f of fields) {
          const v1 = k1[f] ?? 0, v2 = k2[f] ?? 0;
          if (isAngle) {
            let d = ((v2 - v1 + 540) % 360) - 180;
            out[f] = v1 + d * u;
          } else {
            out[f] = v1 + (v2 - v1) * u;
          }
        }
        return out;
      }
    }
    return tl[tl.length - 1];
  }

  function drawTexturedTri(img, x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.clip();
    const denom = u0 * (v2 - v1) - u1 * v2 + u2 * v1 + (u1 - u2) * v0;
    if (Math.abs(denom) > 1e-6) {
      const a = -(v0 * (x2 - x1) - v1 * x2 + v2 * x1 + (v1 - v2) * x0) / denom;
      const b = (v1 * y2 + v0 * (y1 - y2) - v2 * y1 + (v2 - v1) * y0) / denom;
      const c = (u0 * (x2 - x1) - u1 * x2 + u2 * x1 + (u1 - u2) * x0) / denom;
      const d = -(u1 * y2 + u0 * (y1 - y2) - u2 * y1 + (u2 - u1) * y0) / denom;
      const e = (u0 * (v2 * x1 - v1 * x2) + v0 * (u1 * x2 - u2 * x1) + (u2 * v1 - u1 * v2) * x0) / denom;
      const f = (u0 * (v2 * y1 - v1 * y2) + v0 * (u1 * y2 - u2 * y1) + (u2 * v1 - u1 * v2) * y0) / denom;
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(img, 0, 0);
    }
    ctx.restore();
  }

  function drawSpineLayer(layer, t, sheetMap) {
    if (!layer?.spine) return;
    const sp = layer.spine;
    const anim = sp.animations[curMC] || {};
    const boneMap = {};
    const world = {};

    // 1. Compute local -> world matrices (in Spine Y-up space, then flip Y at render)
    for (const b of sp.bones) {
      let x = b.x || 0, y = b.y || 0, rot = b.rotation || 0, sx = b.scaleX ?? 1, sy = b.scaleY ?? 1;
      const bt = anim.bones?.[b.name];
      if (bt) {
        const tr = sampleTimeline(bt.translate, t, ['x', 'y']);
        if (tr) { x += tr.x; y += tr.y; }
        const ro = sampleTimeline(bt.rotate, t, ['angle'], true);
        if (ro) { rot += ro.angle; }
        const sc = sampleTimeline(bt.scale, t, ['x', 'y']);
        if (sc) { sx *= sc.x; sy *= sc.y; }
      }
      const rad = (rot * Math.PI) / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const la = cos * sx, lb = sin * sx, lc = -sin * sy, ld = cos * sy;
      if (b.parent && world[b.parent]) {
        const p = world[b.parent];
        world[b.name] = {
          a: p.a * la + p.c * lb,
          b: p.b * la + p.d * lb,
          c: p.a * lc + p.c * ld,
          d: p.b * lc + p.d * ld,
          x: p.a * x + p.c * y + p.x,
          y: p.b * x + p.d * y + p.y,
        };
      } else {
        world[b.name] = { a: la, b: lb, c: lc, d: ld, x, y };
      }
      boneMap[b.name] = world[b.name];
    }

    const skin = sp.skins.default || Object.values(sp.skins)[0] || {};

    // 2. Render slots in draw order
    for (const sl of sp.slots) {
      let attName = sl.attachment || null;
      let alpha = 1;
      const st = anim.slots?.[sl.name];
      if (st?.attachment) {
        for (const kf of st.attachment) {
          if (kf.time <= t) attName = kf.name;
          else break;
        }
      }
      if (st?.color) {
        let colHex = 'ffffffff';
        for (const kf of st.color) {
          if (kf.time <= t) colHex = kf.color || colHex;
          else break;
        }
        if (colHex && colHex.length === 8) {
          alpha = parseInt(colHex.slice(6, 8), 16) / 255;
        }
      }
      if (!attName || alpha <= 0.01) continue;
      const att = skin[sl.name]?.[attName];
      if (!att) continue;
      const reg = layer.regions[att.name];
      if (!reg) continue;
      const img = sheetMap[reg.aid];
      if (!img || !img.complete || !img.naturalWidth) continue;
      const bw = world[sl.bone];
      if (!bw) continue;

      ctx.save();
      ctx.globalAlpha *= alpha;
      if (sl.blend === 'additive') ctx.globalCompositeOperation = 'lighter';

      if (att.type === 'region') {
        // Transform to bone world (with Y flipped for Canvas)
        ctx.transform(bw.a, -bw.b, -bw.c, bw.d, bw.x, -bw.y);
        ctx.translate(att.x || 0, -(att.y || 0));
        ctx.rotate(-((att.rotation || 0) * Math.PI) / 180);
        ctx.scale(att.scaleX ?? 1, att.scaleY ?? 1);
        const sw = reg.rot ? reg.h : reg.w;
        const sh = reg.rot ? reg.w : reg.h;
        const ow = reg.ow || reg.w;
        const oh = reg.oh || reg.h;
        const aw = att.width || ow;
        const ah = att.height || oh;
        const scX = ow ? aw / ow : 1;
        const scY = oh ? ah / oh : 1;
        const ox = reg.ox || 0;
        const topTrim = oh - (reg.oy || 0) - reg.h;
        const dx = -aw / 2 + ox * scX;
        const dy = -ah / 2 + topTrim * scY;
        const dw = reg.w * scX;
        const dh = reg.h * scY;
        if (reg.rot) {
          ctx.rotate(-Math.PI / 2);
          ctx.drawImage(img, reg.x, reg.y, sw, sh, -(dy + dh), dx, dh, dw);
        } else {
          ctx.drawImage(img, reg.x, reg.y, sw, sh, dx, dy, dw, dh);
        }
      } else if (att.type === 'mesh' || att.type === 'skinnedmesh') {
        const uvs = att.uvs || [];
        const tris = att.triangles || [];
        const verts = att.vertices || [];
        const nVerts = Math.floor(uvs.length / 2);
        const wxy = new Float32Array(nVerts * 2);

        if (att.type === 'mesh') {
          for (let i = 0; i < nVerts; i++) {
            const vx = verts[i * 2] || 0, vy = verts[i * 2 + 1] || 0;
            wxy[i * 2] = bw.a * vx + bw.c * vy + bw.x;
            wxy[i * 2 + 1] = -(bw.b * vx + bw.d * vy + bw.y);
          }
        } else {
          let p = 0;
          for (let i = 0; i < nVerts; i++) {
            const bc = verts[p++] || 0;
            let wx = 0, wy = 0;
            for (let j = 0; j < bc; j++) {
              const bIdx = verts[p++], vx = verts[p++], vy = verts[p++], wt = verts[p++];
              const bObj = sp.bones[bIdx];
              const bm = bObj ? world[bObj.name] : bw;
              wx += (bm.a * vx + bm.c * vy + bm.x) * wt;
              wy += (bm.b * vx + bm.d * vy + bm.y) * wt;
            }
            wxy[i * 2] = wx;
            wxy[i * 2 + 1] = -wy;
          }
        }

        const ow = reg.ow || reg.w;
        const oh = reg.oh || reg.h;
        const ox = reg.ox || 0;
        const topTrim = oh - (reg.oy || 0) - reg.h;
        for (let i = 0; i + 2 < tris.length; i += 3) {
          const i0 = tris[i], i1 = tris[i + 1], i2 = tris[i + 2];
          const mapUV = (idx) => {
            const uRaw = uvs[idx * 2] || 0, vRaw = uvs[idx * 2 + 1] || 0;
            const u = reg.w ? (uRaw * ow - ox) / reg.w : uRaw;
            const v = reg.h ? (vRaw * oh - topTrim) / reg.h : vRaw;
            if (reg.rot) {
              return [reg.x + (1 - v) * reg.h, reg.y + u * reg.w];
            }
            return [reg.x + u * reg.w, reg.y + v * reg.h];
          };
          const [u0, v0] = mapUV(i0);
          const [u1, v1] = mapUV(i1);
          const [u2, v2] = mapUV(i2);
          drawTexturedTri(
            img,
            wxy[i0 * 2], wxy[i0 * 2 + 1],
            wxy[i1 * 2], wxy[i1 * 2 + 1],
            wxy[i2 * 2], wxy[i2 * 2 + 1],
            u0, v0, u1, v1, u2, v2
          );
        }
      }
      ctx.restore();
    }
  }

  const SMAX_SLOT_OVERRIDE = {
    'athena-2002-um': 3,
    'clark-manh-bao': 3,
    'ash-xoay-mau-phong-cuong': 4,
    'ash-xiii': 4,
    'iori-di-tai-lam': 2,
    'omega-rugal-sieu-cap': 4,
  };

  let ultTierMap = {};
  let ultLabelMap = {};

  function getMoveRawSounds(moveName) {
    if (!animData || !moveName) return [];
    if (animData.type === 'spine') {
      const a = animData.spine?.animations?.[moveName]?.sounds || [];
      const b = animData.txb?.spine?.animations?.[moveName]?.sounds || [];
      const f = animData.txf?.spine?.animations?.[moveName]?.sounds || [];
      return [...a, ...b, ...f].map((s) => String(s?.name || '').trim()).filter(Boolean);
    }
    const mc = animData.symbols?.[moveName];
    const cmds = mc?.['18'] || {};
    const out = [];
    Object.values(cmds).forEach((obj) => {
      const txt = String(obj?.['24'] || '');
      const re = /\{SOUND:name="([^"]+)"\}/g;
      let m;
      while ((m = re.exec(txt)) !== null) {
        if (m[1]) out.push(m[1].trim());
      }
    });
    return out;
  }

  function buildUltMetadata(visibleList) {
    ultTierMap = {};
    ultLabelMap = {};
    if (!animData) return;
    const baseOf = (m) => (animData.type === 'spine' ? m : m.replace(`_${animData.key}`, ''));
    const ults = [];
    for (const m of visibleList) {
      const b = baseOf(m);
      const mm = b.match(/^(super)?uniqueSkill(\d*)$/i);
      if (!mm) continue;
      const suf = mm[2] || '';
      const slot = suf === '' ? 0 : Number(suf);
      const snds = getMoveRawSounds(m);
      let dur = 1.0;
      if (animData.type === 'spine') {
        const a = animData.spine?.animations?.[m] || {};
        dur = a.duration || 1.0;
      } else {
        const mc = animData.symbols?.[m] || {};
        dur = (mc['12'] || 24) / (mc['11'] || 24);
      }
      ults.push({ m, b, slot, snds, dur });
    }
    ults.sort((a, b) => a.slot - b.slot);
    if (ults.length === 1) {
      ultTierMap[ults[0].m] = 'unique';
      ultLabelMap[ults[0].m] = `${ults[0].b} · Tuyệt kỹ`;
      return;
    }
    if (ults.length === 2) {
      ultTierMap[ults[0].m] = 'unique';
      ultLabelMap[ults[0].m] = `${ults[0].b} · Tuyệt kỹ`;
      ultTierMap[ults[1].m] = 'smax';
      ultLabelMap[ults[1].m] = `${ults[1].b} · SMAX`;
      return;
    }
    if (ults.length >= 3) {
      let smaxSlot = SMAX_SLOT_OVERRIDE[fighter.slug] ?? null;
      if (smaxSlot === null) {
        let best = { score: -999, dur: -1, slot: ults[1].slot };
        for (const u of ults) {
          if (u.slot === 0) continue;
          const js = u.snds.join(' ');
          let sc = 0;
          sc += 10 * (js.match(/(?:^|_|\s)(?:v\d+_[a-z]+_|v_\d+_[a-z]+_|v_Lilly_)(?:50[345]|60[12]|801)(?:_|\b)/gi) || []).length;
          sc += 4 * (js.match(/_(?:50[345]|60[12]|801)(?:_|\b)/gi) || []).length;
          sc += 6 * (js.match(/(?:^|_)(?:lm\d*|6men\d*|liumen|se_neomax)(?:_|\b)/gi) || []).length;
          sc -= 3 * (js.match(/_(?:50[12])(?:_|\b)/gi) || []).length;
          if (sc > best.score || (sc === best.score && u.dur > best.dur)) {
            best = { score: sc, dur: u.dur, slot: u.slot };
          }
        }
        smaxSlot = best.score > 0 ? best.slot : 2;
      }
      let ultIdx = 0;
      for (const u of ults) {
        if (u.slot === smaxSlot) {
          ultTierMap[u.m] = 'smax';
          ultLabelMap[u.m] = `${u.b} · SMAX`;
        } else if (u.slot < smaxSlot) {
          ultIdx++;
          ultTierMap[u.m] = 'unique';
          ultLabelMap[u.m] = smaxSlot <= 2 ? `${u.b} · Tuyệt kỹ` : `${u.b} · Tuyệt kỹ ${ultIdx}`;
        } else if (smaxSlot === 2 && u.slot === 3) {
          ultTierMap[u.m] = 'unique';
          ultLabelMap[u.m] = `${u.b} · Tuyệt kỹ (Truy kích)`;
        } else if (smaxSlot === 2 && u.slot === 4) {
          ultTierMap[u.m] = 'smax';
          ultLabelMap[u.m] = `${u.b} · SMAX (Truy kích)`;
        } else {
          ultTierMap[u.m] = 'unique';
          ultLabelMap[u.m] = `${u.b} · Tuyệt kỹ ${u.slot}`;
        }
      }
    }
  }

  function classifyMoveTier(moveName) {
    if (ultTierMap[moveName]) return ultTierMap[moveName];
    const m = (moveName || '').toLowerCase();
    if (/^(super)?uniqueskill[245]/.test(m)) return 'smax';
    if (m.includes('superuniqueskill') || m.includes('uniqueskill')) return 'unique';
    if (m.includes('skill')) return 'skill';
    if (m.includes('attack')) return 'attack';
    if (m.includes('hurt') || m.includes('fly') || m.includes('fall') || m.includes('block') || m.includes('die')) return 'hurt';
    if (m.includes('win')) return 'win';
    return 'other';
  }

  function formatMoveLabel(m, list) {
    if (ultLabelMap[m]) return ultLabelMap[m];
    const base = animData.type === 'spine' ? m : m.replace(`_${animData.key}`, '');
    const tier = classifyMoveTier(m);
    if (base === 'attack' || base === 'attackAction') return `${base} · Thường`;
    if (tier === 'skill') {
      const skillCount = (list || []).filter((x) => classifyMoveTier(x) === 'skill').length;
      if (skillCount > 1) {
        const sm = base.match(/(\d+)$/);
        return sm ? `${base} · Độc chiêu ${sm[1]}` : `${base} · Độc chiêu 1`;
      }
      return `${base} · Độc chiêu`;
    }
    if (tier === 'unique') return base.endsWith('3') ? `${base} · Tuyệt kỹ (Truy kích)` : `${base} · Tuyệt kỹ`;
    if (tier === 'smax') return base.endsWith('4') ? `${base} · SMAX (Truy kích)` : `${base} · SMAX`;
    return base;
  }

  function filterVisibleMoves(rawList) {
    const baseOf = (m) => (animData.type === 'spine' ? m : m.replace(`_${animData.key}`, ''));
    const basesLower = new Set(rawList.map((m) => baseOf(m).toLowerCase()));

    // Pick one canonical move per uniqueSkill/superUniqueSkill slot (always prefer the one with embedded sounds)
    const ultBySlot = {};
    let baseUltSigs = '';
    rawList.forEach((m) => {
      const b = baseOf(m);
      if (b.startsWith('_')) return;
      const mm = b.match(/^(super)?uniqueSkill(\d*)$/i);
      if (!mm) return;
      const suf = mm[2] || '';
      if (/^(0+|0\d+|11)$/.test(suf)) return;
      const isSup = Boolean(mm[1]);
      const snds = getMoveRawSounds(m);
      const sig = snds.join('|');
      if (suf === '' && sig && !baseUltSigs) baseUltSigs = sig;
      const prev = ultBySlot[suf];
      if (!prev || snds.length > prev.cnt || (snds.length === prev.cnt && isSup)) {
        ultBySlot[suf] = { m, cnt: snds.length, sig };
      }
    });
    if (ultBySlot['1']) {
      if (ultBySlot['1'].cnt === 0 || (ultBySlot[''] && ultBySlot['1'].sig === ultBySlot[''].sig)) {
        delete ultBySlot['1'];
      }
    }
    const chosenUlts = new Set(Object.values(ultBySlot).map((x) => x.m));

    return rawList.filter((m) => {
      const b = baseOf(m);
      if (b.startsWith('_')) return false;
      if (/^(attack|skill\d*)$/i.test(b)) {
        const actionName = b.replace(/^([a-z]+)(\d*)$/i, '$1Action$2').toLowerCase();
        if (basesLower.has(actionName)) return false;
      }
      if (/^skillAction1$/i.test(b) && basesLower.has('skillaction') && getMoveRawSounds(m).length === 0) {
        return false;
      }
      if (/^(super)?uniqueSkill/i.test(b)) {
        return chosenUlts.has(m);
      }
      return /^(idle|win|hurt|run|block|fly|fall|die|attackAction|attack|skillAction\d*|skill\d*)$/i.test(b);
    });
  }

  function renderMoveBtns() {
    if (!animData || !movesWrap) return;
    const rawList = animData.type === 'spine' ? animData.anim_names : animData.mc_names;
    const list = filterVisibleMoves(rawList);
    buildUltMetadata(list);
    movesWrap.innerHTML = list
      .map((m) => {
        const label = formatMoveLabel(m, list);
        const active = m === curMC;
        return `<button type="button" data-mc="${escapeHtml(m)}"
          class="px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
            active ? 'bg-rose-600 border-rose-400 text-white' : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-rose-500/50'
          }">${escapeHtml(label)}</button>`;
      })
      .join('');
    movesWrap.querySelectorAll('[data-mc]').forEach((b) => {
      b.addEventListener('click', () => {
        curMC = b.dataset.mc;
        frame = 1;
        spineTime = 0;
        renderMoveBtns();
        if (!muted) playAudioForMove(curMC);
      });
    });
  }

  async function loadCharacterAnim(key, baseKey = '') {
    if (!key) return;
    stopAllAudio();
    const prevMoveBase = curMC ? (animData?.type === 'spine' ? curMC : curMC.replace(`_${animData.key}`, '')) : '';
    const cacheKey = `${key}__${baseKey}`;
    loadingEl?.classList.remove('hidden');
    try {
      if (!animPayloadCache.has(cacheKey)) {
        const url = `/api/anim?key=${encodeURIComponent(key)}${baseKey && baseKey !== key ? `&base=${encodeURIComponent(baseKey)}` : ''}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        animPayloadCache.set(cacheKey, await res.json());
      }
      animData = animPayloadCache.get(cacheKey);
      const loadSheets = (matchedMap) => {
        const out = {};
        Object.entries(matchedMap || {}).forEach(([id, url]) => {
          const im = new Image();
          if (typeof window.__kLoadImgDataUri === 'function') {
            window.__kLoadImgDataUri(url).then((durl) => { if (durl) im.src = durl; });
          } else {
            im.src = url;
          }
          out[id] = im;
        });
        return out;
      };
      images = loadSheets(animData.matched);
      txbImages = loadSheets(animData.txb?.matched);
      txfImages = loadSheets(animData.txf?.matched);
      if (animData.type === 'spine') {
        const list = animData.anim_names || [];
        const pref = ['idle', 'win', 'attackAction', 'skillAction', 'uniqueSkill', 'attack', 'skill'];
        curMC = (prevMoveBase && list.includes(prevMoveBase) ? prevMoveBase : null) || pref.find((p) => list.includes(p)) || list[0] || '';
        spineTime = 0;
      } else {
        const list = animData.mc_names || [];
        const pref = [`idle_${key}`, `win_${key}`, `attackAction_${key}`, `skillAction_${key}`, `attack_${key}`, `skill_${key}`];
        const prevMc = prevMoveBase ? `${prevMoveBase}_${key}` : '';
        curMC = (prevMc && list.includes(prevMc) ? prevMc : null) || pref.find((p) => list.includes(p)) || list[0] || '';
        frame = 1;
      }
      renderMoveBtns();
    } catch (_) {
    } finally {
      loadingEl?.classList.add('hidden');
    }
  }

  function loop(now) {
    const dt = (now - lastSpineMs) / 1000;
    lastSpineMs = now;
    if (animData && curMC && !paused) {
      const spd = parseFloat(speedSel?.value || '1') || 1;
      const zoom = parseFloat(zoomSel?.value || '0.55') || 0.55;
      if (animData.type === 'spine') {
        const anim = animData.spine.animations[curMC] || {};
        const txbAnim = animData.txb?.spine?.animations?.[curMC] || {};
        const txfAnim = animData.txf?.spine?.animations?.[curMC] || {};
        const dur = Math.max(0.1, anim.duration || 0, txbAnim.duration || 0, txfAnim.duration || 0, 1.0);
        spineTime = (spineTime + dt * spd) % dur;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height * 0.78);
        ctx.scale(zoom, zoom);
        if (animData.txb) drawSpineLayer(animData.txb, spineTime, txbImages);
        drawSpineLayer(animData, spineTime, images);
        if (animData.txf) drawSpineLayer(animData.txf, spineTime, txfImages);
        ctx.restore();
      } else {
        const mc = animData.symbols[curMC] || {};
        const fps = (mc['11'] || 24) * spd;
        if (now - last >= 1000 / fps) {
          last = now;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.save();
          ctx.translate(canvas.width / 2, canvas.height * 0.78);
          ctx.scale(zoom, zoom);
          drawMC(curMC, frame, 0);
          ctx.restore();
          frame++;
        }
      }
    }
    rafId = requestAnimationFrame(loop);
  }

  toggleBtn?.addEventListener('click', () => {
    paused = !paused;
    toggleBtn.textContent = paused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
  });

  // Synced Web Audio Multi-Track Engine (Voiceline + Cast SFX + Skill Impact SFX)
  const muteBtn = root.querySelector('#apk-audio-mute');
  let muted = false;
  let heroAudioItems = [];
  let heroAudioTiers = null;
  let heroByName = {};
  let globalSoundIdx = {};
  let audioCtx = null;
  const decodedCache = new Map();
  let activeSources = [];
  let playGen = 0;

  const stopAllAudio = () => {
    playGen++;
    activeSources.forEach((s) => {
      try { s.stop(); s.disconnect(); } catch (_) {}
    });
    activeSources = [];
  };

  muteBtn?.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? '🔇 Đã tắt tiếng' : '🔊 Âm thanh';
    if (muted) stopAllAudio();
  });

  const getMoveDurationSec = () => {
    if (!animData || !curMC) return 1.8;
    if (animData.type === 'spine') {
      const a = animData.spine?.animations?.[curMC] || {};
      const b = animData.txb?.spine?.animations?.[curMC] || {};
      const f = animData.txf?.spine?.animations?.[curMC] || {};
      return Math.max(0.6, a.duration || 0, b.duration || 0, f.duration || 0);
    }
    const mc = animData.symbols?.[curMC] || {};
    return Math.max(0.6, (mc['12'] || 24) / (mc['11'] || 24));
  };

  const fetchAudioBuffer = async (url) => {
    if (!url || !audioCtx) return null;
    if (decodedCache.has(url)) return decodedCache.get(url);
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const ab = await res.arrayBuffer();
      const buf = await audioCtx.decodeAudioData(ab);
      decodedCache.set(url, buf);
      return buf;
    } catch (_) {
      return null;
    }
  };

  const findAll = (exclude, pred, maxCount = 3) => {
    const hits = heroAudioItems
      .filter((x) => !exclude.has(x.url) && pred(x))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
      .slice(0, maxCount);
    hits.forEach((h) => exclude.add(h.url));
    return hits;
  };

  const findFirst = (exclude, ...preds) => {
    for (const pred of preds) {
      const hit = heroAudioItems.find((x) => !exclude.has(x.url) && pred(x));
      if (hit) {
        exclude.add(hit.url);
        return hit;
      }
    }
    return null;
  };

  const getMoveEffectWindow = (moveName) => {
    const spd = parseFloat(speedSel?.value || '1') || 1;
    const dur = getMoveDurationSec() / spd;
    let fxStart = dur * 0.28;
    let fxEnd = dur * 0.92;
    if (animData?.type === 'spine') {
      const txfSlots = animData.txf?.spine?.animations?.[moveName]?.slots || {};
      const times = [];
      Object.values(txfSlots).forEach((st) => {
        (st?.attachment || []).forEach((kf) => {
          if (kf?.name && kf.time >= 0) times.push(kf.time / spd);
        });
      });
      if (times.length) {
        fxStart = Math.max(0.18, Math.min(...times));
        fxEnd = Math.max(fxStart + 0.6, Math.max(...times));
      }
    }
    return { dur, fxStart, fxEnd };
  };

  const scheduleSequences = async (voiceSeq, fxSeq, isAttack = false, moveName = '') => {
    const gen = ++playGen;
    if (muted || (!voiceSeq.length && !fxSeq.length)) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
    } catch (_) {
      return;
    }
    const vBufs = (await Promise.all(voiceSeq.map((it) => fetchAudioBuffer(it.url)))).filter(Boolean);
    const fBufs = (await Promise.all(fxSeq.map((it) => fetchAudioBuffer(it.url)))).filter(Boolean);
    if (gen !== playGen || muted) return;

    const base = audioCtx.currentTime + 0.02;
    const playBuf = (buf, offset, vol) => {
      if (!buf) return;
      const src = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      src.buffer = buf;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(audioCtx.destination);
      src.onended = () => {
        activeSources = activeSources.filter((x) => x !== src);
      };
      src.start(base + Math.max(0, offset));
      activeSources.push(src);
    };

    let vCursor = 0;
    vBufs.forEach((buf) => {
      playBuf(buf, vCursor, 0.95);
      vCursor += buf.duration * 0.9;
    });

    if (!fBufs.length) return;
    const { dur, fxStart, fxEnd } = getMoveEffectWindow(moveName);
    if (isAttack) {
      let fCursor = vBufs.length ? Math.min(0.28, vCursor * 0.45) : 0;
      fBufs.forEach((buf, idx) => {
        playBuf(buf, fCursor, idx === 0 ? 0.85 : 0.92);
        fCursor = Math.max(fCursor + buf.duration * 0.85, idx === 0 ? Math.min(fxStart, dur * 0.55) : fCursor);
      });
      return;
    }

    // Track 0 of SFX = startup/cast; Tracks 1..N-1 = skill release & climax across [fxStart, fxEnd]
    const castStart = vBufs.length ? 0.14 : 0;
    if (fBufs.length === 1) {
      playBuf(fBufs[0], Math.min(fxStart, Math.max(castStart, dur * 0.35)), 0.92);
      return;
    }
    const firstBuf = fBufs[0];
    playBuf(firstBuf, castStart, firstBuf.duration > 1.6 ? 0.62 : 0.85);

    const rest = fBufs.slice(1);
    const relStart = Math.max(fxStart, castStart + Math.min(firstBuf.duration * 0.65, 0.85));
    const lastDur = rest[rest.length - 1].duration;
    const relEnd = Math.max(relStart + 0.2, Math.min(dur - 0.15, fxEnd) - Math.min(lastDur * 0.65, 0.9));
    const totalRestDur = rest.reduce((acc, b) => acc + b.duration * 0.86, 0);

    if (rest.length === 1) {
      playBuf(rest[0], Math.min(relStart, relEnd), 0.96);
    } else if (totalRestDur >= Math.max(0.1, relEnd - relStart)) {
      let cur = relStart;
      rest.forEach((b) => {
        playBuf(b, cur, 0.95);
        cur += b.duration * 0.86;
      });
    } else {
      const span = Math.max(0.2, relEnd - relStart);
      const step = span / (rest.length - 1);
      rest.forEach((b, i) => {
        playBuf(b, relStart + i * step, i === rest.length - 1 ? 1.0 : 0.92);
      });
    }
  };

  const resolveSoundUrl = (rawName) => {
    if (!rawName) return null;
    const base = String(rawName).trim().toLowerCase().replace(/\.mp3$/i, '');
    const norm = base.replace(/[^a-z0-9_]/g, '_');
    const fixed = base.startsWith('boice_') ? 'voice_' + base.slice(6) : '';
    const hitFix = base.replace(/^([a-z]+_[a-z]+_hit)(0\d{2}_)/, '$1_$2');
    return (
      heroByName[base] || heroByName[norm] ||
      globalSoundIdx[base] || globalSoundIdx[norm] ||
      (fixed && (heroByName[fixed] || globalSoundIdx[fixed])) ||
      (hitFix !== base && (heroByName[hitFix] || globalSoundIdx[hitFix])) ||
      globalSoundIdx[`${base}_a`] ||
      null
    );
  };

  const extractExactMoveSounds = (moveName) => {
    if (!animData || !moveName) return [];
    const spd = parseFloat(speedSel?.value || '1') || 1;
    const out = [];
    if (animData.type === 'spine') {
      const snds = [
        ...(animData.spine?.animations?.[moveName]?.sounds || []),
        ...(animData.txb?.spine?.animations?.[moveName]?.sounds || []),
        ...(animData.txf?.spine?.animations?.[moveName]?.sounds || []),
      ];
      snds.forEach((s) => out.push({ t: (s.t || 0) / spd, name: String(s.name || '').trim() }));
    } else {
      const mc = animData.symbols?.[moveName];
      const fps = Number(mc?.['11'] || 24) * spd;
      const cmds = mc?.['18'] || {};
      Object.entries(cmds).forEach(([fStr, obj]) => {
        const txt = String(obj?.['24'] || '');
        const re = /\{SOUND:name="([^"]+)"\}/g;
        let m;
        while ((m = re.exec(txt)) !== null) {
          out.push({ t: Math.max(0, (Number(fStr) - 1) / fps), name: m[1].trim() });
        }
      });
    }
    return out.sort((a, b) => a.t - b.t);
  };

  const scheduleTimedTracks = async (timedTracks) => {
    const gen = ++playGen;
    if (muted || !timedTracks.length) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
    } catch (_) {
      return;
    }
    const uniqueUrls = [...new Set(timedTracks.map((x) => x.url))];
    const bufEntries = await Promise.all(uniqueUrls.map(async (u) => [u, await fetchAudioBuffer(u)]));
    if (gen !== playGen || muted) return;
    const bufMap = Object.fromEntries(bufEntries);
    const base = audioCtx.currentTime + 0.02;
    timedTracks.forEach((tr) => {
      const buf = bufMap[tr.url];
      if (!buf) return;
      const src = audioCtx.createBufferSource();
      const gain = audioCtx.createGain();
      src.buffer = buf;
      gain.gain.value = tr.vol ?? 0.88;
      src.connect(gain);
      gain.connect(audioCtx.destination);
      src.onended = () => {
        activeSources = activeSources.filter((x) => x !== src);
      };
      src.start(base + Math.max(0, tr.t));
      activeSources.push(src);
    });
  };

  const playAudioForMove = (moveName) => {
    stopAllAudio();
    if (muted) return;
    const tier = classifyMoveTier(moveName);
    if (tier === 'win' || tier === 'other') return;

    // Priority 1: Exact embedded {SOUND:name="..."} timeline from game .spb / .bobj
    const isVoiceName = (nm) => /(^|_)(voice_|v\d+_|v_)|^(ate_kiai|ate_sodo|ate_kuru|boice_|v_lilly_)/i.test(String(nm || '').trim());
    const rawEvents = extractExactMoveSounds(moveName);
    if (rawEvents.length) {
      const timed = [];
      const lastAtUrl = {};
      let hasVoice = false;
      for (const ev of rawEvents) {
        if (isVoiceName(ev.name)) hasVoice = true;
        const url = resolveSoundUrl(ev.name);
        if (!url) continue;
        if (lastAtUrl[url] !== undefined && Math.abs(ev.t - lastAtUrl[url]) < 0.12) continue;
        lastAtUrl[url] = ev.t;
        timed.push({ t: ev.t, url, vol: isVoiceName(ev.name) ? 0.95 : 0.85 });
      }
      // If skill/unique/smax has no embedded cut-in voice event, prepend hero's exact tier voiceline at t=0
      if (!hasVoice && (tier === 'skill' || tier === 'unique' || tier === 'smax')) {
        const cutin = heroAudioTiers?.[tier]?.v?.[0] || (tier === 'smax' ? heroAudioTiers?.unique?.v?.[0] : null);
        if (cutin?.url && !timed.some((x) => x.url === cutin.url)) {
          timed.unshift({ t: 0, url: cutin.url, vol: 0.95 });
        }
      }
      if (timed.length) {
        scheduleTimedTracks(timed);
        return;
      }
    }

    // Priority 2: Fallback to zero-overlap precomputed hero tiers anchored to [fxStart, fxEnd]
    const tData = heroAudioTiers?.[tier];
    const uData = tier === 'smax' ? heroAudioTiers?.unique : null;
    const tVoices = tData?.v?.length ? tData.v : (uData?.v || []);
    const tFx = tData?.fx?.length ? tData.fx : (uData?.fx || []);
    if (tVoices.length || tFx.length) {
      scheduleSequences(tVoices, tFx, tier === 'attack', moveName);
      return;
    }
    if (!heroAudioItems.length) return;
    const used = new Set();
    const pick = (...preds) => findFirst(used, ...preds);
    const pickGroup = (pred, maxN = 3) => findAll(used, pred, maxN);
    let voiceSeq = [];
    let fxSeq = [];

    if (tier === 'smax') {
      voiceSeq = pickGroup((x) => /voice_.*(_bq|_lm)|v\d+_.*_503_/i.test(x.name), 3);
      const castParts = pickGroup((x) => /cho_idou|s_cmn_fx_.*charge|waza_c_2_\d|s\d+_.*_503_|lm\d*_/i.test(x.name), 3);
      const hitParts = pickGroup((x) => /maxssp|cho_hit|hasya_02|hc_03|se_.*h_6|duo_h_5_ex|voice_1a_h_(8|9|10)|new_max/i.test(x.name), 3);
      fxSeq = [...castParts, ...hitParts];
    } else if (tier === 'unique') {
      voiceSeq = pickGroup((x) => /voice_.*(_b\d|_bs)|v\d+_.*_50[12]_/i.test(x.name), 3);
      const castParts = pickGroup((x) => /se_.*s_hatudou|cho_hatu|hatudou|s_cmn_fx_002_ssp|waza_c_1_\d|s\d+_.*_50[12]_|bs\d*_/i.test(x.name), 3);
      const hitParts = pickGroup((x) => /duo_hc_0\d|hc_0[12]|hasya_01|sio_hc_0[12]|voice_1a_h_6_\d|duo_h_5_a|max_1|se_special/i.test(x.name), 3);
      fxSeq = [...castParts, ...hitParts];
    } else if (tier === 'skill') {
      voiceSeq = pickGroup((x) => /voice_.*(_s\d|_j\d|_xj)|v\d+_.*_40\d_|_c_0\d|waza_1|flower|pj_1/i.test(x.name), 2);
      const skillCast = pickGroup((x) => /se_.*s_bone|hot_waza_[56]|pj_2|mar_h_7\d|s\d+_.*_40\d_|mukai_1[134]/i.test(x.name), 3);
      const skillHit = pickGroup((x) => /_h_0[34]|_h_5|voice_1a_h_2|se_special/i.test(x.name), 2);
      fxSeq = [...skillCast, ...skillHit].slice(0, 3);
    } else if (tier === 'attack') {
      voiceSeq = pickGroup((x) => /voice_.*_a_\d|voice_.*_(pg|pu)|_a_0\d|_a_f|mar_a_\d|ate_a_\d|gkddqjs_pg|pg\d*_|v\d+_.*_(001|101)_/i.test(x.name), 2);
      fxSeq = pickGroup((x) => /punch_|ele_hit|tetu_hit|hit_f2|kiru|s\d+_.*_(001|101)_/i.test(x.name), 2);
    } else if (tier === 'hurt') {
      const hurt = pick((x) => /kuzure|bound|(^|_)h_0\d|m_baku/i.test(x.name));
      if (hurt) fxSeq = [hurt];
    }
    if (voiceSeq.length || fxSeq.length) scheduleSequences(voiceSeq, fxSeq, tier === 'attack', moveName);
  };

  fetchSoundIndex().then((m) => { globalSoundIdx = m || {}; });
  fetch(`/api/hero-audio?slug=${encodeURIComponent(fighter.slug)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d?.items?.length) {
        heroAudioItems = d.items;
        d.items.forEach((it) => {
          const b = it.name.toLowerCase().replace(/\.mp3$/i, '');
          heroByName[b] = it.url;
          heroByName[b.replace(/[^a-z0-9_]/g, '_')] = it.url;
        });
      }
      if (d?.tiers) heroAudioTiers = d.tiers;
    })
    .catch(() => {});

  const animPayloadCache = new Map();

  try {
    const idx = await fetchAnimIndex();
    const mappedKey = idx.slug_to_key?.[fighter.slug] || '';
    const skinList = idx.skin_by_slug?.[fighter.slug] || [];
    if (!mappedKey && !skinList.length) {
      controlsEl?.classList.add('hidden');
      bodyEl?.classList.add('hidden');
      emptyEl?.classList.remove('hidden');
      return;
    }

    let activeSkinKey = mappedKey || skinList[0]?.key || '';
    let activeSkinBase = mappedKey || skinList[0]?.baseKey || '';

    const renderSkinBtns = () => {
      if (!skinsWrap) return;
      if (!skinList.length) {
        skinsWrap.classList.add('hidden');
        return;
      }
      skinsWrap.classList.remove('hidden');
      const opts = [];
      if (mappedKey) {
        opts.push({ key: mappedKey, baseKey: mappedKey, label: 'Mặc Định', name: `${fighter.name} (Mặc Định)`, avatarImg: '' });
      }
      skinList.forEach((sk) => {
        opts.push({
          key: sk.key,
          baseKey: sk.baseKey || mappedKey,
          label: sk.label || 'Skin',
          name: sk.name || sk.label || 'Skin',
          avatarImg: sk.avatarImg || '',
        });
      });
      skinsWrap.innerHTML = `<span class="text-[11px] font-black text-pink-300 uppercase mr-1">👗 Trang phục:</span>` + opts.map((op) => {
        const active = op.key === activeSkinKey;
        return `<button type="button" data-skin-key="${escapeHtml(op.key)}" data-skin-base="${escapeHtml(op.baseKey)}" title="${escapeHtml(op.name)}"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
            active
              ? 'bg-pink-600/90 border-pink-400 text-white shadow'
              : 'bg-arcade-900 border-arcade-700 text-slate-300 hover:border-pink-400/60'
          }">
          ${op.avatarImg ? `<img src="${escapeHtml(op.avatarImg)}" alt="" class="w-4 h-4 rounded object-cover shrink-0" onerror="this.style.display='none'" />` : '<span>🌟</span>'}
          <span>${escapeHtml(op.label)}</span>
        </button>`;
      }).join('');

      skinsWrap.querySelectorAll('[data-skin-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSkinKey = btn.dataset.skinKey;
          activeSkinBase = btn.dataset.skinBase;
          renderSkinBtns();
          loadCharacterAnim(activeSkinKey, activeSkinBase);
        });
      });
    };

    renderSkinBtns();
    loadBtn?.addEventListener('click', () => loadCharacterAnim(activeSkinKey, activeSkinBase));
  } catch (e) {
  }

  rafId = requestAnimationFrame(loop);

  const obs = new MutationObserver(() => {
    if (!document.body.contains(canvas)) {
      if (rafId) cancelAnimationFrame(rafId);
      stopAllAudio();
      obs.disconnect();
    }
  });
  obs.observe(document.body, { childList: true, subtree: true });
}
