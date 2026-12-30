// deck-export-page.mjs: the code deck-export.mjs runs INSIDE the browser page (never in Node).
// installScx() is stringified and evaluated in the deck's page; it defines window.__scx. It must stay
// self-contained (no imports, no outer variables). It reads rendered geometry and computed styles only.
// It never writes to the deck file; every change it makes lives in the browser's copy of the page and is removed by cleanup().

export function installScx() {
  if (window.__scx) return;
  const S = (window.__scx = {});
  const NOTES_SEL = 'aside.notes, .speaker-notes, [data-speaker-notes]';
  const LEAF = new Set(['SVG', 'svg', 'CANVAS', 'IMG', 'VIDEO', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'TEXTAREA', 'SELECT', 'AUDIO']);
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'HEAD', 'TITLE', 'META', 'LINK', 'BASE']);
  const gcs = (el, p) => getComputedStyle(el, p);

  // ---------------------------------------------------------------- colours
  const cvs = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const colorCache = new Map();
  function parseColor(str) {
    if (!str) return { r: 0, g: 0, b: 0, a: 0 };
    const hit = colorCache.get(str);
    if (hit) return hit;
    let out;
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(str);
    if (m) out = { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4] };
    else if (str === 'transparent') out = { r: 0, g: 0, b: 0, a: 0 };
    else {
      cvs.clearRect(0, 0, 1, 1);
      cvs.fillStyle = '#000'; cvs.fillStyle = str;
      cvs.fillRect(0, 0, 1, 1);
      const d = cvs.getImageData(0, 0, 1, 1).data;
      out = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
      // un-premultiply loss is small for the alphas decks use
    }
    colorCache.set(str, out);
    return out;
  }
  const hex = (c) => [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();

  // ---------------------------------------------------------------- deck state (same three mechanisms as the site's preview bridge)
  function slideList() {
    const d = document.querySelector('deck-stage');
    if (d) {
      const s = Array.from(d.querySelectorAll(':scope > [data-deck-slide]'));
      if (s.length) return { slides: s, kind: 'deck-stage' };
    }
    let s = Array.from(document.querySelectorAll('.slide')).filter((el) => !el.closest('.overview'));
    if (!s.length) s = Array.from(document.querySelectorAll('body > section, main > section, section'));
    return { slides: s, kind: 'other' };
  }
  function visArea(el) {
    const r = el.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    return w * h;
  }
  S.state = function () {
    const { slides, kind } = slideList();
    if (!slides.length) return null;
    if (kind === 'deck-stage') {
      const i = slides.findIndex((s) => s.hasAttribute('data-deck-active'));
      return i < 0 ? null : { index: i, total: slides.length, via: 'deck-stage' };
    }
    if (typeof window.__currentSlideIndex === 'number' && window.__currentSlideIndex >= 0 && window.__currentSlideIndex < slides.length) {
      return { index: window.__currentSlideIndex, total: slides.length, via: 'index' };
    }
    let marked = -1, count = 0;
    slides.forEach((s, i) => {
      const c = s.classList;
      if (c.contains('active') || c.contains('current') || c.contains('is-active') || s.getAttribute('aria-current') === 'true') { marked = i; count++; }
    });
    if (count === 1) return { index: marked, total: slides.length, via: 'class' };
    let best = -1, area = 0;
    slides.forEach((s, i) => { const a = visArea(s); if (a > area) { area = a; best = i; } });
    return best >= 0 ? { index: best, total: slides.length, via: 'geometry' } : null;
  };
  S.slideEl = function (i) { const { slides } = slideList(); return slides[i]; };
  S.scrollTo = function (i) {
    const el = S.slideEl(i);
    if (!el) return false;
    el.scrollIntoView({ block: 'start', inline: 'start', behavior: 'instant' });
    return true;
  };

  // ---------------------------------------------------------------- preparation: animations, chrome
  let prepared = false;
  S.prep = function () {
    if (prepared) return;
    prepared = true;
    const st = document.createElement('style');
    st.id = 'sc-prep';
    st.textContent = '*,*::before,*::after{scroll-behavior:auto!important;caret-color:transparent!important}'
      + NOTES_SEL.split(',').map((s) => s.trim() + '{display:none!important}').join('')
      + '[data-sc-chrome]{visibility:hidden!important}';
    document.documentElement.appendChild(st);
    const d = document.querySelector('deck-stage');
    if (d && d.shadowRoot) {
      const s2 = document.createElement('style');
      s2.textContent = '.overlay,.tapzones,.export-hidden{display:none!important}:host-context(html.sc-iso),:host-context(html.sc-iso) .stage,:host-context(html.sc-iso) .canvas{background:transparent!important}';
      d.shadowRoot.appendChild(s2);
    }
    const { slides } = slideList();
    const inSlide = (el) => slides.some((s) => s === el || s.contains(el));
    const holdsSlide = (el) => slides.some((s) => el.contains(s));
    const NAME = /(^|[-_\s])(nav|dots?|progress|counter|pager|pagination|controls?|toolbar|btn|button|hint|edit(or|able)?|toggle|arrows?|menu|help|overview|indicator|cursor)([-_\s]|$)/i;
    for (const el of document.body ? document.body.querySelectorAll('*') : []) {
      if (SKIP.has(el.tagName) || inSlide(el) || holdsSlide(el)) continue;
      const c = gcs(el);
      if (c.display === 'none' || !/^(fixed|absolute|sticky)$/.test(c.position)) continue;
      const r = el.getBoundingClientRect();
      const label = `${el.id} ${typeof el.className === 'string' ? el.className : ''}`;
      const small = r.width < 420 && r.height < 140;
      if (NAME.test(label) || el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || (small && c.position === 'fixed')) el.setAttribute('data-sc-chrome', '');
    }
  };
  const ambientEls = new Set();
  S.settle = function () {
    let n = 0;
    for (const a of document.getAnimations()) {
      n++;
      try {
        const t = a.effect && a.effect.getComputedTiming();
        // Entrance effects are finished (their end state is the slide's design). Ambient motion (infinite loops, long
        // drifts / zooms, alternating cycles) is cancelled so the slide shows its resting pose, not the far end of a loop.
        const ambient = t && (t.iterations === Infinity || (t.duration > 4000) || (t.iterations > 1 && /alternate/.test(t.direction)));
        if (ambient) { const tg = a.effect && a.effect.target; if (tg && tg.setAttribute) { tg.setAttribute('data-sc-amb', ''); ambientEls.add(tg); } }
        if (!t || ambient) a.cancel(); else a.finish();
      } catch (e) { try { a.cancel(); } catch (e2) { /* ignore */ } }
    }
    return n;
  };
  // A cheap fingerprint of the current slide: the number of text nodes, how visible they are and how many animations run.
  // The host polls it until it stops changing (entrance effects and staggered timers have finished).
  S.signature = function () {
    const st = S.state();
    if (!st) return '';
    const root = S.slideEl(st.index);
    let n = 0, sum = 0, h = 0; // h: hash of the text, so a number that is still counting up is not 'settled'
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) {
      if (!/\S/.test(t.data) || !t.parentElement) continue;
      let op = 1;
      for (let e = t.parentElement; e && e !== root.parentElement; e = e.parentElement) op *= parseFloat(gcs(e).opacity) || 0;
      n++; sum += Math.round(op * 20);
      for (let i = 0; i < t.data.length; i++) h = (h * 31 + t.data.charCodeAt(i)) | 0;
    }
    return `${st.index}:${n}:${sum}:${document.getAnimations().length}:${h}`;
  };
  S.pending = function (el) {
    const imgs = Array.from(el.querySelectorAll('img')).filter((i) => !i.complete);
    return imgs.length;
  };

  // ---------------------------------------------------------------- per-element style chain
  const infoCache = new Map();
  function parseScale(v) {
    if (!v || v === 'none') return 1;
    const p = v.split(/\s+/).map(Number);
    return Math.hypot(p[0] || 1, p[1] ?? p[0] ?? 1) / Math.SQRT2;
  }
  function info(el) {
    let i = infoCache.get(el);
    if (i) return i;
    const c = gcs(el);
    const par = el.parentElement ? info(el.parentElement) : null;
    let scale = par ? par.scale : 1, rot = par ? par.rot : false;
    if (c.transform && c.transform !== 'none') {
      try {
        const m = new DOMMatrix(c.transform);
        if (Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3) rot = true;
        scale *= Math.hypot(m.a, m.b) || 1;
      } catch (e) { rot = true; }
    }
    if (c.rotate && c.rotate !== 'none' && parseFloat(c.rotate) % 360 !== 0) rot = true;
    scale *= parseScale(c.scale);
    const flags = new Set(par ? par.flags : []);
    if (c.filter && c.filter !== 'none') flags.add('filter');
    if (c.mixBlendMode && c.mixBlendMode !== 'normal') flags.add('blend');
    if ((c.maskImage && c.maskImage !== 'none') || (c.webkitMaskImage && c.webkitMaskImage !== 'none')) flags.add('mask');
    if (c.webkitBackgroundClip === 'text' || c.backgroundClip === 'text') flags.add('gradient-text');
    if (rot) flags.add('rotated');
    const opacity = parseFloat(c.opacity);
    const opEff = (par ? par.opEff : 1) * (Number.isFinite(opacity) ? opacity : 1);
    const clips = par ? par.clips : [];
    const hasClipPath = c.clipPath && c.clipPath !== 'none';
    let clip = par ? par.clip : null;
    if (/^(hidden|clip|scroll|auto)$/.test(c.overflowX) || /^(hidden|clip|scroll|auto)$/.test(c.overflowY)) {
      const r = el.getBoundingClientRect();
      const mine = { l: r.left, t: r.top, r: r.right, b: r.bottom };
      clip = clip ? { l: Math.max(clip.l, mine.l), t: Math.max(clip.t, mine.t), r: Math.min(clip.r, mine.r), b: Math.min(clip.b, mine.b) } : mine;
    }
    i = { c, scale, rot, flags, opEff, clip, clips, own: { filter: c.filter !== 'none', blend: c.mixBlendMode !== 'normal', mask: (c.maskImage && c.maskImage !== 'none') || (c.webkitMaskImage && c.webkitMaskImage !== 'none') } };
    if (hasClipPath) i.clips = clips.concat([{ el, shape: undefined }]);
    infoCache.set(el, i);
    return i;
  }

  // ---------------------------------------------------------------- clip-path geometry
  // A computed clip-path is no reason to keep content in the picture when it cuts nothing of it. clipCuts(el, rects) is true when
  // any clip-path on el or an ancestor cuts any of the given viewport rects, or when that cannot be decided (path(), url(), a
  // rotated chain, an unparsable value): then today's conservative behaviour applies. Shapes are resolved against the reference
  // box in that box's own coordinates (lengths, %, calc and em through a probe element), the rects are mapped into them.
  const CLIP_TOL = 1;
  function splitTop(str, sepRe) {
    const out = []; let depth = 0, cur = '';
    for (const ch of str) {
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if (depth === 0 && sepRe.test(ch)) { if (cur) out.push(cur); cur = ''; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  function resolveClipShape(el) {
    try {
      const i = info(el), c = i.c;
      const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
      if (i.rot) return null;
      let raw = c.clipPath.trim();
      let box = 'border-box';
      const bm = raw.match(/^(margin-box|border-box|padding-box|content-box|fill-box|stroke-box|view-box)\s+|\s+(margin-box|border-box|padding-box|content-box|fill-box|stroke-box|view-box)$/);
      if (bm) { box = bm[1] || bm[2]; raw = raw.replace(bm[0], '').trim(); }
      if (/^(fill-box|stroke-box|view-box)$/.test(box)) return null;
      const fm = raw.match(/^(inset|circle|ellipse|polygon)\(([\s\S]*)\)$/);
      if (!fm) return null;
      const name = fm[1], args = fm[2].trim();
      const r = el.getBoundingClientRect();
      const bl = px(c.borderLeftWidth), br_ = px(c.borderRightWidth), bt = px(c.borderTopWidth), bb = px(c.borderBottomWidth);
      const pl = px(c.paddingLeft), pr_ = px(c.paddingRight), pt = px(c.paddingTop), pb = px(c.paddingBottom);
      let lw = parseFloat(c.width), lh = parseFloat(c.height);
      if (!(lw > 0) || !(lh > 0)) return null;
      if (c.boxSizing !== 'border-box') { lw += pl + pr_ + bl + br_; lh += pt + pb + bt + bb; }
      const sx = r.width / lw, sy = r.height / lh;
      if (!(sx > 0) || !(sy > 0)) return null;
      const ml = px(c.marginLeft), mr = px(c.marginRight), mt = px(c.marginTop), mb = px(c.marginBottom);
      const ref = { margin: { x: -ml, y: -mt, w: lw + ml + mr, h: lh + mt + mb }, border: { x: 0, y: 0, w: lw, h: lh },
        padding: { x: bl, y: bt, w: lw - bl - br_, h: lh - bt - bb }, content: { x: bl + pl, y: bt + pt, w: lw - bl - br_ - pl - pr_, h: lh - bt - bb - pt - pb } }[box.replace('-box', '')];
      if (!ref || ref.w < 0 || ref.h < 0) return null;
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;margin:0;padding:0;border:0;transform:none;width:${ref.w}px;height:${ref.h}px;font-size:${c.fontSize};`;
      const pb_ = document.createElement('div');
      pb_.style.cssText = 'position:absolute;margin:0;padding:0;border:0;';
      wrap.appendChild(pb_);
      document.body.appendChild(wrap);
      const KW = { left: '0%', top: '0%', center: '50%', right: '100%', bottom: '100%' };
      const len = (tok, axis) => {
        if (KW[tok] !== undefined) tok = KW[tok];
        const prop = axis === 'x' ? 'left' : 'top';
        pb_.style.left = ''; pb_.style.top = '';
        pb_.style[prop] = tok;
        if (!pb_.style[prop]) return NaN;
        return parseFloat(getComputedStyle(pb_)[prop]);
      };
      let shape = null;
      try {
        const W = ref.w, H = ref.h;
        if (name === 'inset') {
          const parts = splitTop(args, /\s/);
          const ri = parts.indexOf('round');
          const edges = (ri < 0 ? parts : parts.slice(0, ri));
          if (edges.length < 1 || edges.length > 4) throw 0;
          const [t, rr, b, l] = [edges[0], edges[1] ?? edges[0], edges[2] ?? edges[0], edges[3] ?? edges[1] ?? edges[0]];
          const x0 = len(l, 'x'), x1 = W - len(rr, 'x'), y0 = len(t, 'y'), y1 = H - len(b, 'y');
          let rx = 0, ry = 0;
          if (ri >= 0) {
            const radii = parts.slice(ri + 1);
            const sl = radii.indexOf('/');
            const hs = sl < 0 ? radii : radii.slice(0, sl), vs = sl < 0 ? radii : radii.slice(sl + 1);
            if (!hs.length || !vs.length) throw 0;
            rx = Math.max(...hs.map((v) => len(v, 'x'))); ry = Math.max(...vs.map((v) => len(v, 'y')));
          }
          if (![x0, x1, y0, y1, rx, ry].every(Number.isFinite)) throw 0;
          rx = Math.min(rx, (x1 - x0) / 2); ry = Math.min(ry, (y1 - y0) / 2);
          shape = (q) => {
            if (q.l < x0 || q.r > x1 || q.t < y0 || q.b > y1) return false;
            if (rx > 0 && ry > 0) {
              for (const [px_, py_] of [[q.l, q.t], [q.r, q.t], [q.l, q.b], [q.r, q.b]]) {
                const cx = px_ < x0 + rx ? x0 + rx : px_ > x1 - rx ? x1 - rx : null, cy = py_ < y0 + ry ? y0 + ry : py_ > y1 - ry ? y1 - ry : null;
                if (cx !== null && cy !== null && ((px_ - cx) / rx) ** 2 + ((py_ - cy) / ry) ** 2 > 1) return false;
              }
            }
            return true;
          };
        } else if (name === 'circle' || name === 'ellipse') {
          const at = splitTop(args, /\s/);
          const ai = at.indexOf('at');
          const rad = ai < 0 ? at : at.slice(0, ai);
          let pos = ai < 0 ? [] : at.slice(ai + 1);
          if (pos.length === 1) pos = [pos[0], 'center'];
          if (pos.length === 0) pos = ['center', 'center'];
          if (pos.length !== 2) throw 0;
          if (/^(top|bottom)$/.test(pos[0]) || /^(left|right)$/.test(pos[1])) pos = [pos[1], pos[0]];
          const cx = len(pos[0], 'x'), cy = len(pos[1], 'y');
          if (!Number.isFinite(cx) || !Number.isFinite(cy)) throw 0;
          const dx = [cx, W - cx], dy = [cy, H - cy];
          const side = (tok, axis) => {
            const d = axis === 'x' ? dx : dy;
            if (tok === undefined || tok === 'closest-side') return Math.min(...d);
            if (tok === 'farthest-side') return Math.max(...d);
            return len(tok, axis);
          };
          let rx, ry;
          if (name === 'circle') {
            if (rad.length > 1) throw 0;
            const tok = rad[0];
            if (tok && /%/.test(tok)) { if (!/^[\d.]+%$/.test(tok)) throw 0; rx = parseFloat(tok) / 100 * Math.sqrt((W * W + H * H) / 2); }
            else if (tok === undefined || tok === 'closest-side') rx = Math.min(...dx, ...dy);
            else if (tok === 'farthest-side') rx = Math.max(...dx, ...dy);
            else rx = len(tok, 'x');
            ry = rx;
          } else {
            if (rad.length !== 0 && rad.length !== 2) throw 0;
            rx = side(rad[0], 'x'); ry = side(rad[1], 'y');
          }
          if (![rx, ry].every((v) => Number.isFinite(v) && v > 0)) throw 0;
          shape = (q) => [[q.l, q.t], [q.r, q.t], [q.l, q.b], [q.r, q.b]].every(([x, y]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
        } else {
          let list = splitTop(args, /,/).map((v) => v.trim());
          let evenodd = false;
          if (/^(nonzero|evenodd)$/.test(list[0])) { evenodd = list[0] === 'evenodd'; list = list.slice(1); }
          const pts = list.map((v) => { const t = splitTop(v, /\s/); if (t.length !== 2) throw 0; return [len(t[0], 'x'), len(t[1], 'y')]; });
          if (pts.length < 3 || !pts.every((p) => p.every(Number.isFinite))) throw 0;
          const inside = (x, y) => {
            let wn = 0, cr = 0;
            for (let k = 0; k < pts.length; k++) {
              const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % pts.length];
              if ((ay <= y) !== (by <= y)) {
                const xi = ax + (y - ay) / (by - ay) * (bx - ax);
                if (xi > x) { cr++; wn += by > ay ? 1 : -1; }
              }
            }
            return evenodd ? cr % 2 === 1 : wn !== 0;
          };
          const segHits = (a, b, q) => { // segment a-b touches the closed rect q
            let t0 = 0, t1 = 1;
            const dxs = b[0] - a[0], dys = b[1] - a[1];
            for (const [pp, qq] of [[-dxs, a[0] - q.l], [dxs, q.r - a[0]], [-dys, a[1] - q.t], [dys, q.b - a[1]]]) {
              if (pp === 0) { if (qq < 0) return false; } else { const t = qq / pp; if (pp < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } }
            }
            return true;
          };
          shape = (q) => {
            if (![[q.l, q.t], [q.r, q.t], [q.l, q.b], [q.r, q.b]].every(([x, y]) => inside(x, y))) return false;
            for (let k = 0; k < pts.length; k++) if (segHits(pts[k], pts[(k + 1) % pts.length], q)) return false;
            return true;
          };
        }
      } catch (e) { shape = null; } finally { wrap.remove(); }
      if (!shape) return null;
      return (v) => { // v: viewport rect {left, top, right, bottom}
        const q = { l: (v.left - r.left) / sx - ref.x + CLIP_TOL, r: (v.right - r.left) / sx - ref.x - CLIP_TOL, t: (v.top - r.top) / sy - ref.y + CLIP_TOL, b: (v.bottom - r.top) / sy - ref.y - CLIP_TOL };
        if (q.r < q.l) q.l = q.r = (q.l + q.r) / 2;
        if (q.b < q.t) q.t = q.b = (q.t + q.b) / 2;
        return shape(q);
      };
    } catch (e) { return null; }
  }
  function clipCuts(el, rects) {
    const cl = info(el).clips;
    for (const k of cl) {
      if (k.shape === undefined) k.shape = resolveClipShape(k.el);
      if (!k.shape) return true;
      for (const r of rects) if ((r.width > 0 || r.height > 0) && !k.shape(r)) return true;
    }
    return false;
  }
  const isInlineDisplay = (d) => d === 'inline' || d === 'contents' || d === 'ruby' || d === 'ruby-text' || d === 'ruby-base';

  // ---------------------------------------------------------------- main extraction
  let idSeq = 0;
  let hideRules = [];
  const marked = new Set();
  const idOf = (el) => {
    let v = el.getAttribute('data-sc-i');
    if (v === null) { v = String(++idSeq); el.setAttribute('data-sc-i', v); marked.add(el); }
    return Number(v);
  };

  // Reveal rule. After the deck has settled, an element that is still effectively invisible (opacity < 0.02, or visibility:hidden) while it
  // occupies real layout space inside the slide and holds text, or carries an animation-style marker (a data-anim /
  // reveal / fragment / step / build name), is an entrance effect that did not finish (staggered timers, step-by-step builds):
  // it is shown for the export (opacity 1, small translate offsets removed) and listed. Never touched: display:none,
  // the hidden attribute, aria-hidden, zero-size or sr-only boxes, elements outside the slide, notes, and any partial opacity
  // from 0.02 up (a design choice such as ghost numbers or pale quote marks; exported with its real alpha).
  let revealStyle = null;
  S.reveal = function () {
    if (revealStyle) { revealStyle.remove(); revealStyle = null; }
    const forced = [];
    const st = S.state();
    if (!st) return { forced };
    const root = S.slideEl(st.index);
    const rr = root.getBoundingClientRect();
    const SIG = /(anim|reveal|fragment|stagger|appear|build|step)/i;
    const rules = [];
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (SKIP.has(el.tagName) || el.closest(NOTES_SEL)) continue;
      const c = gcs(el);
      if (c.display === 'none' || el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') continue;
      const op = parseFloat(c.opacity);
      const visHidden = c.visibility === 'hidden' && !(el.parentElement && gcs(el.parentElement).visibility === 'hidden');
      if (!(op < 0.02) && !visHidden) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
      if (cx < rr.left || cx > rr.right || cy < rr.top || cy > rr.bottom) continue;
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const label = `${el.id} ${typeof el.className === 'string' ? el.className : ''} ${Array.from(el.attributes).map((a) => a.name).join(' ')}`;
      const sig = SIG.test(label);
      if (!text && !sig) continue;
      if (!text && r.width * r.height > 0.6 * rr.width * rr.height) continue;
      let rule = 'opacity:1!important;visibility:visible!important;transition:none!important;';
      try {
        if (c.transform !== 'none') {
          const m = new DOMMatrix(c.transform);
          if (Math.abs(m.b) < 1e-3 && Math.abs(m.c) < 1e-3 && Math.abs(m.a - 1) < 1e-3 && Math.abs(m.d - 1) < 1e-3 && Math.abs(m.e) <= 80 && Math.abs(m.f) <= 80) rule += 'transform:none!important;';
        }
        if (c.translate && c.translate !== 'none') rule += 'translate:none!important;';
      } catch (e) { /* keep the transform */ }
      rules.push(`[data-sc-i="${idOf(el)}"]{${rule}}`);
      forced.push({ text: text.slice(0, 50), len: text.length, why: op <= 0.2 ? `opacity ${op}` : 'visibility hidden' });
    }
    if (rules.length) {
      revealStyle = document.createElement('style');
      revealStyle.id = 'sc-reveal';
      revealStyle.textContent = rules.join('');
      document.documentElement.appendChild(revealStyle);
    }
    return { forced };
  };
  S.extract = function (cfg) {
    const mode = cfg.mode || 'editable';
    const revealInfo = S.reveal();
    infoCache.clear();
    const st = S.state();
    const root = S.slideEl(st.index);
    const rr = root.getBoundingClientRect();
    const X0 = rr.left, Y0 = rr.top;
    // The canvas is the first slide's size (or the viewport); a slide of another size is cut or padded to it.
    const W = cfg.canvas ? Math.min(cfg.canvas.w, window.innerWidth) : Math.min(Math.round(rr.width), window.innerWidth);
    const H = cfg.canvas ? Math.min(cfg.canvas.h, window.innerHeight) : Math.min(Math.round(rr.height), window.innerHeight);
    const warnings = [];
    if (rr.height > H + 1.5 || rr.width > W + 1.5) warnings.push(`the slide is ${Math.round(rr.width)}x${Math.round(rr.height)} px, larger than the ${W}x${H} canvas: what lies outside is cut off`);
    else if (rr.height < H - 1.5 || rr.width < W - 1.5) warnings.push(`the slide is ${Math.round(rr.width)}x${Math.round(rr.height)} px, smaller than the ${W}x${H} canvas: the page area around it is exported too`);
    const picText = [];
    const hiddenBy = {};
    const hide = (why, text) => { hiddenBy[why] = (hiddenBy[why] || '') + text; };
    const displayNone = [];
    const gen = [];
    const stats = { text: 0, tables: 0, shapes: 0, pictures: 0, images: [] };
    const rel = (r) => ({ x: r.left - X0, y: r.top - Y0, w: r.width, h: r.height });
    const slideBox = { l: X0 - 1, t: Y0 - 1, r: X0 + W + 1, b: Y0 + H + 1 };
    const restore = new Set(); // elements whose own text stays visible in the picture
    const noteEls = new Set(Array.from(root.querySelectorAll(NOTES_SEL)));
    const consumed = new Set(); // elements handled as a native table (descendants skipped)
    if (mode === 'image') {
      return { index: st.index, total: st.total, via: st.via, w: W, h: H, rect: { x: X0, y: Y0, w: W, h: H }, scroll: { x: window.scrollX, y: window.scrollY }, inner: root.innerText || '', notes: collectNotes(), title: document.title, htmlLang: (document.documentElement.getAttribute('lang') || '').trim(), bg: null, items: [], picText: [], hiddenText: '', hidden: [], displayNone: [], revealed: revealInfo.forced, generated: [], warnings, stats, fontEls: [] };
    }

    // ---- stacking keys -------------------------------------------------------------------------------
    function ctxOf(el, parentCtx, order) {
      const c = info(el).c;
      const pos = c.position !== 'static';
      const zi = c.zIndex === 'auto' ? null : Number(c.zIndex);
      const par = el.parentElement ? gcs(el.parentElement) : null;
      const flexItem = par && /flex|grid/.test(par.display) && zi !== null;
      const creates = (pos && zi !== null) || flexItem || parseFloat(c.opacity) < 1 || (c.transform !== 'none') || (c.filter !== 'none') || c.isolation === 'isolate'
        || (c.mixBlendMode !== 'normal') || c.position === 'fixed' || c.position === 'sticky' || (c.willChange && /transform|opacity/.test(c.willChange)) || c.clipPath !== 'none'
        || (c.maskImage && c.maskImage !== 'none') || /layout|paint|strict|content/.test(c.contain || '') || c.perspective !== 'none';
      if (!(creates || pos)) return { key: parentCtx.key, own: [...parentCtx.key, [0, order]], ctx: false };
      const level = zi === null ? 0.5 : zi < 0 ? zi : zi === 0 ? 0.5 : zi + 0.5;
      const key = [...parentCtx.key, [level, order]];
      return { key, own: key, ctx: true };
    }
    const cmpKey = (a, b) => {
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i][0] !== b[i][0]) return a[i][0] - b[i][0];
        if (a[i][1] !== b[i][1]) return a[i][1] - b[i][1];
      }
      return a.length - b.length;
    };

    // ---- helpers -------------------------------------------------------------------------------------
    const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
    const lang0 = (document.documentElement.getAttribute('lang') || '').trim();
    const langOf = (el) => { const l = el.closest('[lang]'); return ((l && l.getAttribute('lang')) || lang0 || '').trim(); };
    const hrefOf = (el) => {
      const a = el.closest('a[href]');
      if (!a) return null;
      let h = '';
      try { h = new URL(a.getAttribute('href'), document.baseURI).href; } catch (e) { return null; }
      return /^(https?:|mailto:)/i.test(h) && !/^\s*javascript:/i.test(a.getAttribute('href')) ? h : null;
    };
    const decoOf = (el) => {
      const d = { u: false, s: false };
      for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
        const l = gcs(e).textDecorationLine;
        if (/underline/.test(l)) d.u = true;
        if (/line-through/.test(l)) d.s = true;
      }
      return d;
    };
    function blockReason(el, tn) {
      const i = info(el);
      for (const f of ['rotated', 'filter', 'blend', 'mask', 'clip-path', 'gradient-text']) {
        if (f === 'clip-path') {
          if (i.clips.length) { const rg = document.createRange(); rg.selectNodeContents(tn); if (clipCuts(el, Array.from(rg.getClientRects()))) return f; }
        } else if (i.flags.has(f)) return f;
      }
      const c = i.c;
      if (c.writingMode && c.writingMode !== 'horizontal-tb') return 'vertical text';
      if (px(c.webkitTextStrokeWidth) > 0) return 'text stroke';
      return null;
    }
    const TT = (s, tt, prevLetter) => {
      if (tt === 'uppercase') return s.toUpperCase();
      if (tt === 'lowercase') return s.toLowerCase();
      if (tt === 'capitalize') return prevLetter ? s : s.toUpperCase();
      return s;
    };
    const isWs = (ch) => /[ \t\n\r\f]/.test(ch);
    const isLetter = (ch) => /[\p{L}\p{N}]/u.test(ch);

    // container paragraphs ------------------------------------------------------------------------------
    // Walks the inline content of `box` (not entering other blocks), returns paragraphs [{ runs, chars }].
    const hasDropCap = (box) => { const f = gcs(box, '::first-letter').float; return f === 'left' || f === 'right'; }; // not a big figure with a small unit (8%)
    function inlineParagraphs(box, bi) {
      const paras = [];
      let cur = null;
      let pend = false;
      const newPara = () => { cur = { runs: [], chars: [], lastRun: null }; };
      const endPara = () => { if (cur && cur.chars.length) paras.push(cur); cur = null; pend = false; };
      const pre = /^pre/.test(bi.c.whiteSpace);
      const pl = /pre-line/.test(bi.c.whiteSpace);
      const collapse = !pre || pl;
      const keepNl = pre || pl;
      function textNode(tn) {
        const par = tn.parentElement;
        const pi = info(par);
        const pc = pi.c;
        const data = tn.data;
        if (pc.visibility !== 'visible') return;
        if (pi.opEff < 0.01) { hide('opacity 0', data.replace(/\s+/g, '')); return; }
        if (!data) return;
        if (!/\S/.test(data) && collapse) {
          if (!/flex|grid/.test(bi.c.display) && cur && cur.chars.length) pend = true;
          return;
        }
        const rg = document.createRange();
        rg.selectNodeContents(tn);
        if (!rg.getClientRects().length && /\S/.test(data)) { hide('no layout box (clipped to nothing)', data.replace(/\s+/g, '')); return; }
        const reason = blockReason(par, tn);
        const fillC = parseColor(pc.webkitTextFillColor || pc.color);
        const outlined = reason === 'text stroke' && parseColor(pc.webkitTextStrokeColor).a > 0.01 && pi.opEff >= 0.01;
        const invisible = fillC.a * pi.opEff < 0.01 && reason !== 'gradient-text' && !outlined;
        if (invisible) { hide('transparent text colour', data.replace(/\s+/g, '')); return; }
        const fs = px(pc.fontSize) * pi.scale;
        if (fs < 1) return;
        let trunc = false;
        if (bi.c.textOverflow === 'ellipsis' && box.scrollWidth > box.clientWidth + 1) trunc = true;
        const stay = reason || (trunc ? 'truncated text' : null);
        if (!cur) newPara();
        const tt = pc.textTransform;
        const chars = Array.from(data);
        let off = 0;
        let prevLetter = false;
        const deco = decoOf(par);
        const color = parseColor(pc.webkitTextFillColor && parseColor(pc.webkitTextFillColor).a > 0 ? pc.webkitTextFillColor : pc.color);
        const ls = pc.letterSpacing === 'normal' ? 0 : px(pc.letterSpacing) * pi.scale;
        const runBase = {
          el: idOf(par), sz: fs, b: Number(pc.fontWeight) >= 600 || /bold/.test(pc.fontWeight), i: /italic|oblique/.test(pc.fontStyle),
          u: deco.u, strike: deco.s, color: hex(color), alpha: Math.round(color.a * pi.opEff * 1000) / 1000, spc: ls, lang: langOf(par), href: hrefOf(par), family: pc.fontFamily,
        };
        for (const ch of chars) {
          const len = ch.length;
          const o = off; off += len;
          if (isWs(ch) || ch === '​') {
            if (ch === '\n' && keepNl) { endPara(); newPara(); continue; }
            if (collapse) { if (cur.chars.length || cur.runs.length) pend = true; continue; }
            // pre / pre-wrap: literal space
            if (ch === '\t') { addChar('    ', null, runBase, stay, pc, tn); } else if (ch === ' ') { addChar(' ', null, runBase, stay, pc, tn); }
            continue;
          }
          const r = document.createRange();
          r.setStart(tn, o); r.setEnd(tn, o + len);
          const rects = r.getClientRects();
          let rect = null;
          for (const q of rects) if (q.width > 0 || q.height > 0) { rect = q; break; }
          const rd = rect ? { l: rect.left, t: rect.top, r: rect.right, b: rect.bottom } : null;
          let outside = false;
          if (rd) {
            const cx = (rd.l + rd.r) / 2, cy = (rd.t + rd.b) / 2;
            if (cx < slideBox.l || cx > slideBox.r || cy < slideBox.t || cy > slideBox.b) outside = true;
            const cl = pi.clip;
            if (cl && (cx < cl.l - 1 || cx > cl.r + 1 || cy < cl.t - 1 || cy > cl.b + 1)) outside = true;
          } else if (!rd && /\S/.test(ch)) {
            // zero-size glyph (combining mark, joiner): follows the previous character
            if (cur.chars.length && !stay) { cur.runs.length && (cur.lastRun.t += ch); cur.chars[cur.chars.length - 1].tx += ch; }
            continue;
          }
          const t = TT(ch, tt, prevLetter);
          prevLetter = isLetter(ch);
          if (outside) { hide(par.closest('[data-sc-amb]') ? 'moved out of view by an ambient animation (marquee / ticker)' : 'outside the slide or clipped by an ancestor', ch); continue; }
          // the text goes on in the next column: a text box of its own
          const lc = cur.chars[cur.chars.length - 1];
          if (rd && lc && rd.b <= lc.t + 1 && rd.l > lc.r) { endPara(); newPara(); }
          const sp = pend && cur.chars.length && !stay && cur.lastRun;
          pend = false;
          addChar(t, rd, runBase, stay, pc, tn, sp);
        }
      }
      function addChar(t, rd, base, stay, pc, tn, spaceBefore) {
        if (stay) { cur.stay = cur.stay || stay; cur.stayText = (cur.stayText || '') + t; if (cur.chars.length || cur.runs.length) { /* mixed: keep going */ } restore.add(tn.parentElement); picText.push({ ch: t, reason: stay }); return; }
        let run = cur.lastRun;
        const fresh = !run || run.el !== base.el || run.tn !== tn || run.special;
        const last = run;
        if (fresh) {
          run = { ...base, t: '', tn, stay: false };
          cur.runs.push(run); cur.lastRun = run;
        }
        let spaceRun = null;
        if (spaceBefore) {
          // the collapsed space belongs to the plain side of a boundary (an underlined link does not underline it)
          if (fresh && last.u && !base.u) { run.t += ' '; spaceRun = run; } else if (fresh) { last.t += ' '; spaceRun = last; } else { run.t += ' '; spaceRun = run; }
          if (cur.chars.length) cur.chars[cur.chars.length - 1].tx += ' ';
        }
        // Horizontal gaps that are not spaces (margins, padding or gap on inline elements, a wide separator): keep them as
        // extra character spacing sized from the rendered geometry. The spacing goes on a run of its own that holds the
        // separator character (or a space), never on a letter inside a word, so editing a word later does not carry it.
        if (rd && cur.chars.length && !/justify/.test(bi.c.textAlign)) {
          const pc2 = cur.chars[cur.chars.length - 1];
          const ov = Math.min(pc2.b, rd.b) - Math.max(pc2.t, rd.t);
          const afterDropCap = cur.chars.length === 1 && hasDropCap(box) && pc2.b - pc2.t > 1.7 * (rd.b - rd.t); // T|his: no space inside the word
          if (!afterDropCap && ov >= 0.5 * Math.min(pc2.b - pc2.t, rd.b - rd.t) && rd.l >= pc2.r - 1) {
            const sp = base.sz * 0.28;
            const excess = (rd.l - pc2.r) - (spaceBefore ? sp : 0);
            const host = spaceBefore ? spaceRun : (fresh ? last : run);
            if (excess >= 1.5 && host && host.t) {
              const lastCh = Array.from(host.t).pop();
              let gapRun = null, from = host;
              if (spaceBefore || !/[\p{L}\p{N}]/u.test(lastCh)) {
                const cp = Array.from(host.t); const ch = cp.pop();
                host.t = cp.join('');
                gapRun = { ...host, t: ch, spc: (host.spc || 0) + excess, special: true };
              } else if (excess - sp >= 1) {
                gapRun = { ...host, t: ' ', spc: excess - sp, special: true };
              }
              if (gapRun) {
                const at = cur.runs.indexOf(from);
                cur.runs.splice(at + 1, 0, gapRun);
                if (!host.t && cur.runs.includes(host)) cur.runs.splice(cur.runs.indexOf(host), 1);
                if (run === host || !cur.runs.includes(run)) { run = { ...base, t: '', tn, stay: false }; cur.runs.push(run); }
                cur.lastRun = run;
              }
            }
          }
        }
        run.t += t;
        if (rd) cur.chars.push({ ...rd, tx: t });
      }
      function walkInline(node) {
        for (const ch of node.childNodes) {
          if (ch.nodeType === 3) textNode(ch);
          else if (ch.nodeType === 1) {
            if (noteEls.has(ch) || SKIP.has(ch.tagName)) continue;
            if (ch.tagName === 'BR') { endPara(); continue; }
            const c = gcs(ch);
            if (c.display === 'none') continue;
            if (ch.tagName === 'WBR') continue;
            if (isInlineDisplay(c.display) && !LEAF.has(ch.tagName) && !LEAF.has(ch.tagName.toLowerCase())) walkInline(ch);
            else endPara(); // blocks, inline-blocks and inline pictures are separate boxes: the text around them is split there
          }
        }
      }
      walkInline(box);
      endPara();
      return paras;
    }

    // line clustering + geometry for one paragraph
    function layoutPara(p, bi, box, bullet) {
      const lines = [];
      let prev = null;
      // a drop cap (::first-letter) spans several lines: it must not count for the line pitch
      const [c0, c1] = p.chars;
      p.dropCap = !!(c1 && hasDropCap(box) && c0.b - c0.t > 1.7 * (c1.b - c1.t));
      for (const ch of p.dropCap ? p.chars.slice(1) : p.chars) {
        const l = lines[lines.length - 1];
        const h = ch.b - ch.t;
        if (l) {
          const ov = Math.min(l.b, ch.b) - Math.max(l.t, ch.t);
          if (ov >= 0.5 * Math.min(l.b - l.t, h) || (h <= 0 && ch.t >= l.t && ch.b <= l.b)) {
            l.t = Math.min(l.t, ch.t); l.b = Math.max(l.b, ch.b); l.l = Math.min(l.l, ch.l); l.r = Math.max(l.r, ch.r);
            if (l.fw) {
              if (prev && /\s$/.test(prev.tx)) l.fw = false; else l.fwR = Math.max(l.fwR, ch.r);
            }
            prev = ch;
            continue;
          }
        }
        // a new line starts: remember how wide its first word is (to tell whether the container width caused the break)
        const cjk = /[\u2E80-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(ch.tx);
        lines.push({ t: ch.t, b: ch.b, l: ch.l, r: ch.r, fw: !cjk, fwR: ch.r });
        prev = ch;
      }
      return lines;
    }

    const alignOf = (c) => {
      const a = c.textAlign;
      if (/center/.test(a)) return 'center';
      if (/right|end/.test(a)) return c.direction === 'rtl' ? 'left' : 'right';
      if (/justify/.test(a)) return 'justify';
      return c.direction === 'rtl' && a === 'start' ? 'right' : 'left';
    };

    const LIST_BULLET = { disc: '•', circle: '○', square: '▪' };
    const LIST_NUM = { decimal: 'arabicPeriod', 'lower-alpha': 'alphaLcPeriod', 'lower-latin': 'alphaLcPeriod', 'upper-alpha': 'alphaUcPeriod', 'upper-latin': 'alphaUcPeriod', 'lower-roman': 'romanLcPeriod', 'upper-roman': 'romanUcPeriod' };
    function ordinalOf(li) {
      const par = li.parentElement;
      let n = par && par.tagName === 'OL' && par.hasAttribute('start') ? parseInt(par.getAttribute('start'), 10) || 1 : 1;
      const rev = par && par.tagName === 'OL' && par.hasAttribute('reversed');
      if (rev) n = par.querySelectorAll(':scope > li').length;
      let first = true;
      for (const s of par ? par.children : []) {
        if (s.tagName !== 'LI') continue;
        if (s.hasAttribute('value')) n = parseInt(s.getAttribute('value'), 10) || n;
        else if (!first) n += rev ? -1 : 1;
        first = false;
        if (s === li) return n;
      }
      return n;
    }
    const bulletUsed = new Set();
    const dotLis = new Set();
    function customDot(li, lc) {
      const par = li.parentElement;
      if (!par || !/^(UL|OL|MENU)$/.test(par.tagName)) return null;
      const ps = gcs(li, '::before');
      if (!ps || ps.display === 'none' || ps.position !== 'absolute' || (ps.content !== '""' && ps.content !== "''")) return null;
      const w = px(ps.width), h = px(ps.height), fs = px(lc.fontSize);
      if (!(w >= 3 && h >= 3 && Math.abs(w - h) <= 1.5 && w <= Math.max(10, fs * 1.2))) return null;
      const bg = parseColor(ps.backgroundColor);
      if (bg.a < 0.5 || ps.backgroundImage !== 'none') return null;
      if (px(ps.borderTopWidth) + px(ps.borderLeftWidth) > 0.5 || ps.boxShadow !== 'none' || ps.transform !== 'none') return null;
      const rad = parseFloat(ps.borderTopLeftRadius) || 0;
      const round = String(ps.borderTopLeftRadius).endsWith('%') ? rad >= 35 : rad >= w * 0.35;
      return { kind: 'char', char: round ? '•' : '▪', color: hex(bg), alpha: Math.round(bg.a * info(li).opEff * 1000) / 1000, font: 'Arial' };
    }
    function bulletFor(box, bi, paraIdx) {
      if (paraIdx > 0) return null;
      let li = null;
      for (let e = box; e && e !== root.parentElement; e = e.parentElement) {
        if (gcs(e).display === 'list-item') { li = e; break; }
      }
      if (!li || bulletUsed.has(li)) return null;
      const lc = gcs(li);
      const type = lc.listStyleType;
      if (type === 'none' && lc.listStyleImage === 'none') {
        // A bullet drawn by CSS: `li::before { content: ""; position: absolute; width/height ~ a dot; background: colour }` in a
        // real <ul>/<ol>. It becomes a native bullet (so adding or removing a line moves it) and is hidden from the picture.
        const dot = customDot(li, lc);
        if (dot) { bulletUsed.add(li); dotLis.add(li); return dot; }
      }
      if (type === 'none' || lc.listStyleImage !== 'none') { if (lc.listStyleImage !== 'none') { bulletUsed.add(li); restore.add(li); restore.marker = (restore.marker || new Set()).add(li); } return null; }
      bulletUsed.add(li);
      const mc = parseColor(gcs(li, '::marker').color || lc.color);
      if (LIST_BULLET[type]) return { kind: 'char', char: LIST_BULLET[type], color: hex(mc), alpha: mc.a, font: 'Arial' };
      if (LIST_NUM[type]) return { kind: 'num', scheme: LIST_NUM[type], start: ordinalOf(li), color: hex(mc), alpha: mc.a };
      restore.marker = (restore.marker || new Set()).add(li);
      picText.push({ ch: '', reason: `list marker "${type}"` });
      return null;
    }

    // Converts the paragraphs of a container to items (free text boxes).
    function emitText(box, bi, key) {
      const paras = inlineParagraphs(box, bi);
      const bc = bi.c;
      const padL = px(bc.paddingLeft) + px(bc.borderLeftWidth), padR = px(bc.paddingRight) + px(bc.borderRightWidth);
      const br = box.getBoundingClientRect();
      const pure = Array.from(box.children).every((e) => isInlineDisplay(gcs(e).display) || e.tagName === 'BR' || noteEls.has(e));
      const out = [];
      paras.forEach((p, pi) => {
        if (p.stay && !p.runs.length) return;
        // trim
        const runs = p.runs.filter((r) => r.t !== '');
        if (!runs.length) return;
        runs[0].t = runs[0].t.replace(/^\s+/, '');
        runs[runs.length - 1].t = runs[runs.length - 1].t.replace(/\s+$/, '');
        const rr2 = runs.filter((r) => r.t !== '');
        if (!rr2.length || !p.chars.length) return;
        const lines = layoutPara(p, bi, box);
        if (!lines.length) return;
        const n = lines.length;
        const maxSz = Math.max(...rr2.map((r) => r.sz));
        const first = lines[0], last = lines[n - 1];
        let pitch;
        if (n >= 2) pitch = (((last.t + last.b) / 2) - ((first.t + first.b) / 2)) / (n - 1);
        else { const lh = px(bc.lineHeight); pitch = Number.isFinite(lh) && lh > 0 ? lh * info(box).scale : Math.max(first.b - first.t, maxSz * 1.2); }
        const cy1 = (first.t + first.b) / 2, cyN = (last.t + last.b) / 2;
        const top = cy1 - pitch / 2, bottom = cyN + pitch / 2;
        const align = alignOf(bc);
        const left = Math.min(...lines.map((l) => l.l)), right = Math.max(...lines.map((l) => l.r));
        let x0 = left, x1 = right, wrap = 'none';
        const bullet = bulletFor(box, bi, pi);
        if (n > 1) {
          wrap = 'square';
          const cl = br.left + padL, cr = br.right - padR;
          // Use the container's wrap width only when it explains every line break (the next word did not fit);
          // otherwise (inline padding, nowrap parts, forced breaks) the tightest width keeps the same lines.
          const explained = lines.slice(1).every((l, i) => (lines[i].r - lines[i].l) + (l.fwR - l.l) + maxSz * 0.2 > (cr - cl) - 1);
          if (pure && explained && cl <= left + 1 && cr >= right - 1) { x0 = cl; x1 = cr; }
          const slack = Math.max(2, (x1 - x0) * 0.012);
          if (align === 'left' || align === 'justify') x1 += slack; else if (align === 'right') x0 -= slack; else { x0 -= slack / 2; x1 += slack / 2; }
        }
        let marL = 0, indent = 0;
        // something else (an inline icon or dot) stands at the start of the first line: keep that room free
        if (!bullet && !p.dropCap && n > 1 && align === 'left') { const lead = first.l - Math.min(...lines.slice(1).map((l) => l.l)); if (lead > 3) indent = lead; }
        if (bullet) { const hang = Math.max(12, Math.round(maxSz * 1.1)); x0 -= hang; marL = hang; indent = -hang; }
        const para = {
          align, lnPts: n > 1 ? Math.round(pitch * 100) / 100 : 0, spcBefPts: 0, marL, indent, bullet,
          runs: rr2.map((r) => ({ el: r.el, t: r.t, sz: r.sz, b: r.b, i: r.i, u: r.u, strike: r.strike, color: r.color, alpha: r.alpha, spc: r.spc, lang: r.lang, href: r.href, family: r.family })),
        };
        const txt = rr2.map((r) => r.t).join('');
        out.push({ kind: 'text', key: [...key, [0, pi]], x: x0 - X0, y: top - Y0, w: x1 - x0, h: bottom - top, anchor: 'ctr', wrap, paras: [para], lines: n, text: txt, tag: box.tagName.toLowerCase() });
      });
      return out;
    }

    // ---- notes ---------------------------------------------------------------------------------------
    function collectNotes() {
      const out = [];
      for (const el of root.querySelectorAll(NOTES_SEL)) {
        let cur = '';
        const flush = () => { const t = cur.replace(/\s+/g, ' ').trim(); if (t) out.push(t); cur = ''; };
        const BLOCK = /^(P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE|TR)$/;
        const w = (n) => {
          for (const ch of n.childNodes) {
            if (ch.nodeType === 3) cur += ch.data;
            else if (ch.nodeType === 1) {
              if (ch.tagName === 'BR') flush();
              else if (BLOCK.test(ch.tagName)) { flush(); w(ch); flush(); } else w(ch);
            }
          }
        };
        w(el); flush();
      }
      return out;
    }

    // ---- tables --------------------------------------------------------------------------------------
    function tryTable(tbl, key) {
      const rows = Array.from(tbl.rows);
      if (!rows.length) return null;
      const cells = [];
      rows.forEach((tr, ri) => { for (const td of tr.cells) cells.push({ td, ri }); });
      if (!cells.length) return null;
      const tableFlags = info(tbl);
      if (tableFlags.flags.size) return { reason: `table inside ${Array.from(tableFlags.flags)[0]}` };
      if (tableFlags.clips.length && clipCuts(tbl, [tbl.getBoundingClientRect(), ...cells.map((x) => x.td.getBoundingClientRect())])) return { reason: 'table inside clip-path' };
      // complexity
      for (const { td } of cells) {
        for (const d of td.querySelectorAll('*')) {
          if (noteEls.has(d)) continue;
          const t = d.tagName;
          if (/^(IMG|SVG|CANVAS|VIDEO|IFRAME|TABLE|OBJECT|PICTURE|INPUT|BUTTON)$/i.test(t)) return { reason: `table cell contains <${t.toLowerCase()}>` };
          const c = gcs(d);
          if (c.display === 'none') continue;
          if (/flex|grid|table/.test(c.display) && c.display !== 'inline-block') return { reason: 'table cell uses flex/grid layout' };
          if (parseColor(c.backgroundColor).a > 0 || c.backgroundImage !== 'none' || px(c.borderTopWidth) + px(c.borderBottomWidth) + px(c.borderLeftWidth) + px(c.borderRightWidth) > 0) {
            if (!isInlineDisplay(c.display)) return { reason: 'table cell contains a decorated block' };
            if (c.backgroundImage !== 'none') return { reason: 'table cell contains decorated inline content' };
          }
          if (info(d).flags.size || (info(d).clips.length && clipCuts(d, [d.getBoundingClientRect()]))) return { reason: 'table cell content has effects' };
        }
      }
      const cl = (arr) => { const s = [...arr].sort((a, b) => a - b); const o = []; for (const v of s) { if (!o.length || v - o[o.length - 1] > 2.5) o.push(v); } return o; };
      const rects = cells.map((c) => c.td.getBoundingClientRect());
      const xs = cl(rects.flatMap((r) => [r.left, r.right]));
      const nearest = (arr, v) => { let b = 0; arr.forEach((a, i) => { if (Math.abs(a - v) < Math.abs(arr[b] - v)) b = i; }); return b; };
      const ncol = xs.length - 1;
      if (ncol < 1) return null;
      const nrow = rows.length;
      const grid = Array.from({ length: nrow }, () => Array(ncol).fill(null));
      const outCells = [];
      cells.forEach((c, k) => {
        const r = rects[k];
        const c0 = nearest(xs, r.left), c1 = nearest(xs, r.right);
        const cs_ = Math.max(1, c1 - c0);
        const rs_ = Math.max(1, Math.min(c.td.rowSpan || 1, nrow - c.ri));
        outCells.push({ td: c.td, r: c.ri, c: c0, cs: cs_, rs: rs_, rect: r });
      });
      for (const c of outCells) for (let i = 0; i < c.rs; i++) for (let j = 0; j < c.cs; j++) { if (grid[c.r + i]?.[c.c + j]) return { reason: 'table cells overlap' }; if (grid[c.r + i]) grid[c.r + i][c.c + j] = c; }
      const rowH = rows.map((tr) => tr.getBoundingClientRect().height);
      const tableRect = { l: xs[0], t: rows[0].getBoundingClientRect().top, r: xs[ncol] };
      const out = { kind: 'table', key, x: xs[0] - X0, y: tableRect.t - Y0, w: xs[ncol] - xs[0], h: rowH.reduce((a, b) => a + b, 0), cols: xs.slice(1).map((v, i) => v - xs[i]), rows: [], tag: 'table' };
      let ok = true;
      const tbc = gcs(tbl);
      const bgOf = (td) => {
        for (let e = td; e && e !== tbl.parentElement; e = e.parentElement) {
          const c = parseColor(gcs(e).backgroundColor);
          if (c.a > 0.01 && (e === td || /^(TR|TBODY|THEAD|TFOOT|TABLE|COLGROUP)$/.test(e.tagName))) return { color: hex(c), alpha: Math.round(c.a * info(e).opEff * 1000) / 1000 };
        }
        return null;
      };
      const side = (cc, s) => {
        const w = px(cc[`border${s}Width`]), sty = cc[`border${s}Style`];
        if (!(w > 0) || sty === 'none' || sty === 'hidden') return null;
        const col = parseColor(cc[`border${s}Color`]);
        if (col.a < 0.01) return null;
        return { w, color: hex(col), alpha: col.a, style: sty };
      };
      // the cell's borders; a hard inset shadow (a ring, or a bar along one side) or an outline is drawn as a border too
      const cellBorders = (cc) => {
        const b = { l: side(cc, 'Left'), r: side(cc, 'Right'), t: side(cc, 'Top'), b: side(cc, 'Bottom') };
        for (const q of parseShadows(cc.boxShadow)) {
          if (!q.inset || q.blur > 0.5 || q.alpha < 0.01) continue;
          const w = { l: q.spread + q.x, r: q.spread - q.x, t: q.spread + q.y, b: q.spread - q.y };
          for (const k of ['l', 'r', 't', 'b']) if (w[k] > 0.4) b[k] = { w: w[k], color: q.color, alpha: q.alpha, style: 'solid' };
        }
        const oc = parseColor(cc.outlineColor);
        if (cc.outlineStyle !== 'none' && px(cc.outlineWidth) > 0 && oc.a > 0.01) for (const k of ['l', 'r', 't', 'b']) b[k] = { w: px(cc.outlineWidth), color: hex(oc), alpha: oc.a, style: cc.outlineStyle };
        return b;
      };
      for (let r = 0; r < nrow; r++) {
        const row = { h: rowH[r], cells: [] };
        for (let c = 0; c < ncol; c++) {
          const g = grid[r][c];
          if (!g) { row.cells.push({ rs: 1, cs: 1, paras: [], anchor: 't', mar: { l: 0, r: 0, t: 0, b: 0 } }); continue; }
          if (g.r !== r || g.c !== c) { row.cells.push({ hMerge: g.c !== c, vMerge: g.r !== r && g.c === c }); if (g.r !== r && g.c !== c) row.cells[row.cells.length - 1].vMerge = true; continue; }
          const td = g.td;
          const cc = gcs(td);
          const found = []; // { para, top, bot }, put in the order they stand on the page below
          const boxes = [td, ...Array.from(td.querySelectorAll('*')).filter((d) => !isInlineDisplay(gcs(d).display) && gcs(d).display !== 'none' && !LEAF.has(d.tagName))];
          for (const bx of boxes) {
            if (noteEls.has(bx)) continue;
            const bi = info(bx);
            const ps = inlineParagraphs(bx, bi);
            ps.forEach((p, pi) => {
              if (p.stay) ok = false;
              const runs = p.runs.filter((q) => q.t !== '');
              if (!runs.length || !p.chars.length) return;
              runs[0].t = runs[0].t.replace(/^\s+/, ''); runs[runs.length - 1].t = runs[runs.length - 1].t.replace(/\s+$/, '');
              const rr2 = runs.filter((q) => q.t !== '');
              if (!rr2.length) return;
              const lines = layoutPara(p, bi, bx);
              const n = lines.length;
              const top = lines[0].t, bot = lines[n - 1].b;
              let pitch = 0;
              if (n >= 2) pitch = ((lines[n - 1].t + lines[n - 1].b) / 2 - (lines[0].t + lines[0].b) / 2) / (n - 1);
              const bullet = bulletFor(bx, bi, pi);
              const hang = bullet ? Math.max(12, Math.round(Math.max(...rr2.map((q) => q.sz)) * 1.1)) : 0;
              const txt = rr2.map((q) => q.t).join('');
              found.push({ top, bot, para: {
                align: alignOf(bi.c), lnPts: pitch > 0 ? Math.round(pitch * 100) / 100 : 0, spcBefPts: 0, marL: hang, indent: -hang, bullet,
                runs: rr2.map((q) => ({ el: q.el, t: q.t, sz: q.sz, b: q.b, i: q.i, u: q.u, strike: q.strike, color: q.color, alpha: q.alpha, spc: q.spc, lang: q.lang, href: q.href, family: q.family })), text: txt,
              } });
            });
          }
          found.sort((a, b) => a.top - b.top);
          const paras = found.map((f, i) => { if (i) f.para.spcBefPts = Math.max(0, Math.round((f.top - found[i - 1].bot) * 10) / 10); return f.para; });
          const va = cc.verticalAlign;
          const fill = cfg.mode === 'editable' ? bgOf(td) : null;
          const bw = (s) => px(cc[`border${s}Width`]);
          row.cells.push({
            cs: g.cs, rs: g.rs, paras, anchor: va === 'middle' ? 'ctr' : va === 'bottom' ? 'b' : 't', fill,
            mar: { l: px(cc.paddingLeft) + bw('Left') / 2, r: px(cc.paddingRight) + bw('Right') / 2, t: px(cc.paddingTop) + bw('Top') / 2, b: px(cc.paddingBottom) + bw('Bottom') / 2 },
            borders: cfg.mode === 'editable' ? cellBorders(cc) : null,
          });
        }
        out.rows.push(row);
      }
      void tbc;
      if (!ok) return { reason: 'table text cannot be mapped (stays in the picture)' };
      out.text = out.rows.flatMap((r) => r.cells.flatMap((c) => (c.paras || []).map((p) => p.text))).join('\n');
      return out;
    }

    // ---- editable paint ------------------------------------------------------------------------------
    function parseShadows(v) {
      if (!v || v === 'none') return [];
      const parts = []; let depth = 0, cur = '';
      for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch; }
      parts.push(cur);
      return parts.map((s) => {
        s = s.trim();
        const inset = /\binset\b/.test(s);
        const cm = /(rgba?\([^)]*\)|color\([^)]*\)|#[0-9a-f]+|[a-z]+\([^)]*\))/i.exec(s);
        const nums = s.replace(cm ? cm[0] : '', '').replace('inset', '').trim().split(/\s+/).map((q) => parseFloat(q));
        const col = parseColor(cm ? cm[0] : 'rgba(0,0,0,.5)');
        return { x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, inset, color: hex(col), alpha: col.a };
      });
    }
    const makesContext = (e) => {
      const c = gcs(e), par = e.parentElement ? gcs(e.parentElement) : null;
      return (c.zIndex !== 'auto' && (c.position !== 'static' || (par && /flex|grid/.test(par.display)))) || parseFloat(c.opacity) < 1 || c.transform !== 'none' || c.filter !== 'none' || c.isolation === 'isolate'
        || c.mixBlendMode !== 'normal' || c.position === 'fixed' || c.position === 'sticky' || c.clipPath !== 'none' || (c.maskImage && c.maskImage !== 'none');
    };
    // A ::before / ::after with a negative z-index sinks behind the background of a plain ancestor: the browser does not show
    // it, so a capture of the element on its own must not show it either.
    const sunk = (el, ps) => {
      if (!(ps.position !== 'static' && Number(ps.zIndex) < 0) || makesContext(el)) return false;
      for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement && !makesContext(e); e = e.parentElement) if (parseColor(gcs(e).backgroundColor).a > 0.99) return true;
      return false;
    };
    // Viewport box of an absolutely positioned ::before / ::after that may paint outside its element, else null.
    const pseudoBox = (el, ps) => {
      if (ps.position !== 'absolute' || !(parseFloat(ps.width) >= 0) || !(parseFloat(ps.height) >= 0)) return null;
      let cb = el;
      while (cb && cb !== root && gcs(cb).position === 'static' && gcs(cb).transform === 'none') cb = cb.parentElement;
      if (!cb) return null;
      const k = info(cb).scale, q = cb.getBoundingClientRect(), cc = gcs(cb);
      const add = ps.boxSizing === 'border-box' ? [0, 0] : [px(ps.paddingLeft) + px(ps.paddingRight) + px(ps.borderLeftWidth) + px(ps.borderRightWidth), px(ps.paddingTop) + px(ps.paddingBottom) + px(ps.borderTopWidth) + px(ps.borderBottomWidth)];
      const w = px(ps.width) + add[0], h = px(ps.height) + add[1];
      const l = px(cc.borderLeftWidth) + px(ps.left) + px(ps.marginLeft), t = px(cc.borderTopWidth) + px(ps.top) + px(ps.marginTop);
      let pts = [[0, 0], [w, 0], [0, h], [w, h]];
      if (ps.transform !== 'none') {
        const mt = new DOMMatrix(ps.transform), [ox, oy] = ps.transformOrigin.split(' ').map(px);
        pts = pts.map(([x, y]) => { const z = mt.transformPoint(new DOMPoint(x - ox, y - oy)); return [z.x + ox, z.y + oy]; });
      }
      let e = 0;
      for (const sh of parseShadows(ps.boxShadow)) if (!sh.inset) e = Math.max(e, Math.max(Math.abs(sh.x), Math.abs(sh.y)) + sh.blur * 1.5 + Math.max(0, sh.spread));
      for (const b of String(ps.filter).matchAll(/blur\(([\d.]+)px\)/g)) e += 3 * Number(b[1]);
      const xs = pts.map((z) => z[0]), ys = pts.map((z) => z[1]);
      return { l: q.left + (l + Math.min(...xs) - e) * k, t: q.top + (t + Math.min(...ys) - e) * k, r: q.left + (l + Math.max(...xs) + e) * k, b: q.top + (t + Math.max(...ys) + e) * k };
    };
    // How far a filter paints outside the box it is applied to (its own, or one of an ancestor inside the slide).
    const filterSpread = (el) => {
      let m = 0;
      for (let e = el; e && e !== root.parentElement; e = e.parentElement) {
        const f = gcs(e).filter;
        if (!f || f === 'none') continue;
        const k = info(e).scale;
        for (const b of f.matchAll(/blur\(([\d.]+)px\)/g)) m += 3 * Number(b[1]) * k;
        for (const d of f.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)) { const n = (d[1].replace(/[a-z]+\([^)]*\)/gi, '').match(/-?[\d.]+(?=px)/g) || []).map(Number); m += (Math.max(Math.abs(n[0] || 0), Math.abs(n[1] || 0)) + 3 * (n[2] || 0)) * k; }
      }
      return m;
    };
    function paintOf(el, bi, key) {
      const c = bi.c;
      const tag = el.tagName;
      const br = el.getBoundingClientRect();
      const empty = br.width < 0.5 || br.height < 0.5; // may still carry a ::before / ::after with a size of its own
      const pseudoBoxes = [];
      if (!empty && (br.right < X0 - 1 || br.left > X0 + W + 1 || br.bottom < Y0 - 1 || br.top > Y0 + H + 1)) return null;
      if (c.visibility !== 'visible' || bi.opEff < 0.01) return null;
      const leaf = /^(svg|canvas|img|video|iframe|object|embed)$/i.test(tag);
      const bg = parseColor(c.backgroundColor);
      const bgImg = c.backgroundImage !== 'none';
      const bw = { t: px(c.borderTopWidth), r: px(c.borderRightWidth), b: px(c.borderBottomWidth), l: px(c.borderLeftWidth) };
      const bs = { t: c.borderTopStyle, r: c.borderRightStyle, b: c.borderBottomStyle, l: c.borderLeftStyle };
      const bcol = { t: parseColor(c.borderTopColor), r: parseColor(c.borderRightColor), b: parseColor(c.borderBottomColor), l: parseColor(c.borderLeftColor) };
      const sides = ['t', 'r', 'b', 'l'].filter((k) => bw[k] > 0 && bs[k] !== 'none' && bs[k] !== 'hidden' && bcol[k].a > 0.01);
      const shadows = parseShadows(c.boxShadow);
      const outline = c.outlineStyle !== 'none' && px(c.outlineWidth) > 0 && parseColor(c.outlineColor).a > 0.01;
      const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => {
        const v = c[`border${k}Radius`].split(/\s+/)[0];
        return v.endsWith('%') ? parseFloat(v) / 100 * Math.min(br.width, br.height) : px(v);
      });
      const radDiffer = Math.max(...rad) - Math.min(...rad) > 0.75;
      // pseudo-elements with paint or text
      let pseudo = false;
      for (const pe of ['::before', '::after']) {
        if (pe === '::before' && dotLis.has(el)) continue; // the CSS bullet became a native bullet
        const ps = gcs(el, pe);
        if (!ps || ps.content === 'none' || ps.content === 'normal' || ps.display === 'none') continue;
        if (sunk(el, ps)) { hideRules.push(`[data-sc-i="${idOf(el)}"]${pe}{visibility:hidden!important}`); continue; }
        const pbg = parseColor(ps.backgroundColor).a > 0.01 || ps.backgroundImage !== 'none';
        const pbd = px(ps.borderTopWidth) + px(ps.borderBottomWidth) + px(ps.borderLeftWidth) + px(ps.borderRightWidth) > 0;
        const str = ps.content.replace(/^"|"$/g, '');
        const ptext = ps.content !== '""' && /\S/.test(str.replace(/\\[0-9a-f]+\s?/gi, 'x'));
        if (pbg || pbd || ptext || ps.content.startsWith('url(') || /counter|attr/.test(ps.content)) {
          pseudo = true;
          const pb = pseudoBox(el, ps);
          if (pb) pseudoBoxes.push(pb);
          if (ptext || /counter|attr/.test(ps.content)) {
            gen.push(str);
            const id = idOf(el);
            const f = ps.webkitTextFillColor || ps.color;
            hideRules.push(`[data-sc-i="${id}"]${pe}{-webkit-text-fill-color:${f}!important;-webkit-text-stroke-color:${ps.webkitTextStrokeColor}!important;text-decoration-color:${ps.textDecorationColor}!important;text-shadow:${ps.textShadow}!important}`);
          }
        }
      }
      if (empty && !pseudoBoxes.length) return null;
      const own = bi.own;
      const hasPaint = bg.a > 0.01 || bgImg || sides.length || shadows.length || outline || pseudo;
      if (tag.toLowerCase() === 'img' && !(el.complete && el.naturalWidth > 0)) { warnings.push('an image did not load and was skipped'); return null; }
      const leafPic = leaf || /^(input|textarea|select|audio)$/i.test(tag);
      const complexShadow = shadows.length > 1 || shadows.some((s) => s.inset || s.spread !== 0);
      const restoreText = restore.has(el);
      const clipCut = bi.clips.length > 0 && (shadows.length > 0 || outline || clipCuts(el, [br]));
      const special = own.filter || own.blend || own.mask || (bi.c.clipPath !== 'none' && clipCut);
      // sides of different colours that meet in a mitre (a triangle or arrow drawn with borders)
      const colRule = c.columnRuleStyle !== 'none' && px(c.columnRuleWidth) > 0 && (c.columnCount !== 'auto' || c.columnWidth !== 'auto');
      const mitred = [['t', 'r'], ['r', 'b'], ['b', 'l'], ['l', 't']].some(([a, b]) => bw[a] > 2 && bw[b] > 2 && (sides.includes(a) || sides.includes(b)) && (sides.includes(a) !== sides.includes(b) || hex(bcol[a]) !== hex(bcol[b])));
      const broken = hasPaint && isInlineDisplay(c.display) && !leafPic && el.getClientRects().length > 1; // an inline highlight that wraps
      let needsImage = mitred || broken || colRule || leafPic || bgImg || special || complexShadow || outline || radDiffer || pseudo || restoreText || (hasPaint && (bi.rot || bi.flags.size > 0 || clipCut));
      if (!hasPaint && !leafPic && !restoreText && !colRule) return null;
      if (!needsImage) {
        // native shapes
        const res = [];
        const uniform = sides.length === 4 && ['r', 'b', 'l'].every((k) => bw[k] === bw.t && bs[k] === bs.t && hex(bcol[k]) === hex(bcol.t) && bcol[k].a === bcol.t.a);
        const rmax = Math.max(...rad);
        const minDim = Math.min(br.width, br.height);
        const r0 = rel(br);
        let geom = 'rect', adj = 0;
        if (rmax > 0.5) {
          if (rmax >= minDim / 2 - 0.5 && Math.abs(br.width - br.height) < 1.5) geom = 'ellipse';
          else { geom = 'roundRect'; adj = Math.min(50000, (rmax / minDim) * 100000); }
        }
        const isTable = tag === 'TABLE';
        const fill = bg.a > 0.01 && !(isTable && cfg.mode === 'editable') ? { color: hex(bg), alpha: Math.round(bg.a * bi.opEff * 1000) / 1000 } : null;
        let line = null, shp = r0;
        if (uniform) {
          const w = bw.t;
          line = { w, color: hex(bcol.t), alpha: Math.round(bcol.t.a * bi.opEff * 1000) / 1000, style: bs.t };
          shp = { x: r0.x + w / 2, y: r0.y + w / 2, w: r0.w - w, h: r0.h - w };
          if (geom === 'roundRect') adj = Math.min(50000, (Math.max(0, rmax - w / 2) / Math.min(shp.w, shp.h)) * 100000);
        }
        const sh = shadows[0] ? { x: shadows[0].x, y: shadows[0].y, blur: shadows[0].blur, color: shadows[0].color, alpha: Math.round(shadows[0].alpha * bi.opEff * 1000) / 1000 } : null;
        if (fill || line || sh) res.push({ kind: 'shape', key, ...shp, geom, adj, fill, line, shadow: sh, name: `Box ${el.tagName.toLowerCase()}` });
        if (!uniform && sides.length) {
          for (const k of sides) {
            const w = bw[k];
            const ln = { w, color: hex(bcol[k]), alpha: Math.round(bcol[k].a * bi.opEff * 1000) / 1000, style: bs[k] };
            const L = { t: { x: r0.x, y: r0.y + w / 2, w: r0.w, h: 0 }, b: { x: r0.x, y: r0.y + r0.h - w / 2, w: r0.w, h: 0 }, l: { x: r0.x + w / 2, y: r0.y, w: 0, h: r0.h }, r: { x: r0.x + r0.w - w / 2, y: r0.y, w: 0, h: r0.h } }[k];
            res.push({ kind: 'line', key, ...L, line: ln, name: `Border ${k}` });
          }
        }
        return res;
      }
      // image capture of this element's own paint (+ pseudo-elements + its own text)
      const id = idOf(el);
      let m = 0;
      for (const s of shadows) m = Math.max(m, Math.abs(s.x) + Math.abs(s.y) + s.blur * 1.5 + Math.max(0, s.spread));
      if (outline) m = Math.max(m, px(c.outlineWidth) + px(c.outlineOffset));
      m += filterSpread(el);
      if (restoreText) m = Math.max(m, px(c.fontSize) * bi.scale * 0.15 + px(c.webkitTextStrokeWidth)); // glyphs may reach past the box
      let box = { l: br.left, t: br.top, r: br.right, b: br.bottom };
      // in perspective a plane can pass the viewer, and then its reported box is wrong: take all it may paint on
      if (/^matrix3d/.test(c.transform) && el.parentElement && gcs(el.parentElement).perspective !== 'none') { const q = info(el.parentElement).clip; box = q ? { l: q.l, t: q.t, r: q.r, b: q.b } : { l: X0, t: Y0, r: X0 + W, b: Y0 + H }; }
      for (const q of pseudoBoxes) box = { l: Math.min(box.l, q.l), t: Math.min(box.t, q.t), r: Math.max(box.r, q.r), b: Math.max(box.b, q.b) };
      if (/^svg$/i.test(tag) && c.overflowX === 'visible') {
        // a drawing may paint outside its own box
        for (const d of el.querySelectorAll('path,rect,circle,ellipse,line,polygon,polyline,text,image,use')) {
          if (d.closest('defs,symbol,clipPath,mask,pattern,marker')) continue;
          const dc = gcs(d), q = d.getBoundingClientRect();
          if (dc.display === 'none' || dc.visibility !== 'visible' || (!q.width && !q.height)) continue;
          const mt = d.getScreenCTM && d.getScreenCTM();
          const sw = dc.stroke === 'none' ? 0 : px(dc.strokeWidth) / 2 * (mt ? Math.hypot(mt.a, mt.b) : 1);
          box = { l: Math.min(box.l, q.left - sw), t: Math.min(box.t, q.top - sw), r: Math.max(box.r, q.right + sw), b: Math.max(box.b, q.bottom + sw) };
        }
      }
      const x0 = Math.max(X0, box.l - m), y0 = Math.max(Y0, box.t - m), x1 = Math.min(X0 + W, box.r + m), y1 = Math.min(Y0 + H, box.b + m);
      if (x1 - x0 < 1 || y1 - y0 < 1) return null;
      const reasons = [];
      if (leafPic) reasons.push(tag.toLowerCase());
      if (bgImg) reasons.push('background image / gradient');
      if (special) reasons.push('filter / mask / blend');
      if (colRule) reasons.push('column rule');
      if (mitred) reasons.push('shape drawn with borders');
      if (broken) reasons.push('highlight over several lines');
      if (complexShadow) reasons.push('complex shadow');
      if (radDiffer) reasons.push('unequal corner radii');
      if (pseudo) reasons.push('::before/::after');
      if (bi.rot) reasons.push('rotated');
      if (restoreText) reasons.push('text kept as image');
      return [{ kind: 'pic', key, x: x0 - X0, y: y0 - Y0, w: x1 - x0, h: y1 - y0, iso: id, deep: !!leafPic, reasons, name: `${tag.toLowerCase()} image`, descr: leafPic && (el.getAttribute('alt') || el.getAttribute('aria-label') || (el.querySelector && el.querySelector('title') && el.querySelector('title').textContent)) || '' }];
    }

    // ---- text inside an inline SVG ------------------------------------------------------------------
    // A plain <text> (upright, one solid fill, nothing painted over it) becomes text boxes, one per line and per separately
    // placed piece, and is hidden from the picture. Returns null when the element has to stay in the picture.
    const svgItems = [];
    function svgText(el, svg, key) {
      const parts = [el, ...el.querySelectorAll('*')];
      if (parts.some((e) => !/^(text|tspan|a|title|desc)$/i.test(e.tagName) || e.hasAttribute('rotate') || e.hasAttribute('textLength'))) return null;
      const m = el.getScreenCTM && el.getScreenCTM();
      if (!m || !(m.a > 0) || Math.abs(m.b) > 0.001 || Math.abs(m.c) > 0.001 || Math.abs(m.a - m.d) > 0.01 * m.a) return null;
      const scale = m.a;
      const segs = [];
      let cur = null, space = false;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let tn = tw.nextNode(); tn; tn = tw.nextNode()) {
        const par = tn.parentElement;
        if (/^(title|desc)$/i.test(par.tagName)) continue;
        if (!/\S/.test(tn.data)) { space = true; continue; }
        const pi = info(par), c = pi.c;
        if (c.display === 'none' || c.visibility !== 'visible' || pi.opEff < 0.01) return null;
        if (Array.from(pi.flags).some((f) => f !== 'rotated')) return null;
        if (c.writingMode && c.writingMode !== 'horizontal-tb') return null;
        if (!/^(rgb|color\()/.test(c.fill) || (c.stroke !== 'none' && parseColor(c.stroke).a > 0.01 && px(c.strokeWidth) > 0)) return null;
        const fill = parseColor(c.fill);
        const alpha = fill.a * parseFloat(c.fillOpacity || '1') * pi.opEff;
        const sz = px(c.fontSize) * scale;
        if (alpha < 0.01 || sz < 1) return null;
        const deco = decoOf(par);
        const base = {
          el: idOf(par), sz, b: Number(c.fontWeight) >= 600, i: /italic|oblique/.test(c.fontStyle), u: deco.u, strike: deco.s, color: hex(fill), alpha: Math.round(alpha * 1000) / 1000,
          spc: c.letterSpacing === 'normal' ? 0 : px(c.letterSpacing) * scale, lang: langOf(par), href: hrefOf(par), family: c.fontFamily,
        };
        const anchor = c.textAnchor === 'middle' ? 'center' : c.textAnchor === 'end' ? 'right' : 'left';
        const rects = [];
        let off = 0, prevLetter = false, fresh = true;
        for (const ch of Array.from(tn.data)) {
          const o = off; off += ch.length;
          if (isWs(ch)) { space = true; prevLetter = false; continue; }
          const rg = document.createRange();
          rg.setStart(tn, o); rg.setEnd(tn, o + ch.length);
          const q = Array.from(rg.getClientRects()).find((r) => r.width > 0 && r.height > 0);
          if (!q) { if (cur && !fresh) { cur.runs[cur.runs.length - 1].t += ch; continue; } return null; }
          const cxm = (q.left + q.right) / 2, cym = (q.top + q.bottom) / 2;
          if (cxm < slideBox.l || cxm > slideBox.r || cym < slideBox.t || cym > slideBox.b) return null;
          if (pi.clip && (cxm < pi.clip.l - 1 || cxm > pi.clip.r + 1 || cym < pi.clip.t - 1 || cym > pi.clip.b + 1)) return null;
          rects.push(q);
          const gap = cur ? q.left - cur.r : 0;
          const joins = cur && Math.min(cur.b, q.bottom) - Math.max(cur.t, q.top) >= 0.5 * Math.min(cur.b - cur.t, q.height) && gap > -0.5 * sz && gap < 0.8 * sz + Math.abs(base.spc);
          if (!joins) { cur = { l: q.left, r: q.right, t: q.top, b: q.bottom, anchor, runs: [] }; segs.push(cur); fresh = true; } else if (space) cur.runs[cur.runs.length - 1].t += ' ';
          if (fresh) { cur.runs.push({ ...base, t: '' }); fresh = false; }
          cur.runs[cur.runs.length - 1].t += TT(ch, c.textTransform, prevLetter);
          prevLetter = isLetter(ch); space = false;
          cur.l = Math.min(cur.l, q.left); cur.r = Math.max(cur.r, q.right); cur.t = Math.min(cur.t, q.top); cur.b = Math.max(cur.b, q.bottom);
        }
        if (clipCuts(par, rects)) return null;
      }
      if (!segs.length) return null;
      // a shape painted later that may lie over the words: a text box on top would look different
      for (const o of svg.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,image,use,foreignObject')) {
        if (!(el.compareDocumentPosition(o) & Node.DOCUMENT_POSITION_FOLLOWING) || o.closest('defs,symbol,clipPath,mask,pattern,marker')) continue;
        const oc = gcs(o);
        if (oc.display === 'none' || oc.visibility !== 'visible' || parseFloat(oc.opacity) < 0.01) continue;
        if (!/^(image|use|foreignObject)$/i.test(o.tagName) && (oc.fill === 'none' || (/^rgb/.test(oc.fill) && parseColor(oc.fill).a * parseFloat(oc.fillOpacity || '1') < 0.01))) continue;
        const r = o.getBoundingClientRect();
        if (segs.some((g) => Math.min(g.r, r.right) - Math.max(g.l, r.left) > 1 && Math.min(g.b, r.bottom) - Math.max(g.t, r.top) > 1)) return null;
      }
      const id = idOf(el);
      hideRules.push(`[data-sc-i="${id}"],[data-sc-i="${id}"] *{fill:transparent!important;stroke:transparent!important;text-decoration-color:transparent!important}`);
      return segs.map((g, gi) => ({
        kind: 'text', key: [...key, [0, segN++], [0, gi]], x: g.l - X0, y: g.t - Y0, w: g.r - g.l, h: g.b - g.t, anchor: 'ctr', wrap: 'none', lines: 1, tag: 'text', text: g.runs.map((r) => r.t).join(''),
        paras: [{ align: g.anchor, lnPts: 0, spcBefPts: 0, marL: 0, indent: 0, bullet: null, runs: g.runs }],
      }));
    }
    let segN = 0;

    // ---- main walk -----------------------------------------------------------------------------------
    const tag0 = (e) => e.tagName;
    const list = [];
    const direct = []; // finished items (native tables and their own paint)
    let ord = 0;
    function walk(el, parentCtx) {
      if (SKIP.has(el.tagName) || noteEls.has(el) || consumed.has(el)) return;
      const bi = info(el);
      const c = bi.c;
      if (c.display === 'none') {
        const tx = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (tx && el !== root && displayNone.length < 20 && !LEAF.has(tag0(el))) displayNone.push({ len: tx.length, sample: tx.slice(0, 50) });
        return;
      }
      ord++;
      const order = ord;
      const cx = ctxOf(el, parentCtx, order);
      const tag = el.tagName;
      const isLeaf = LEAF.has(tag) || LEAF.has(tag.toLowerCase());
      if (tag === 'TABLE') {
        const t = tryTable(el, [...cx.key, [0.25, order]]);
        if (t && t.kind === 'table') {
          for (const d of el.querySelectorAll('*')) consumed.add(d);
          if (mode === 'editable') { const p = paintOf(el, bi, cx.own); if (p) direct.push(...p); }
          direct.push(t);
          return;
        }
        if (t && t.reason) warnings.push(`${t.reason}: its text becomes plain text boxes`);
      }
      list.push({ kind: 'el', el, bi, cx, order });
      if (isLeaf) {
        if (/^svg$/i.test(tag) && c.visibility === 'visible' && bi.opEff >= 0.01) {
          let tx = '';
          for (const t of el.querySelectorAll('text')) {
            const its = svgText(t, el, [...cx.key, [0.25, order]]);
            if (its) svgItems.push(...its); else tx += (t.textContent || '').replace(/\s+/g, '');
          }
          if (tx) picText.push({ ch: tx, reason: 'svg' });
        }
        return;
      }
      if (!isInlineDisplay(c.display)) list.push({ kind: 'container', el, bi, cx, order });
      for (const ch of el.children) walk(ch, cx.ctx ? { key: cx.key } : parentCtx);
    }
    walk(root, { key: [] });

    // pass 1: text containers (decides what stays in the picture)
    const outItems = [];
    for (const e of list) {
      if (e.kind !== 'container') continue;
      outItems.push(...emitText(e.el, e.bi, [...e.cx.key, [0.25, e.order]]));
    }
    outItems.push(...svgItems);
    // elements whose own text stays visible in the picture keep their glyph paint
    const picChars = {};
    for (const p of picText) { picChars[p.reason] = (picChars[p.reason] || '') + p.ch; }
    for (const e of restore) {
      const i = idOf(e);
      const c = gcs(e);
      hideRules.push(`[data-sc-i="${i}"]{-webkit-text-fill-color:${c.webkitTextFillColor}!important;-webkit-text-stroke-color:${c.webkitTextStrokeColor}!important;text-decoration-color:${c.textDecorationColor}!important;text-shadow:${c.textShadow}!important}`);
    }
    for (const li of dotLis) hideRules.push(`[data-sc-i="${idOf(li)}"]::before{background-color:transparent!important;border-color:transparent!important;box-shadow:none!important}`);
    if (restore.marker) for (const li of restore.marker) {
      const i = idOf(li);
      const mc = gcs(li, '::marker');
      hideRules.push(`[data-sc-i="${i}"]::marker{color:${mc.color}!important;-webkit-text-fill-color:${mc.color}!important}`);
    }
    // pass 2: element paint (editable mode only)
    if (mode === 'editable') {
      for (const e of list) {
        if (e.kind !== 'el') continue;
        const p = paintOf(e.el, e.bi, e.cx.own);
        if (p) outItems.push(...(Array.isArray(p) ? p : [p]));
      }
    }
    outItems.push(...direct);
    outItems.sort((a, b) => cmpKey(a.key, b.key));

    // elements that need a platform-font lookup on the host side
    const fontEls = new Set();
    for (const it of outItems) {
      if (it.kind === 'text') for (const p of it.paras) for (const r of p.runs) fontEls.add(r.el);
      if (it.kind === 'table') for (const row of it.rows) for (const cell of row.cells) for (const p of cell.paras || []) for (const r of p.runs) fontEls.add(r.el);
    }
    const sty = document.createElement('style');
    sty.id = 'sc-hide';
    // The hide rules must apply at once: a deck rule such as `* { transition-duration: .2s !important }` (typical under
    // prefers-reduced-motion) would otherwise fade the text out over 200 ms and the screenshot would catch it half way.
    sty.textContent = '*,*::before,*::after{transition:none!important}*:not(svg):not(svg *){-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-decoration-color:transparent!important;text-shadow:none!important}'
      + 'html.sc-iso *{visibility:hidden!important}html.sc-iso [data-sc-iso]{visibility:visible!important}html.sc-iso [data-sc-iso=deep] *{visibility:visible!important}html.sc-iso,html.sc-iso body{background:transparent!important}'
      + hideRules.join('');
    document.documentElement.appendChild(sty);
    S.hideStyle = sty;
    const bgc = (() => {
      for (let e = root; e; e = e.parentElement) { const c = parseColor(gcs(e).backgroundColor); if (c.a > 0.01) return { color: hex(c), alpha: c.a }; }
      return { color: 'FFFFFF', alpha: 1 };
    })();
    // a slide with its own opaque, full-size background colour hides whatever lies behind it
    const rootInfo = info(root), rootR = root.getBoundingClientRect();
    const covers = parseColor(rootInfo.c.backgroundColor).a > 0.995 && rootInfo.opEff > 0.995 && !rootInfo.flags.size && !rootInfo.clips.length && !(parseFloat(rootInfo.c.borderTopLeftRadius) > 0)
      && rootR.left <= X0 + 1 && rootR.top <= Y0 + 1 && rootR.right >= X0 + W - 1 && rootR.bottom >= Y0 + H - 1;
    for (const it of outItems) { if (it.kind === 'text') stats.text++; else if (it.kind === 'table') stats.tables++; else if (it.kind === 'pic') stats.pictures++; else stats.shapes++; }
    const picTextOut = Object.entries(picChars).map(([reason, text]) => ({ reason, text }));
    return {
      index: st.index, total: st.total, via: st.via, w: W, h: H, rect: { x: X0, y: Y0, w: W, h: H }, scroll: { x: window.scrollX, y: window.scrollY },
      inner: root.innerText || '', notes: collectNotes(), title: document.title, htmlLang: lang0, bg: bgc, covers, items: outItems,
      picText: picTextOut, hiddenText: Object.values(hiddenBy).join(''), hidden: Object.entries(hiddenBy).map(([why, text]) => ({ why, text })), displayNone, revealed: revealInfo.forced, generated: gen, warnings, stats, fontEls: Array.from(fontEls),
    };
  };

  // Resolves once two frames have passed and no finite animation or transition is running (capped), so a screenshot never
  // catches a style change half way.
  S.quiet = function (cap) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        let busy = 0;
        try { for (const a of document.getAnimations()) { const t = a.effect && a.effect.getComputedTiming(); if (a.playState === 'running' && t && Number.isFinite(t.endTime)) busy++; } } catch (e) { /* ignore */ }
        if (!busy || performance.now() - t0 > cap) resolve(busy);
        else setTimeout(tick, 40);
      };
      requestAnimationFrame(() => requestAnimationFrame(tick));
    });
  };
  // 'loaded' | 'failed' (declared by @font-face or a font stylesheet link, but never loaded) | 'none' (not a web font of the deck)
  S.webFontState = function (family) {
    const f = String(family).toLowerCase().replace(/["']/g, '');
    const faces = Array.from(document.fonts).filter((x) => String(x.family).toLowerCase().replace(/["']/g, '') === f);
    if (faces.some((x) => x.status === 'loaded')) return 'loaded';
    if (faces.length) return 'failed';
    const want = f.replace(/\s+/g, '+');
    for (const l of document.querySelectorAll('link[href]')) {
      let h = '';
      try { h = decodeURIComponent(l.getAttribute('href')).toLowerCase().replace(/\s+/g, '+'); } catch (e) { h = l.getAttribute('href').toLowerCase(); }
      if (/font/.test(h) && h.includes(want)) return 'failed';
    }
    return 'none';
  };
  S.isoOn = function (id, deep) {
    document.documentElement.classList.add('sc-iso');
    const el = document.querySelector(`[data-sc-i="${id}"]`);
    if (el) el.setAttribute('data-sc-iso', deep ? 'deep' : '');
    return !!el;
  };
  // Shows only what lies behind the slide (a page-level canvas, gradient or picture outside the slide element).
  S.backdrop = function (on) {
    const root = S.slideEl(S.state().index);
    let st = document.getElementById('sc-backdrop');
    if (st) st.remove();
    root.removeAttribute('data-sc-root');
    if (!on) return;
    root.setAttribute('data-sc-root', '');
    st = document.createElement('style');
    st.id = 'sc-backdrop';
    st.textContent = '[data-sc-root],[data-sc-root] *,[data-sc-root]::before,[data-sc-root]::after,[data-sc-root] *::before,[data-sc-root] *::after{visibility:hidden!important}';
    document.documentElement.appendChild(st);
  };
  S.isoOff = function () {
    document.documentElement.classList.remove('sc-iso');
    for (const e of document.querySelectorAll('[data-sc-iso]')) e.removeAttribute('data-sc-iso');
  };
  S.cleanup = function () {
    S.isoOff();
    for (const e of ambientEls) e.removeAttribute('data-sc-amb');
    ambientEls.clear();
    if (revealStyle) { revealStyle.remove(); revealStyle = null; }
    if (S.hideStyle) { S.hideStyle.remove(); S.hideStyle = null; }
    for (const e of marked) e.removeAttribute('data-sc-i');
    marked.clear();
    hideRules = [];
    infoCache.clear();
    idSeq = 0;
  };
  S.speakerNotes = function (i) {
    const tag = document.getElementById('speaker-notes');
    if (!tag) return [];
    try { const a = JSON.parse(tag.textContent); return Array.isArray(a) && typeof a[i] === 'string' ? a[i].split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : []; } catch (e) { return []; }
  };
  // Text of the slide as the browser renders it (independent of the extraction above).
  S.innerText = function (i) {
    const el = S.slideEl(i);
    return el ? el.innerText : '';
  };
}
