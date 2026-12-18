/* =========================================================
   그림 릴레이 공통 코드 — 큰 화면(index.html) · 휴대폰(play.html)이 함께 써요
   - 연결·소리 등은 30초 배틀의 ../core.js 를 그대로 빌려 써요
   - 데이터베이스 칸: battle30/draw-{방번호}  (30초 배틀과 같은 규칙을 써서 Firebase 설정을 바꿀 필요가 없어요)
   ========================================================= */
import { store as baseStore } from '../core.js';

export const ACCENT = '#FF9F43';
export const CHOOSE_MS = 15000;     // 그리는 사람이 단어를 고르는 시간
export const REVEAL_MS = 8000;      // 정답 공개 화면 시간
export const READY_MS = 1500;       // 단어를 고른 뒤 그리기 시작까지
export const DRAW_TIMES = [60, 80, 100];
export const TURN_OPTS = [{ v: 5, ko: '5명' }, { v: 10, ko: '10명' }, { v: 0, ko: '모두' }];

export const roomStore = (code) => baseStore('draw-' + code);

/* ---------- 단어 ---------- */
export const WORDS = {
  animal: { ko: '동물', icon: '🐘', list: '고양이 강아지 코끼리 기린 펭귄 토끼 거북이 문어 상어 나비 달팽이 사자 판다 낙타 부엉이 고래 개구리 공룡 다람쥐 해파리 원숭이 돼지 악어 홍학 고슴도치' },
  food:   { ko: '음식', icon: '🍕', list: '피자 햄버거 라면 김밥 떡볶이 아이스크림 수박 바나나 도넛 치킨 케이크 팝콘 붕어빵 초밥 핫도그 포도 계란후라이 솜사탕 딸기 샌드위치 파인애플 컵라면 와플 삼각김밥 탕후루' },
  thing:  { ko: '물건', icon: '☂️', list: '우산 안경 시계 가위 의자 냉장고 스마트폰 헤드폰 열쇠 전구 카메라 자전거 비행기 기타 텐트 칫솔 선풍기 망원경 풍선 노트북 왕관 로켓 신호등 마이크 지우개' },
  place:  { ko: '장소·자연', icon: '🌋', list: '무지개 화산 눈사람 등대 피라미드 해바라기 선인장 번개 섬 폭포 놀이터 지하철 병원 우주 보름달 캠핑 다리 사막 크리스마스트리 롤러코스터 에펠탑 학교 수영장 바다 눈사태' },
  action: { ko: '운동·직업', icon: '⚽', list: '축구 농구 수영 스키 낚시 요리사 의사 소방관 경찰 가수 사진작가 마술사 탁구 볼링 줄넘기 등산 요가 댄스 우주비행사 택배기사 양궁 태권도 서핑 미용사 화가' },
};
export const CATS = { mix: { ko: '섞어서', icon: '🎲' }, ...WORDS, custom: { ko: '직접 입력', icon: '✏️' } };

/* 직접 입력: 줄바꿈·쉼표로 나누고, "고양이/냥이"처럼 쓰면 뒤의 말도 정답으로 인정해요 */
export function parseCustom(text) {
  return String(text || '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean).slice(0, 300);
}
export function wordPool(cat, custom) {
  if (cat === 'custom') return parseCustom(custom);
  if (cat === 'mix') return Object.values(WORDS).flatMap((w) => w.list.split(' '));
  return (WORDS[cat] || WORDS.animal).list.split(' ');
}
export const showWord = (w) => String(w || '').split('/')[0].trim();
export const norm = (s) => String(s || '').toLowerCase().replace(/[\s.,!?~'"`·\-_()]+/g, '');
export function isRight(guess, word) {
  const g = norm(guess); if (!g) return false;
  return String(word || '').split('/').some((w) => norm(w) === g);
}
/* 한 글자만 다르면 '아깝다!' */
export function isClose(guess, word) {
  const g = norm(guess), w = norm(showWord(word));
  if (!g || g === w) return false;
  if (g.length === w.length) { let d = 0; for (let i = 0; i < g.length; i++) if (g[i] !== w[i]) d++; return d === 1; }
  if (Math.abs(g.length - w.length) === 1) { const [a, b] = g.length < w.length ? [g, w] : [w, g]; for (let i = 0; i < b.length; i++) if (b.slice(0, i) + b.slice(i + 1) === a) return true; }
  return false;
}

/* ---------- 힌트: 처음엔 글자 수 → 40% 지나면 초성 → 70% 지나면 첫 글자 ---------- */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho = (ch) => { const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; };
export function hintLevel(frac) { return frac >= 0.7 ? 2 : frac >= 0.4 ? 1 : 0; }
export function hintText(word, level) {
  const chars = [...showWord(word)];
  return chars.map((ch, i) => {
    if (ch === ' ') return ' ';
    if (level === 0) return '○';
    if (level === 2 && i === 0) return ch;
    return cho(ch);
  }).join('');
}
export const hintLabel = (level) => ['글자 수 힌트', '초성 힌트', '첫 글자 힌트'][level];

/* ---------- 점수 ---------- */
export const ORDER_BONUS = [30, 20, 10];
export function guessPoints(leftFrac, order) { return Math.round(40 + 60 * Math.max(0, Math.min(1, leftFrac))) + (ORDER_BONUS[order] || 0); }
export const drawerPoints = (n) => Math.min(150, n * 30);

/* ---------- 그림 ---------- */
export const COLORS = ['#1F2233', '#8A8FA3', '#FF4D4D', '#FF9F43', '#FFD43B', '#37C978', '#3D9BFF', '#8C6CFF', '#FF6FB5', '#8B5A3C'];
export const SIZES = [8, 16, 32];
export const ERASER = '#FFFFFF';
export const PAPER = '#FFFFFF';
/* 획: { c: 색, w: 굵기(0~1000 기준), p: "x y x y ..." (0~1000 정수) } */
export const encodePts = (pts) => pts.map((v) => Math.round(v)).join(' ');
export const decodePts = (s) => String(s || '').split(' ').filter(Boolean).map(Number);

export function drawStroke(ctx, st, size) {
  const p = Array.isArray(st.p) ? st.p : decodePts(st.p); if (p.length < 2) return;
  const k = size / 1000;
  ctx.strokeStyle = st.c || '#000'; ctx.fillStyle = st.c || '#000';
  ctx.lineWidth = (st.w || 10) * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (p.length < 4) { ctx.beginPath(); ctx.arc(p[0] * k, p[1] * k, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); return; }
  ctx.beginPath(); ctx.moveTo(p[0] * k, p[1] * k);
  for (let i = 2; i < p.length - 2; i += 2) {
    const mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2;
    ctx.quadraticCurveTo(p[i] * k, p[i + 1] * k, mx * k, my * k);
  }
  ctx.lineTo(p[p.length - 2] * k, p[p.length - 1] * k); ctx.stroke();
}
/* 캔버스 하나를 '종이'로: 크기에 맞춰 선명하게, 획 목록을 통째로 다시 그려요 */
export function paper(canvas) {
  const ctx = canvas.getContext('2d');
  let size = 0, strokes = {};
  function fit() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    const s = Math.round(Math.min(r.width, r.height) * dpr);
    if (s && s !== size) { size = s; canvas.width = canvas.height = s; redraw(); }
  }
  function redraw() {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, size, size);
    for (const k of Object.keys(strokes || {}).sort()) drawStroke(ctx, strokes[k], size);
  }
  new ResizeObserver(fit).observe(canvas); fit();
  return {
    set(v) { strokes = v || {}; redraw(); },
    redraw, fit, ctx, get size() { return size; },
    snapshot(px = 360) { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.fillStyle = PAPER; x.fillRect(0, 0, px, px); for (const k of Object.keys(strokes || {}).sort()) drawStroke(x, strokes[k], px); return c.toDataURL('image/jpeg', 0.8); },
  };
}

/* 순위: 점수 높은 순 → 먼저 들어온 사람 */
export function rankList(players) {
  return Object.entries(players || {}).filter(([, p]) => p && p.name)
    .map(([id, p]) => ({ id, ...p, score: p.score | 0 }))
    .sort((a, b) => (b.score - a.score) || ((a.at || 0) - (b.at || 0)));
}
