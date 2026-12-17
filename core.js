/* =========================================================
   30초 배틀 공통 코드 — 큰 화면(index.html) · 휴대폰(play.html)이 함께 써요
   - Firebase 실시간 데이터베이스로 휴대폰과 큰 화면을 연결해요
   - 주소 끝에 ?local=1 을 붙이면 Firebase 없이 같은 브라우저 안에서만 연결돼요 (연습·시연용)
   ========================================================= */
// ▼ Firebase 설정값 (face-tree 프로젝트). 비우면 자동으로 연습 모드가 돼요.
export const FB = {
  apiKey: "AIzaSyBgctclLch_KomPSZAO_O5uV3lwhRqE5uM",
  authDomain: "face-tree.firebaseapp.com",
  databaseURL: "https://face-tree-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "face-tree",
  storageBucket: "face-tree.firebasestorage.app",
  messagingSenderId: "595846227889",
  appId: "1:595846227889:web:d1d0de3e0dbff731dd3f90",
};

const qs = new URLSearchParams(location.search);
export const LOCAL = qs.get('local') === '1' || !FB.apiKey;
export const BASE = 'battle30';            // 데이터베이스 안에서 이 앱이 쓰는 칸
export const PASSWORD = '1111';            // 진행자 비밀번호
export const CREDIT = '© FlowDX · ai@flowdx.kr';
export const COUNT_MS = 3600;              // 시작 전 3·2·1 카운트
export const TIMES = [20, 30, 60];         // 고를 수 있는 게임 시간(초), 기본 30
export const HOST_GONE_MS = 2 * 60 * 1000; // 진행자 화면이 닫히고 이만큼 지나면 휴대폰도 끝내요 (2분)

/* ---------- 게임 6가지 ---------- */
export const GAMES = {
  tap:    { ko: '파워 연타',     en: 'POWER TAP',    icon: '⚡', color: '#C8FF3D',
            desc: '버튼을 최대한 빠르게! 한 번에 +1',
            how: '가운데 큰 버튼을 빠르게 두드려요. 너무 빠른 기계식 연타는 점수에 들어가지 않아요.' },
  hand:   { ko: '명령 가위바위보', en: 'ORDER RPS',   icon: '✊', color: '#FF4D8D',
            desc: '화면의 명령대로 이기거나, 지거나, 비기기',
            how: '컴퓨터 손과 명령(이겨라·져라·비겨라)이 나오면 맞는 손을 골라요. 맞히면 +1, 틀리면 잠깐 멈춰요.' },
  pop:    { ko: '별 터뜨리기',   en: 'STAR POP',     icon: '⭐', color: '#FFC23D',
            desc: '나타나는 별을 재빨리 터치',
            how: '⭐ +1 · 💎 +3 · 💣 -2. 시간이 갈수록 빨라져요.' },
  react:  { ko: '번개 반응',     en: 'REFLEX',       icon: '🟢', color: '#3DFFB0',
            desc: '초록불이 켜지는 순간 터치',
            how: '빨간 화면에서 기다렸다가 초록으로 바뀌면 바로 터치! 빠를수록 점수가 커요(최대 10점). 미리 누르면 잠깐 쉬어요.' },
  color:  { ko: '글자색 맞히기', en: 'COLOR CLASH',  icon: '🎨', color: '#5AA8FF',
            desc: '글자가 아니라 글자의 색을 골라요',
            how: '"빨강"이라는 글자가 파란색이면 정답은 파랑! 맞히면 +1.' },
  memory: { ko: '순서 기억',     en: 'MEMORY PATH',  icon: '🧠', color: '#B57BFF',
            desc: '빛나는 순서를 기억해서 똑같이',
            how: '네 칸이 빛나는 순서를 보고 그대로 눌러요. 성공하면 칸 수만큼 점수, 다음엔 한 칸 더 길어져요.' },
};

/* 참여자 아이콘 */
export const AVATARS = ['⚡', '🔥', '🚀', '🎯', '🎧', '🎮', '🍀', '💎', '🌙', '⭐', '🎸', '🏀', '🐬', '🦊', '🐯', '🐼', '🦄', '🐉'];
export const TEAMS = [
  { key: 'a', ko: '블루팀', en: 'BLUE', color: '#3D9BFF' },
  { key: 'b', ko: '핑크팀', en: 'PINK', color: '#FF4D8D' },
];

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function deviceId() {
  try {
    let d = localStorage.getItem('b30-dev');
    if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('b30-dev', d); }
    return d;
  } catch (e) { return 'd' + Math.random().toString(36).slice(2, 10); }
}
/* 방 번호: 숫자 4자리 */
export function makeCode() { return String(1000 + Math.floor(Math.random() * 9000)); }
export const cleanCode = (s) => String(s || '').replace(/[^0-9]/g, '').slice(0, 6);

export function playUrl(code) {
  const u = new URL('play.html', location.href.split('#')[0].split('?')[0]);
  u.searchParams.set('room', code);
  if (LOCAL && qs.get('local') === '1') u.searchParams.set('local', '1');
  return u.href;
}

/* 점수 순서: 점수 높은 순 → 먼저 그 점수에 닿은 사람 → 먼저 들어온 사람 */
export function ranked(players, key = 'score') {
  return Object.entries(players || {})
    .filter(([, p]) => p && p.name)
    .map(([id, p]) => ({ id, ...p, score: p.score | 0, total: p.total | 0 }))
    .sort((a, b) => (b[key] - a[key]) || ((a.t || 0) - (b.t || 0)) || ((a.at || 0) - (b.at || 0)));
}

/* =========================================================
   저장소 — Firebase 또는 연습 모드(같은 브라우저의 탭끼리)
   store(code) → { on, get, set, update, remove, now(), presence(), offline() }
   - on(...)은 '그만 듣기' 함수를 돌려줘요
   - presence('host'): 진행자 화면이 열려 있으면 true, 닫히면 닫힌 시각(숫자)을 적어요
   - offline(): 이 기기의 실시간 연결을 끊어요 (게임이 끝난 휴대폰용)
   ========================================================= */
let fbApi = null;
async function fb() {
  if (fbApi) return fbApi;
  const [app, api] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js')]);
  const db = api.getDatabase(app.initializeApp(FB));
  let offset = 0;
  api.onValue(api.ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; });
  fbApi = { api, db, now: () => Date.now() + offset };
  return fbApi;
}

export async function store(code) {
  const ROOT = BASE + '/' + code;
  if (LOCAL) return localStore(ROOT);
  const { api, db, now } = await fb();
  api.goOnline(db);                         // 나갔다가 다시 들어올 때를 위해
  const r = (p) => api.ref(db, p ? ROOT + '/' + p : ROOT);
  return {
    local: false, now,
    offline: () => api.goOffline(db),
    presence: (p) => {
      let alive = true;
      const unsub = api.onValue(api.ref(db, '.info/connected'), (s) => {
        if (!s.val() || !alive) return;
        api.onDisconnect(r(p)).set(api.serverTimestamp()).then(() => alive && api.set(r(p), true));
      });
      return async () => { alive = false; unsub(); try { await api.onDisconnect(r(p)).cancel(); } catch (e) {} };
    },
    on: (p, cb) => api.onValue(r(p), (s) => cb(s.val())),
    get: async (p) => (await api.get(r(p))).val(),
    set: (p, v) => api.set(r(p), v),
    update: (p, v) => api.update(r(p), v),
    remove: (p) => api.remove(r(p)),
    onConnected: (cb) => api.onValue(api.ref(db, '.info/connected'), (s) => cb(!!s.val())),
  };
}

function localStore(ROOT) {
  const KEY = 'b30-local-' + ROOT, ch = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  const subs = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  let tree = read();
  const at = (t, p) => { if (!p) return t; let o = t; for (const k of p.split('/')) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o ?? null; };
  const clone = (v) => v == null ? null : JSON.parse(JSON.stringify(v));
  const notify = () => { for (const s of subs) { const v = at(tree, s.p), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(clone(v)); } } };
  const put = (p, v) => {
    if (!p) { tree = v == null ? {} : clone(v); return; }
    const ks = p.split('/'); let o = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (v == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = clone(v);
  };
  const commit = () => { try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {} if (ch) ch.postMessage(1); notify(); };
  if (ch) ch.onmessage = () => { tree = read(); notify(); };
  addEventListener('storage', (e) => { if (e.key === KEY) { tree = read(); notify(); } });
  return {
    local: true, now: () => Date.now(),
    offline: () => {},
    presence: (p) => {
      put(p, true); commit();
      const gone = () => { put(p, Date.now()); commit(); };
      addEventListener('pagehide', gone);
      return async () => removeEventListener('pagehide', gone);
    },
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.add(s); setTimeout(() => { const v = at(tree, p); s.last = JSON.stringify(v); cb(clone(v)); }, 0); return () => subs.delete(s); },
    get: async (p) => clone(at(tree, p)),
    set: async (p, v) => { put(p, v); commit(); },
    update: async (p, v) => { for (const [k, x] of Object.entries(v)) put(p ? p + '/' + k : k, x); commit(); },
    remove: async (p) => { put(p, null); commit(); },
    onConnected: (cb) => setTimeout(() => cb(true), 0),
  };
}

/* =========================================================
   소리 — 모두 Web Audio로 직접 만든 소리 (파일 없음)
   ========================================================= */
export const Sound = (() => {
  let ac = null, master = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem('b30-muted') === '1'; } catch (e) {}
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
        master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) {}
  }
  function tone(f, t, dur, type = 'sine', vol = 0.1, to = null) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t, dur, vol = 0.06, freq = 4000, type = 'highpass') {
    if (!ac) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.03);
  }
  const now = () => ac ? ac.currentTime : 0;
  /* 배경 비트: 낮은 신스 베이스 + 하이햇, 마지막엔 빨라져요 */
  const beat = { on: false, step: 0, next: 0, bpm: 124, timer: 0 };
  const BASS = [55, 55, 65.41, 49];
  function tick() {
    const spb = 60 / beat.bpm / 4;
    while (beat.next < ac.currentTime + 0.12) {
      const i = beat.step, t = beat.next, bar = Math.floor(i / 16) % 4, b = i % 16;
      if (b % 4 === 0) tone(110, t, 0.16, 'sine', 0.35, 40);               // 킥
      if (b === 4 || b === 12) noise(t, 0.12, 0.08, 1800, 'bandpass');     // 스네어
      noise(t, 0.03, b % 2 ? 0.025 : 0.04, 8000);                         // 하이햇
      if (b % 2 === 0) tone(BASS[bar] * (b % 8 === 6 ? 2 : 1), t, spb * 1.6, 'sawtooth', 0.05);
      if (beat.bpm > 130 && b % 4 === 2) tone(BASS[bar] * 8, t, 0.08, 'square', 0.025);
      beat.next += spb; beat.step++;
    }
  }
  return {
    unlock,
    get muted() { return muted; },
    setMuted(m) { muted = m; try { localStorage.setItem('b30-muted', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : 0.9; },
    join() { unlock(); const t = now(); tone(880, t, 0.1, 'triangle', 0.15); tone(1320, t + 0.07, 0.16, 'triangle', 0.12); },
    count(n) { const t = now(); tone(n ? 660 : 1320, t, n ? 0.18 : 0.5, 'square', 0.1); },
    tick() { const t = now(); tone(1800, t, 0.05, 'square', 0.06); },
    hit() { const t = now(); tone(900, t, 0.07, 'triangle', 0.12, 1400); },
    big() { const t = now(); tone(700, t, 0.1, 'triangle', 0.13); tone(1400, t + 0.06, 0.18, 'triangle', 0.12); },
    miss() { const t = now(); tone(220, t, 0.18, 'sawtooth', 0.08, 110); },
    end() { const t = now(); tone(988, t, 0.5, 'square', 0.12, 494); noise(t, 0.4, 0.06, 1200, 'bandpass'); },
    fanfare() {
      const t = now() + 0.05;
      for (let i = 0; i < 16; i++) noise(t + i * 0.05, 0.05, 0.05 + i * 0.004, 1500, 'bandpass');
      [392, 523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + 0.85 + i * 0.12, 0.25, 'sawtooth', 0.07));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) => tone(f, t + 1.4, 1.3, 'triangle', 0.08));
      tone(65.41, t + 1.4, 1.3, 'sine', 0.3);
    },
    beatStart() { if (!ac || beat.on) return; beat.on = true; beat.step = 0; beat.bpm = 124; beat.next = ac.currentTime + 0.05; beat.timer = setInterval(tick, 25); },
    beatFast() { beat.bpm = 146; },
    beatStop() { beat.on = false; clearInterval(beat.timer); },
  };
})();

/* 휴대폰 진동 */
export function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
