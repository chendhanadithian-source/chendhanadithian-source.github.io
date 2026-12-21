// Shared by every page of the site: each part runs only where its elements are
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const page = document.body.dataset.page || 'home';

/* ---------- arriving and leaving: a curtain of light sweeps across ---------- */
const curtain = document.createElement('div');
curtain.className = 'curtain';
document.body.appendChild(curtain);

$$('a[href$=".html"], a[href*=".html#"]').forEach(a => a.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  e.preventDefault();
  curtain.classList.add('closing');
  setTimeout(() => { location.href = a.getAttribute('href'); }, reduce ? 0 : 650);
}));
addEventListener('pageshow', e => { if (e.persisted) curtain.classList.remove('closing'); });

/* ---------- the opening (the home page, once a visit) ---------- */
const intro = $('#intro');
let firstVisit = true;
try { firstVisit = !sessionStorage.getItem('altheaSeen'); sessionStorage.setItem('altheaSeen', '1'); } catch (e) {}
if (intro) {
  $('#introWord').innerHTML = [...'ALTHEA'].map((c, i) => `<span style="animation-delay:${.55 + i * .08}s">${c}</span>`).join('');
  if (!firstVisit) intro.classList.add('gone');
}
const begin = () => {
  if (intro) intro.classList.add('gone');
  const title = $('#heroTitle');
  if (title) { title.classList.add('go'); $$('.word', title).forEach((w, i) => w.style.animationDelay = (i * .11) + 's'); }
  const hero = $('.hero'); if (hero) hero.classList.add('ready');
  if ($('#heroTyped')) typeHero();
};
window.addEventListener('load', () => setTimeout(begin, reduce || !intro || !firstVisit ? 150 : 2100));

/* ---------- the hero's sky: aurora, stars and a horizon, in a shader; each page its own colours ---------- */
let mouse = [0.5, 0.5], target = [0.5, 0.5];
const sky = $('#sky');
const gl = sky && sky.getContext('webgl', { antialias: false, premultipliedAlpha: false });
if (gl) {
  const vs = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const fs = `precision highp float;
  uniform vec2 r; uniform float t; uniform vec2 m; uniform float s; uniform float hue;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 6; i++){ v += a*n(p); p = p*2.03 + vec2(1.7, 9.2); a *= .5; } return v; }
  vec3 turn(vec3 c, float a){ const vec3 k = vec3(.57735); float co = cos(a); return c*co + cross(k, c)*sin(a) + k*dot(k, c)*(1.-co); }
  void main(){
    vec2 uv = gl_FragCoord.xy / r; vec2 p = (gl_FragCoord.xy - .5*r) / r.y;
    vec2 mo = (m - .5) * vec2(r.x/r.y, 1.);
    float tt = t * .06;
    vec3 col = mix(vec3(.012,.014,.03), vec3(.03,.035,.08), uv.y);
    vec2 sp = gl_FragCoord.xy / 2.2; float st = h(floor(sp));
    col += vec3(.75,.85,1.) * step(.9965, st) * (.6 + .4*sin(t*2. + st*80.)) * smoothstep(.2, 1., uv.y);
    vec2 q = p + mo * .18;
    float warp = fbm(q*1.4 + vec2(tt*2., -tt));
    float band = fbm(vec2(q.x*1.6 + warp*1.8 + tt*3., q.y*3.2 - tt));
    float curtain = smoothstep(.30, .92, band) * smoothstep(-.55, .25, q.y) * smoothstep(.95, .05, q.y);
    vec3 aur = mix(vec3(.15,.95,1.), vec3(.25,.45,1.), smoothstep(-.4, .4, q.x + warp*.5));
    aur = mix(aur, vec3(.62,.32,1.), smoothstep(.2, .9, band));
    aur = mix(aur, vec3(1.,.35,.78), smoothstep(.75, 1., band) * .6);
    aur = max(turn(aur, hue), 0.);
    col += aur * curtain * 2.1;
    col += aur * smoothstep(.45, 1., band) * smoothstep(-.9, .5, q.y) * .35;
    float ang = atan(p.x - mo.x*.3, p.y + .9);
    col += max(turn(vec3(.35,.55,1.), hue), 0.) * pow(abs(sin(ang*18. + tt*6.)), 22.) * smoothstep(1.5, .0, length(p - vec2(0., -.9))) * .55;
    float horizon = exp(-pow((p.y + .62 - .03*sin(p.x*2. + t*.3)) * 7., 2.));
    col += max(turn(vec3(.2,.45,1.), hue), 0.) * horizon * .9 + vec3(.6,.35,1.) * horizon * .25;
    float planet = smoothstep(.004, .0, length(p - vec2(0., -3.2)) - 2.58);
    col = mix(col, vec3(.004,.006,.014), planet);
    col += max(turn(vec3(.3,.6,1.), hue), 0.) * exp(-abs(length(p - vec2(0., -3.2)) - 2.58) * 60.) * .8;
    col *= 1. - s*.75;
    col = col / (1. + col*.35);
    gl_FragColor = vec4(pow(col, vec3(.92)), 1.);
  }`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = name => gl.getUniformLocation(pr, name);
  const uR = u('r'), uT = u('t'), uM = u('m'), uS = u('s'), uH = u('hue');
  const hues = { home: 0, language: -0.55, editor: 0.95, ide: 2.75 };
  const fit = () => { const d = Math.min(devicePixelRatio, 1.5); sky.width = innerWidth * d * .75; sky.height = innerHeight * d * .75; gl.viewport(0, 0, sky.width, sky.height); };
  fit(); addEventListener('resize', fit);
  const t0 = performance.now();
  (function frame() {
    mouse[0] += (target[0] - mouse[0]) * .04; mouse[1] += (target[1] - mouse[1]) * .04;
    const sc = Math.min(1, scrollY / innerHeight);
    if (sc < 1) {
      gl.uniform2f(uR, sky.width, sky.height); gl.uniform1f(uT, (performance.now() - t0) / 1000);
      gl.uniform2f(uM, mouse[0], mouse[1]); gl.uniform1f(uS, sc); gl.uniform1f(uH, hues[page] || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  })();
} else if (sky) {
  sky.style.background = 'radial-gradient(ellipse at 50% 100%, #1a2a6c, #05060a 70%)';
}

/* ---------- the cursor ---------- */
const light = $('#cursorLight'), ring = $('#cursorRing');
let cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy;
addEventListener('pointermove', e => { cx = e.clientX; cy = e.clientY; target = [e.clientX / innerWidth, 1 - e.clientY / innerHeight]; });
if (light && ring) {
  (function follow() {
    rx += (cx - rx) * .18; ry += (cy - ry) * .18;
    light.style.transform = `translate(${cx}px, ${cy}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(follow);
  })();
  $$('a, button, .card, .thumbs img, .portal').forEach(el => {
    el.addEventListener('pointerenter', () => ring.classList.add('big'));
    el.addEventListener('pointerleave', () => ring.classList.remove('big'));
  });
}

/* ---------- magnetic buttons ---------- */
$$('.magnetic').forEach(el => {
  el.addEventListener('pointermove', e => {
    const b = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * .25}px, ${(e.clientY - b.top - b.height / 2) * .35}px)`;
  });
  el.addEventListener('pointerleave', () => el.style.transform = '');
});

/* ---------- the two windows on the home page: they lean towards the pointer, a light follows it ---------- */
$$('.portal').forEach(p => {
  p.addEventListener('pointermove', e => {
    const b = p.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    p.style.setProperty('--mx', (x * 100) + '%'); p.style.setProperty('--my', (y * 100) + '%');
    if (!reduce) p.style.transform = `perspective(1400px) rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 8}deg) translateY(-6px)`;
  });
  p.addEventListener('pointerleave', () => p.style.transform = '');
});
// the language window's live code, typed again and again
const mini = $('#miniCode');
if (mini) {
  const snippets = [
    ['create a list of texts called crew', 'add «Mara» to crew', 'repeat for each sailor in crew', '    print «Welcome aboard,» plus a space plus sailor', 'end repeat'],
    ['define a function called double that takes a decimal called x returns a decimal', '    give back x times 2', 'end function', 'call double with x 21 and store result in answer', 'print answer'],
    ['create an integer called lives with value 3', 'repeat while lives is greater than 0', '    print «Lives left» plus a space plus lives', '    decrease lives by 1', 'end repeat'],
  ];
  const paint = line => line
    .replace(/«([^»]*)»/g, '\u0001s$1\u0002')   // the words that are text (Althea 2 writes them without quote marks)
    .replace(/\b(create|called|with|value|add|to|repeat|for|each|in|print|plus|define|a|function|that|takes|returns|give|back|end|call|and|store|result|times|while|is|greater|than|decrease|by|integer|space)\b/g, '\u0001k$1\u0002')
    .replace(/\b(list of texts|decimal|text)\b/g, '\u0001t$1\u0002')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/\u0001(\w)/g, '<span class="$1">').replace(/\u0002/g, '</span>');
  let si = 0;
  (function show() {
    const lines = snippets[si++ % snippets.length];
    mini.innerHTML = '';
    lines.forEach((l, i) => setTimeout(() => {
      const d = document.createElement('div'); d.className = 'mini-line'; d.innerHTML = paint(l); mini.appendChild(d);
      requestAnimationFrame(() => d.classList.add('in'));
    }, i * 260));
    setTimeout(show, lines.length * 260 + 3400);
  })();
}

/* ---------- the hero's typed line ---------- */
function typeHero() {
  const el = $('#heroTyped');
  const lines = (el.dataset.lines || '').split('|').filter(Boolean);
  if (!lines.length) return;
  let li = 0, ci = 0, del = false;
  (function step() {
    const s = lines[li];
    if (!del) { ci++; el.textContent = s.slice(0, ci); if (ci === s.length) { del = true; return setTimeout(step, 1700); } }
    else { ci -= 2; el.textContent = s.slice(0, Math.max(0, ci)); if (ci <= 0) { del = false; li = (li + 1) % lines.length; } }
    setTimeout(step, del ? 18 : 42 + Math.random() * 40);
  })();
}

/* ---------- the marquee ---------- */
const marquee = $('#marquee');
if (marquee) {
  const words = marquee.dataset.words.split('|');
  marquee.innerHTML = [...words, ...words].map(w => `<span>${w}</span>`).join('');
}

/* ---------- headings that assemble letter by letter ---------- */
$$('[data-split]').forEach(el => {
  const text = el.textContent; let i = 0;
  el.innerHTML = text.split(' ').map(w => `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="ch" style="transition-delay:${(i++) * 18}ms">${c}</span>`).join('')}</span>`).join(' ');
});

/* ---------- reveals, counters and the code as they come into view ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; el.classList.add('in');
  if (el.matches('.stat')) countUp(el.querySelector('b'));
  if (el.id === 'tiltCard') typeCode();
  io.unobserve(el);
}), { threshold: .18 });
$$('.reveal, .split, .callout').forEach(el => io.observe(el));

function countUp(b) {
  const to = +b.dataset.count, t0 = performance.now(), dur = 1800;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
    b.textContent = Math.round(to * e).toLocaleString();
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ---------- the code window types an Althea program, then runs it ---------- */
const program = [
  [['c', 'note a crew, welcomed one by one']],
  [['k', 'create a '], ['t', 'list of texts'], ['k', ' called '], ['n', 'crew']],
  [['k', 'add '], ['s', 'Mara'], ['k', ' to '], ['p', 'crew']],
  [['k', 'add '], ['s', 'Tom'], ['k', ' to '], ['p', 'crew']],
  [['k', 'add '], ['s', 'Nell'], ['k', ' to '], ['p', 'crew']],
  [],
  [['k', 'define a function called '], ['n', 'welcome'], ['k', ' that takes a '], ['t', 'text'], ['k', ' called '], ['n', 'who']],
  [['p', '    '], ['k', 'print '], ['s', 'Welcome aboard,'], ['k', ' plus a space plus '], ['p', 'who']],
  [['k', 'end function']],
  [],
  [['k', 'repeat for each '], ['p', 'sailor'], ['k', ' in '], ['p', 'crew']],
  [['p', '    '], ['k', 'call '], ['n', 'welcome'], ['k', ' with '], ['p', 'who sailor']],
  [['k', 'end repeat']],
];
const output = ['Welcome aboard, Mara', 'Welcome aboard, Tom', 'Welcome aboard, Nell'];
let typed = false;
function typeCode() {
  const code = $('#code'), out = $('#out');
  if (typed || !code) return; typed = true;
  const cls = { k: 'k', t: 't', s: 's', n: 'n', c: 'c', p: '' };
  let li = 0;
  (function nextLine() {
    if (li >= program.length) {
      output.forEach((o, i) => setTimeout(() => {
        const d = document.createElement('div'); d.className = 'o'; d.textContent = o; out.appendChild(d);
        requestAnimationFrame(() => d.classList.add('show'));
      }, 500 + i * 380));
      return;
    }
    const line = document.createElement('span'); line.className = 'ln'; code.appendChild(line);
    const parts = program[li++]; let pi = 0, ci = 0, span = null;
    (function nextChar() {
      if (pi >= parts.length) { return setTimeout(nextLine, reduce ? 0 : 90); }
      const [k, text] = parts[pi];
      if (!span) { span = document.createElement('span'); if (cls[k]) span.className = cls[k]; line.appendChild(span); }
      span.textContent = text.slice(0, ++ci);
      if (ci >= text.length) { pi++; ci = 0; span = null; }
      setTimeout(nextChar, reduce ? 0 : 14 + Math.random() * 22);
    })();
  })();
}

/* ---------- Althea AI on the IDE page: a question, an answer checked by the compiler, a polite no ---------- */
const chatBody = $('#chatBody');
if (chatBody) {
  const turns = [
    { kind: 'q', text: 'How do I repeat something five times?' },
    { kind: 'a', text: 'Use repeat … times. This adds one to a count five times, then prints it:',
      code: 'create an integer called count with value 0\nrepeat 5 times\n    increase count by 1\nend repeat\nprint count', ok: '✓ Checked with the Althea compiler' },
    { kind: 'q', text: 'What is the weather tomorrow?' },
    { kind: 'no', text: "I'm Althea AI, so I can only help with the Althea programming language - writing, explaining and fixing Althea programs." },
  ];
  let played = false;
  new IntersectionObserver(es => {
    if (!es[0].isIntersecting || played) return;
    played = true;
    turns.forEach((t, i) => setTimeout(() => {
      const b = document.createElement('div');
      b.className = 'bubble ' + (t.kind === 'no' ? 'a no' : t.kind);
      b.textContent = t.text;
      if (t.code) { const pre = document.createElement('pre'); pre.textContent = t.code; b.appendChild(pre); }
      if (t.ok) { const ok = document.createElement('span'); ok.className = 'ok'; ok.textContent = t.ok; b.appendChild(ok); }
      chatBody.appendChild(b);
      requestAnimationFrame(() => b.classList.add('in'));
    }, reduce ? 0 : 400 + i * 1400));
  }, { threshold: .3 }).observe(chatBody);
}

/* ---------- the code card tilts towards the pointer ---------- */
const tilt = $('#tiltCard');
if (tilt) {
  tilt.addEventListener('pointermove', e => {
    const b = tilt.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
    tilt.style.transform = `perspective(1200px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  });
  tilt.addEventListener('pointerleave', () => tilt.style.transform = '');
}

/* ---------- the engine's cards: a light that follows the pointer ---------- */
$$('.card').forEach(c => c.addEventListener('pointermove', e => {
  const b = c.getBoundingClientRect();
  c.style.setProperty('--mx', (e.clientX - b.left) + 'px'); c.style.setProperty('--my', (e.clientY - b.top) + 'px');
}));

/* ---------- little living drawings ---------- */
$$('canvas[data-art]').forEach(cv => {
  const ctx = cv.getContext('2d'), kind = cv.dataset.art;
  const size = () => { cv.width = cv.clientWidth * devicePixelRatio; cv.height = cv.clientHeight * devicePixelRatio; };
  size(); addEventListener('resize', size);
  const pts = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .0016, vy: (Math.random() - .5) * .0016 }));
  let visible = false;
  new IntersectionObserver(es => visible = es[0].isIntersecting).observe(cv);
  (function draw(now) {
    requestAnimationFrame(draw);
    if (!visible) return;
    const w = cv.width, h = cv.height, t = now / 1000, d = devicePixelRatio;
    ctx.clearRect(0, 0, w, h);
    if (kind === 'rays') {
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + (i - 13) * .07 + Math.sin(t * .6 + i) * .02;
        const g = ctx.createLinearGradient(w / 2, h, w / 2 + Math.cos(a) * h * 1.4, h + Math.sin(a) * h * 1.4);
        g.addColorStop(0, `hsla(${215 + i * 3}, 100%, 65%, .55)`); g.addColorStop(1, 'transparent');
        ctx.strokeStyle = g; ctx.lineWidth = (1.2 + (i % 3)) * d;
        ctx.beginPath(); ctx.moveTo(w / 2, h * 1.02); ctx.lineTo(w / 2 + Math.cos(a) * h * 1.4, h + Math.sin(a) * h * 1.4); ctx.stroke();
      }
    } else if (kind === 'mesh') {
      const cols = 22, rows = 9;
      ctx.lineWidth = d;
      const zAt = (c, r) => Math.sin(c * .5 + t * 1.2) * Math.cos(r * .6 + t) * 14 * d;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = c / (cols - 1) * w, y = h * .25 + r / (rows - 1) * h * .8;
        ctx.strokeStyle = `hsla(${200 + r * 10}, 100%, 65%, ${.12 + r * .05})`;
        if (c < cols - 1) { ctx.beginPath(); ctx.moveTo(x, y + zAt(c, r)); ctx.lineTo((c + 1) / (cols - 1) * w, y + zAt(c + 1, r)); ctx.stroke(); }
        if (r < rows - 1) { ctx.beginPath(); ctx.moveTo(x, y + zAt(c, r)); ctx.lineTo(x, h * .25 + (r + 1) / (rows - 1) * h * .8 + zAt(c, r + 1)); ctx.stroke(); }
      }
    } else if (kind === 'wave') {
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const y = h * .6 + Math.sin(x / w * 7 + t * (1 + k * .3) + k) * h * (.12 + k * .03) * Math.sin(t * .5 + k);
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `hsla(${190 + k * 30}, 100%, 66%, .55)`; ctx.lineWidth = 2 * d; ctx.stroke();
      }
    } else {
      pts.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1; });
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const dx = (pts[i].x - pts[j].x) * w, dy = (pts[i].y - pts[j].y) * h, dd = Math.hypot(dx, dy), lim = 90 * d;
        if (dd < lim) { ctx.strokeStyle = `rgba(110,160,255,${(1 - dd / lim) * .5})`; ctx.lineWidth = d; ctx.beginPath(); ctx.moveTo(pts[i].x * w, pts[i].y * h); ctx.lineTo(pts[j].x * w, pts[j].y * h); ctx.stroke(); }
      }
      pts.forEach((p, i) => { ctx.fillStyle = i % 7 ? '#8fb8ff' : '#3cf0ff'; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, (i % 7 ? 1.6 : 3) * d, 0, 7); ctx.fill(); });
    }
  })(0);
});

/* ---------- the studio's tabs ---------- */
$$('.studio-tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.studio-tabs button').forEach(x => x.classList.toggle('on', x === b));
  $$('.screen .swap').forEach(s => s.classList.toggle('on', s.dataset.swap === b.dataset.tab));
}));

/* ---------- the statement's words ---------- */
const stText = $('#statementText'), statement = $('#statement');
let stWords = [];
if (stText) {
  const hot = new Set((stText.dataset.hot || '').split('|'));
  stText.innerHTML = stText.textContent.trim().split(/\s+/).map(w => '<span class="w' + (hot.has(w) ? ' hot' : '') + '">' + w + '</span>').join(' ');
  stWords = $$('.w', stText);
}

/* ---------- the hero follows the pointer a little ---------- */
const heroContent = $('.hero-content');
addEventListener('pointermove', e => {
  if (reduce || !heroContent || scrollY > innerHeight) return;
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  heroContent.style.transform = 'translate(' + (x * -18) + 'px, ' + (y * -12) + 'px)';
});

/* ---------- everything that follows the scroll ---------- */
const nav = $('#nav'), progress = $('#progress'), rail = $('#rail'), engine = $('#engine'), screen = $('#screen');
let lastY = 0;
function onScroll() {
  const y = scrollY, max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  if (progress) progress.style.transform = `scaleX(${y / max})`;
  if (nav) nav.classList.toggle('hidden', y > lastY && y > 400);
  lastY = y;
  if (reduce) return;
  if (statement) {
    const tr = statement.getBoundingClientRect(), tspan = statement.offsetHeight - innerHeight;
    const tk = Math.min(1, Math.max(0, -tr.top / tspan));
    const litCount = Math.round(tk * 1.15 * stWords.length);
    stWords.forEach((w, i) => w.classList.toggle('lit', i < litCount));
    statement.style.setProperty('--glow', (.6 + tk * .7).toFixed(3));
  }
  if (engine && rail) {
    const er = engine.getBoundingClientRect(), span = engine.offsetHeight - innerHeight;
    const k = Math.min(1, Math.max(0, -er.top / span));
    rail.style.transform = `translateX(${-k * Math.max(0, rail.scrollWidth - innerWidth + 60)}px)`;
  }
  $$('.screen').forEach(sc => {
    const sr = sc.getBoundingClientRect(), p = Math.min(1, Math.max(0, 1 - (sr.top - innerHeight * .12) / (innerHeight * .8)));
    sc.style.transform = `rotateX(${(1 - p) * 32}deg) scale(${.86 + p * .14}) translateY(${(1 - p) * 60}px)`;
  });
  $$('[data-parallax]').forEach(bg => {
    const r = bg.parentElement.getBoundingClientRect();
    const q = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    bg.style.transform = `translateY(${q * -60}px) scale(${1.08 + Math.abs(q) * .06})`;
  });
}
addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
onScroll();
})();
