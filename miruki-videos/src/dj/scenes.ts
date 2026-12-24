import {mika, mikaAll, lerpPose, onHead, Outfit, Pose, pupil} from './body';
import {C, Face, Sway} from './head';
import {circ, clamp, g, heart, lerp, line, P, path, rand, smooth, sp, star, star5, V} from './svg';

export const FPS = 30;
export const BEAT = 15; // 120 BPM
export const LENGTH = 300;
export const CUT = {looks: 60, prop: 150, dj: 195};
const W = 1080;
const H = 1920;
const TAU = Math.PI * 2;

const out = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const backOut = (x: number, k = 1.7) => {
	const q = clamp(x) - 1;
	return 1 + (k + 1) * q * q * q + k * q * q;
};
/** 1 direkt auf dem Schlag, fällt dann ab */
const hit = (f: number, d = 5) => Math.exp(-(((f % BEAT) + BEAT) % BEAT) / d);

// Haare: Welle läuft von der Wurzel in die Spitze, Periode = 2 Schläge
const sway = (f: number, amp: number, wind = 0, kick = 0): Sway => (d, s) => {
	const w = (f / (BEAT * 2)) * TAU;
	const e = Math.pow(d, 1.5);
	return [
		e * (amp * Math.sin(w - d * 2.1 - s * 0.13) + amp * 0.28 * Math.sin(w * 2 - d * 3 + s) + wind * (0.75 + rand(s) * 0.6) + kick * (0.8 + rand(s + 5) * 0.5)),
		e * (amp * 0.16 * Math.cos(w * 2 - d * 2 + s * 0.4) - Math.abs(wind + kick) * 0.26),
	];
};

// ---------- grafische Bausteine ----------
const halftone = (id: string, col: string, gap: number, x: number, y: number, dx: number, dy: number, rows: number, cols: number, r0: number) => {
	void id;
	let s = '';
	for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
		const q = 1 - (i * dx + j * dy) / (cols * Math.abs(dx) + rows * Math.abs(dy) || 1);
		const r = r0 * clamp(q);
		if (r > 0.8) s += `<circle cx="${x + i * gap + (j % 2) * gap * 0.5}" cy="${y + j * gap * 0.86}" r="${r.toFixed(1)}"/>`;
	}
	return `<g fill="${col}">${s}</g>`;
};
const dotRing = (x: number, y: number, r: number, n: number, d: number, col: string, a = 0) => {
	let s = '';
	for (let i = 0; i < n; i++) s += circ(x + Math.cos(a + (i / n) * TAU) * r, y + Math.sin(a + (i / n) * TAU) * r, d, col);
	return s;
};
const rays = (x: number, y: number, n: number, col: string, a: number, op = 1, len = 2600, duty = 0.5) => {
	let s = '';
	for (let i = 0; i < n; i++) {
		const a0 = a + (i / n) * TAU;
		const a1 = a0 + (TAU / n) * duty;
		s += `M${x} ${y}L${(x + Math.cos(a0) * len).toFixed(0)} ${(y + Math.sin(a0) * len).toFixed(0)}L${(x + Math.cos(a1) * len).toFixed(0)} ${(y + Math.sin(a1) * len).toFixed(0)}Z`;
	}
	return `<path d="${s}" fill="${col}" opacity="${op}"/>`;
};
const twinkles = (f: number, n: number, seed: number, box = [0, 0, W, H], col = '#fff', size = 46) => {
	let s = '';
	for (let i = 0; i < n; i++) {
		const period = BEAT * (2 + Math.floor(rand(i + seed) * 2) * 2);
		const k = Math.sin(clamp(((f + rand(i * 3 + seed) * period) % period) / (period * 0.5)) * Math.PI);
		if (k > 0.03) s += star(box[0] + rand(i * 7.3 + seed) * box[2], box[1] + rand(i * 5.1 + seed + 9) * box[3], size * (0.4 + rand(i + seed + 2) * 0.8) * k, col, 0);
	}
	return s;
};
/** Sternenring beim Outfit-Wechsel */
const burst = (x: number, y: number, k: number, n: number, seed: number, rad = 900, cols = ['#fff', '#ffb1d6', '#ffe08a', '#ff4fa6']) => {
	if (k <= 0 || k >= 1) return '';
	let s = '';
	for (let i = 0; i < n; i++) {
		const a = (i / n) * TAU + rand(i + seed) * 0.6;
		const r = rad * out(k) * (0.45 + rand(i * 2 + seed) * 0.75);
		const sz = (24 + rand(i + 9 + seed) * 46) * (1 - k) * 1.3;
		const px = x + Math.cos(a) * r * 0.72;
		const py = y + Math.sin(a) * r + k * k * 180;
		const col = cols[i % cols.length];
		s += i % 3 === 0 ? star5(px, py, sz * 0.8, col, a * 60 + k * 200, 'stroke="#5c0b36" stroke-width="3"') : star(px, py, sz * 1.3, col, 0);
	}
	return s;
};
const flash = (k: number, col = '#fff') => (k > 0.01 ? `<rect width="${W}" height="${H}" fill="${col}" opacity="${clamp(k).toFixed(3)}"/>` : '');
const RIM = '<style>.rim *{stroke:#fff!important;stroke-width:26px!important;fill:#fff!important;stroke-linejoin:round}.sil *{fill:var(--c)!important;stroke:var(--c)!important}</style>';

// ---------- Posen ----------
const FL = 2665;
const base: Pose = {
	hipX: 0, hipY: 0, hipTilt: 0, chestX: 0, chestY: 0, chestTilt: 0, headX: 0, headY: 0, headTilt: 0,
	armL: {hand: [-330, 840], bend: 1, rot: 12, pose: 'relax'}, armR: {hand: [232, 725], bend: -1, rot: 62, pose: 'hip', front: true},
	legL: {foot: [-150, FL], bend: -1, toe: -1}, legR: {foot: [190, FL], bend: -1, toe: 1},
};
const P = (o: Partial<Pose>): Pose => ({...base, ...o});
const LOOKS: {outfit: Outfit; a: Pose; b: Pose; fa: Partial<Face>; fb: Partial<Face>}[] = [
	{
		outfit: 'velour',
		a: P({hipX: 62, hipTilt: -9, chestX: -8, chestTilt: 5, headTilt: -8, legL: {foot: [-210, FL], bend: -1, toe: -1}, legR: {foot: [150, FL], bend: -1, toe: 1}, armL: {hand: [-395, 800], bend: 1, rot: 18, pose: 'spread'}, armR: {hand: [285, 728], bend: -1, rot: 62, pose: 'hip', front: true}}),
		b: P({hipX: -58, hipTilt: 9, chestX: 10, chestTilt: -6, headTilt: 8, legL: {foot: [-120, FL], bend: 1, toe: -1}, legR: {foot: [260, FL], bend: 1, toe: 1}, armL: {hand: [-262, 726], bend: 1, rot: -62, pose: 'hip', front: true}, armR: {hand: [408, -300], bend: 1, rot: 178, pose: 'peace', front: true}}),
		fa: {smile: 0.25, turn: -0.5}, fb: {smile: 1, turn: 0.4, eyeR: 0},
	},
	{
		outfit: 'silver',
		a: P({hipX: -66, hipTilt: 10, chestX: 8, chestTilt: -6, headTilt: 7, legL: {foot: [-90, FL], bend: 1, toe: -1}, legR: {foot: [330, FL - 20], bend: 1, toe: 1}, armL: {hand: [-268, -290], bend: -1, rot: 200, pose: 'curl', front: true}, armR: {hand: [238, 730], bend: -1, rot: 60, pose: 'hip', front: true}}),
		b: P({hipX: 66, hipTilt: -10, chestX: -8, chestTilt: 7, headTilt: -9, legL: {foot: [-320, FL - 20], bend: -1, toe: -1}, legR: {foot: [110, FL], bend: -1, toe: 1}, armL: {hand: [-452, -392], bend: -1, rot: 160, pose: 'spread', front: true}, armR: {hand: [430, 640], bend: -1, rot: -34, pose: 'spread', front: true}}),
		fa: {smile: 0.15, turn: 0.45}, fb: {smile: 0.8, turn: -0.4},
	},
	{
		outfit: 'black',
		a: P({hipX: 60, hipTilt: -9, chestX: -10, chestTilt: 6, headTilt: -7, legL: {foot: [-250, FL], bend: -1, toe: -1}, legR: {foot: [170, FL], bend: -1, toe: 1}, armL: {hand: [-290, -235], bend: -1, rot: 196, pose: 'curl', front: true}, armR: {hand: [285, 728], bend: -1, rot: 62, pose: 'hip', front: true}}),
		b: P({hipX: -56, hipTilt: 8, chestX: 8, chestTilt: -6, headTilt: 6, legL: {foot: [-160, FL], bend: 1, toe: -1}, legR: {foot: [280, FL], bend: 1, toe: 1}, armL: {hand: [-292, -238], bend: -1, rot: 192, pose: 'curl', front: true}, armR: {hand: [290, -238], bend: 1, rot: 168, pose: 'curl', front: true}}),
		fa: {smile: 0.3, turn: -0.35}, fb: {smile: 1, turn: 0.2},
	},
];
const F = (o: Partial<Face> = {}): Face => ({eyeL: 1, eyeR: 1, lookX: 0, lookY: 0, turn: 0, smile: 0.2, ball: 0, ...o});

// Beide Enden des Loops treffen sich in derselben Einstellung: mitten in der Discokugel im Auge.
const EYE_ZOOM = 104;

// ================= Szene 1: Makro-Auge =================
export const sceneEye = (f: number) => {
	const zo = out(clamp(f / 24));
	const z2 = smooth((f - 36) / 13);
	const z = Math.exp(lerp(lerp(Math.log(EYE_ZOOM), Math.log(4.7), zo), Math.log(1.62), z2)) * (1 + Math.max(0, f - 24) * 0.0016);
	const blink = f < 25 ? 1 : f < 28 ? 1 - (f - 25) / 3 : f < 31 ? 0 : clamp((f - 31) / 4);
	const wink = f > 51 ? 1 - smooth((f - 51) / 4) : 1;
	const look = lerp(0, lerp(-0.8, 0, smooth((f - 40) / 5)), smooth((f - 30) / 5));
	const pose = P({headTilt: lerp(-3, 6, z2) + Math.sin(f / 9) * 0.8, chestTilt: lerp(0, -3, z2), armL: {hand: [-330, 840], bend: 1, rot: 12, pose: 'relax'}, armR: {hand: [330, 840], bend: -1, rot: -12, pose: 'relax'}});
	const fc = F({eyeL: blink, eyeR: Math.min(blink, wink), lookX: look, turn: 0.1, smile: lerp(0.15, 1, smooth((f - 38) / 12)), ball: 1});
	const p = pupil(pose, {...fc, lookX: 0});
	const e: V = pupil(pose, fc);
	const k = 1 - smooth(f / 26);
	// erst exakt auf die Pupille, dann zwischen beide Augen, dann ganzes Gesicht
	const tx = lerp(lerp(p[0] - 62, e[0], k), 0, z2);
	const ty = lerp(lerp(p[1] - 6, e[1], k), -255, z2);
	let bg = `<rect width="${W}" height="${H}" fill="#ff3f9c"/>` + rays(540, 900, 14, '#ff6fb8', f * 0.012);
	bg += circ(540, 860, 620, '#ffd23f') + circ(540, 860, 540, '#ff8a3c') + circ(540, 860, 450, '#ffe9a6');
	bg += dotRing(540, 860, 690, 48, 12, '#fff', f * 0.01) + halftone('a', '#b3106a', 46, -10, 1440, 0, -1, 14, 26, 20);
	const body = mikaAll({id: 'e', pose, face: fc, outfit: 'velour', sway: sway(f, 26, 30 * z2), t: f / FPS, ballT: f / FPS, legs: false});
	const cam = (s: string, sm = '') => `<g transform="translate(540 ${lerp(960, 900, z2)}) scale(${z}) translate(${-tx} ${-ty})" ${sm}>${s}</g>`;
	return RIM + bg + (z2 > 0 ? cam(body, 'class="rim"') : '') + cam(body) + (f > 30 ? twinkles(f, 12, 5, [60, 80, 960, 1000]) : '') + flash((f - 56) / 4);
};

// ================= Szene 2: drei Looks auf dem Laufsteg =================
const lookBg = (i: number, f: number) => {
	const b = hit(f, 6);
	let s = '';
	if (i === 0) {
		s += `<rect width="${W}" height="${H}" fill="#ffd3e6"/>`;
		const st = [[0, 90, '#ff8cc6'], [110, 24, '#fff'], [160, 150, '#ffb1d6'], [330, 16, '#e0218a'], [720, 120, '#ff8cc6'], [860, 26, '#fff'], [905, 60, '#e0218a'], [985, 95, '#ffb1d6']] as [number, number, string][];
		for (const [x, w, c] of st) s += `<rect x="${x}" width="${w}" height="${H}" fill="${c}"/>`;
		s += circ(540, 720, 430 + b * 26, '#fff') + circ(540, 720, 390 + b * 22, '#35c6e8') + circ(540, 720, 330 + b * 14, '#a5ecfb');
		s += dotRing(840, 330, 170, 26, 11, '#fff', f * 0.02) + dotRing(190, 1180, 240, 34, 13, '#fff', -f * 0.02) + dotRing(890, 1330, 120, 20, 9, '#e0218a', f * 0.03);
		s += circ(190, 1180, 120, '#e0218a', 'opacity=".25"') + circ(840, 330, 90, '#ffd23f');
	} else if (i === 1) {
		s += `<rect width="${W}" height="${H}" fill="#241a66"/>` + rays(540, 640, 18, '#4636a8', f * 0.015, 1) + rays(540, 640, 18, '#8f7cf0', f * 0.015 + 0.09, 0.7, 2600, 0.16);
		s += circ(540, 640, 470 + b * 30, '#fff', 'opacity=".25"') + circ(540, 640, 420 + b * 24, '#c9c4ff') + circ(540, 640, 360 + b * 14, '#7fd0ff');
		s += halftone('b', '#fff', 40, 220, 330, 0, 1, 18, 17, 12) + twinkles(f, 16, 31, [0, 60, W, 1300]);
	} else {
		s += `<rect width="${W}" height="${H}" fill="#2a0b45"/>`;
		const cols = ['#5a1270', '#8c1683', '#c61f8c', '#f03a86', '#ff6a6f', '#ff9a57', '#ffc84f', '#ffe98a'];
		cols.forEach((c, k) => (s += `<rect y="${k * 172}" width="${W}" height="173" fill="${c}"/>`));
		s += circ(540, 800, 430 + b * 24, '#fff1b0') + `<clipPath id="sun"><circle cx="540" cy="800" r="${430 + b * 24}"/></clipPath><g clip-path="url(#sun)">`;
		for (let k = 0; k < 9; k++) s += `<rect y="${800 + k * 52 + ((f * 1.2) % 52)}" width="${W}" height="${5 + k * 4}" fill="#ff4f86"/>`;
		s += '</g>' + twinkles(f, 10, 77, [0, 40, W, 700]);
	}
	// glänzender Boden mit Fluchtlinien
	const fl = [['#ff8cc6', '#e0218a', '#fff'], ['#17104a', '#4636a8', '#8f7cf0'], ['#1a0630', '#ff4fa6', '#ff9ad0']][i];
	s += `<rect y="1376" width="${W}" height="544" fill="${fl[0]}"/><rect y="1376" width="${W}" height="8" fill="${fl[2]}"/>`;
	for (let k = -8; k <= 8; k++) s += line(`M${540 + k * 70} 1384L${540 + k * 330} 1920`, fl[1], 4);
	for (let k = 0; k < 7; k++) {
		const q = (k + ((f * 0.05) % 1)) / 7;
		s += line(`M0 ${1384 + q * q * 536}H${W}`, fl[1], 2 + q * 5);
	}
	return s;
};
export const sceneLooks = (f0: number) => {
	const i = Math.min(2, Math.floor(f0 / 30));
	const f = f0 - i * 30;
	const L = LOOKS[i];
	const k = backOut((f - 13) / 8, 1.5);
	const enter = backOut(f / 8, 1.4);
	const pose = lerpPose(L.a, L.b, f < 13 ? 0 : k);
	const bounce = Math.sin(clamp((f % 15) / 15) * Math.PI);
	pose.hipY += -10 * bounce + 14 * hit(f, 3);
	pose.chestY += -14 * bounce + 18 * hit(f, 3);
	const groove = Math.sin((f / 15) * TAU) * (f > 20 || f < 13 ? 1 : 0.4);
	pose.hipX += groove * 20;
	pose.hipTilt -= groove * 2.6;
	pose.chestTilt += groove * 2;
	pose.headTilt += Math.sin((f / 15) * Math.PI) * 4;
	const mixF = smooth((f - 14) / 5);
	const fc = F({
		turn: lerp(L.fa.turn!, L.fb.turn!, mixF), smile: lerp(L.fa.smile!, L.fb.smile!, mixF), eyeR: lerp(1, L.fb.eyeR ?? 1, smooth((f - 16) / 4)), eyeL: f > 8 && f < 12 ? 0.15 : 1,
	});
	// Drehung um die eigene Achse am Wechsel (Papierpuppen-Flip wie im Flash-Spiel)
	const leave = i < 2 || f0 < 90 ? clamp((f - 26) / 4) : 0;
	const sx = f < 6 ? Math.sin((clamp((f + 1) / 6) * Math.PI) / 2) : Math.cos((leave * Math.PI) / 2);
	const kick = f < 14 ? 190 * Math.exp(-f / 5) : -230 * Math.exp(-(f - 13) / 6) * smooth((f - 12) / 3);
	const m = mikaAll({id: 'l', pose, face: fc, outfit: L.outfit, sway: sway(f0, 30, i === 1 ? 60 : 0, kick), t: f0 / FPS, phones: i === 2});
	const S = 0.452 * (0.96 + 0.04 * enter);
	const at = (s: string, ex = '') => `<g transform="translate(540 ${1660 - 2870 * S}) scale(${S * Math.max(0.04, sx)} ${S})" ${ex}>${s}</g>`;
	const refl = `<g transform="translate(0 ${2 * 1662}) scale(1 -1)" opacity=".22">${at(m)}</g>`;
	const zoom = 1 + 0.035 * hit(f0, 5);
	let s = lookBg(i, f0);
	s += `<ellipse cx="540" cy="1652" rx="${330 * Math.max(0.3, sx)}" ry="34" fill="#12041f" opacity=".45"/>` + refl + at(m, 'class="rim"') + at(m);
	s = `<g transform="translate(540 900) scale(${zoom}) translate(-540 -900)">${s}</g>`;
	const wb = f0 > 24 ? f0 - 27 - 30 * Math.floor((f0 - 24) / 30) : 99;
	s += burst(540, 900, (f + 3) / 20, 34, i * 40 + 3) + (wb < 4 && f0 < 87 ? burst(540, 900, (wb + 3) / 20, 34, (i + 1) * 40 + 3) : '');
	return RIM + s + twinkles(f0, 8, 12, [80, 150, 920, 1200]) + flash(f < 4 ? 0.85 - f / 4.5 : 0) + wipe((f0 - 82) / 8, '#ff4fa6');
};
const wipe = (k: number, col: string) => (k <= 0 ? '' : circ(540, 1000, 1200 * smooth(k), col) + circ(540, 1000, 1200 * smooth(k * 1.25 - 0.3), '#ffd3e6'));

// ================= Szene 3: Kopfhörer-Case =================
export const scenePropBack = (f: number) => {
	const b = hit(f, 6);
	const op = smooth((f - 15) / 4);
	let s = `<rect width="${W}" height="${H}" fill="#1d0a38"/>` + rays(540, 1010, 20, '#43167a', f * 0.014);
	s += rays(540, 1010, 20, '#ff4fa6', f * 0.014 + 0.1, op * 0.8, 2600, 0.24);
	s += circ(540, 960, 520 + b * 34, '#fff') + circ(540, 960, 470 + b * 26, '#8f7cf0') + circ(540, 960, 405 + b * 16, '#c9c4ff') + circ(540, 960, 330, '#ebe8ff');
	s += dotRing(540, 960, 600 + b * 40, 54, 11, '#ffd23f', f * 0.012);
	s += halftone('c', '#ff4fa6', 44, -10, -10, 0, 1, 13, 26, 18);
	s += circ(120, 1560, 170, '#ffd23f') + dotRing(120, 1560, 215, 28, 10, '#fff', -f * 0.02) + circ(985, 330, 120, '#ff4fa6') + dotRing(985, 330, 158, 22, 9, '#fff', f * 0.02);
	return s;
};
export const scenePropFront = (f: number) => {
	let s = burst(540, 760, (f - 15) / 24, 40, 8, 1000, ['#fff', '#ffe08a', '#ff4fa6', '#fff']) + twinkles(f, 14, 50, [160, 420, 760, 900], '#fff', 70);
	const q = (f - 18) / 14;
	if (q > 0 && q < 1) s += star(165, 985, 130 * Math.sin(q * Math.PI)) + star(720, 660, 120 * Math.sin(clamp(q * 1.2 - 0.2) * Math.PI));
	for (let i = 0; i < 6; i++) {
		const h = clamp((f - 16 - i * 2) / 26);
		if (h > 0 && h < 1) s += g(`translate(${200 + rand(i + 3) * 680} ${900 - out(h) * (420 + rand(i) * 330)}) rotate(${(rand(i + 8) - 0.5) * 50}) scale(${(0.5 + rand(i) * 0.5) * Math.sin(Math.min(1, h * 3) * 1.57) * (h > 0.8 ? (1 - h) * 5 : 1)})`, path(heart, i % 2 ? '#ff4fa6' : '#fff', 'stroke="#5c0b36" stroke-width="8"') + path(sp([[-46, -30], [-30, -44], [-20, -38], [-36, -22], [-44, -4]]), '#fff'));
	}
	const w = 1 - f / 7;
	return s + (w > 0 ? `<path fill-rule="evenodd" fill="#ffd3e6" d="M0 0H1080V1920H0ZM${540 - 1200 * (1 - w)} 1000a${1200 * (1 - w)} ${1200 * (1 - w)} 0 1 0 ${2400 * (1 - w)} 0a${1200 * (1 - w)} ${1200 * (1 - w)} 0 1 0 ${-2400 * (1 - w)} 0Z"/>` : '') + flash((f - 41) / 4);
};

// ================= Szene 4: DJ-Pult =================
export const djCam = (f: number) => {
	const {pose, fc} = djPose(f);
	const S = 0.99;
	const o: V = [540, 992];
	const e = pupil(pose, fc);
	const ew: V = [o[0] + e[0] * S, o[1] + e[1] * S];
	const k = clamp((f - 80) / 25);
	const q = k * k * (1.6 * k + (1 - 1.6 * 1) * k * k) ;
	const z0 = 1 + 0.025 * hit(f, 5) * (1 - smooth((f - 78) / 8)) + f * 0.0006;
	const z = Math.exp(lerp(Math.log(z0), Math.log(EYE_ZOOM / S), q));
	const kk = smooth((f - 78) / 13);
	// Zielpunkt wandert auf die Pupille
	const c: V = [lerp(540, ew[0], kk), lerp(900, ew[1], kk)];
	const s: V = [540, lerp(900, 960, kk)];
	return {S, o, z, tr: `translate(${s[0]} ${s[1]}) scale(${z}) translate(${-c[0]} ${-c[1]})`, css: `translate(${s[0]}px, ${s[1]}px) scale(${z}) translate(${-c[0]}px, ${-c[1]}px)`};
};
const djPose = (f: number) => {
	const w = (f / BEAT) * Math.PI;
	const settle = 1 - smooth((f - 82) / 14);
	const up = smooth((f - 41) / 7) * (1 - smooth((f - 84) / 8));
	const b = hit(f, 4) * settle;
	const pump = Math.sin(w * 2) * 40;
	const scr = Math.sin(w * 2);
	const pose = P({
		chestX: Math.sin(w) * 20 * settle, chestY: b * 20, chestTilt: Math.sin(w) * 3.4 * settle,
		headX: Math.sin(w - 0.4) * 9 * settle, headY: b * 14, headTilt: (Math.sin(w - 0.5) * 7 + 2) * settle - 3 * (1 - settle),
		armL: {hand: [-322 + scr * 36, 458 + Math.abs(scr) * 6], bend: 1, rot: -12 - scr * 14, pose: 'spread', front: true},
		armR: {hand: [392, -500 + pump], bend: 1, rot: lerp(160, 184 + Math.sin(w) * 10, up), pose: up > 0.5 ? 'peace' : 'curl', front: true},
	});
	// Hand liegt an der Ohrmuschel und folgt dem Kopf
	const ear = onHead(pose, 346, -196);
	pose.armR.hand = [lerp(ear[0], pose.armR.hand[0], up), lerp(ear[1], pose.armR.hand[1], up)];
	const bl = f > 25 && f < 30 ? 0.05 : 1;
	const wink = f > 50 && f < 62 ? clamp(Math.abs(f - 56) / 3 - 1) : 1;
	const fc = F({eyeL: Math.min(bl, wink), eyeR: bl, lookX: lerp(-0.35, 0, smooth((f - 30) / 8)), turn: Math.sin(w - 0.5) * 0.35 * settle, smile: lerp(0.35, 1, smooth((f - 38) / 8)) * lerp(0.3, 1, settle), ball: smooth((f - 84) / 5)});
	return {pose, fc};
};
const silPose = (i: number, f: number): Pose => {
	const w = (f / BEAT) * Math.PI + i * 1.7;
	const d = i % 2 ? 1 : -1;
	return P({
		hipX: Math.sin(w) * 60, hipTilt: Math.sin(w) * -10, chestTilt: Math.sin(w) * 7, headTilt: Math.sin(w - 0.5) * 10, chestY: -20 * Math.abs(Math.sin(w)), hipY: -14 * Math.abs(Math.sin(w)),
		armL: {hand: [-300 - 40 * Math.sin(w), d > 0 ? -560 + 60 * Math.cos(w * 2) : -330], bend: -1, rot: 180 + Math.sin(w) * 12, pose: 'spread', front: true},
		armR: {hand: d > 0 ? [420 + 30 * Math.sin(w), 560] : [310 + 40 * Math.sin(w), -600 + 50 * Math.cos(w * 2)], bend: d > 0 ? -1 : 1, rot: d > 0 ? -40 : 176, pose: 'spread', front: true},
	});
};
export const sceneDjBack = (f: number) => {
	const b = hit(f, 6);
	let s = `<rect x="-200" y="-200" width="1480" height="2320" fill="#180733"/>`;
	// LED-Wand
	const cols = ['#3a1266', '#5c1c86', '#ff4fa6', '#ffd23f', '#b48cf0'];
	let dots = '';
	const step = Math.floor(f / 7.5);
	for (let y = 0; y < 27; y++) for (let x = 0; x < 20; x++) {
		const d = Math.hypot(x - 9.5, y - 8);
		const wv = Math.sin(d * 0.75 - (f / BEAT) * Math.PI);
		const c = wv > 0.72 ? cols[2] : wv > 0.45 ? cols[4] : rand(x * 3 + y * 17 + step) > 0.94 ? cols[3] : rand(x + y * 5) > 0.5 ? cols[0] : cols[1];
		dots += circ(-6 + x * 58, 10 + y * 58, wv > 0.72 ? 21 : 17, c);
	}
	s += dots;
	// Scheinwerfer
	for (let i = 0; i < 6; i++) {
		const a = Math.sin((f / BEAT) * Math.PI * 0.5 + i * 1.3) * 0.32 + (i - 2.5) * 0.24;
		const x0 = 90 + i * 180;
		const x1 = x0 + Math.sin(a) * 1700;
		s += `<polygon points="${x0 - 12},-40 ${x0 + 12},-40 ${x1 + 150},1560 ${x1 - 150},1560" fill="${['#ff4fa6', '#ffd23f', '#8f7cf0'][i % 3]}" opacity="${0.2 + 0.16 * b}"/>`;
	}
	s += rays(540, 470, 24, '#fff', f * 0.01, 0.16 + 0.18 * b, 1900, 0.22);
	s += circ(540, 470, 520 + b * 24, '#ff4fa6', 'opacity=".5"') + circ(540, 470, 478 + b * 16, '#fff', 'opacity=".9"');
	return s;
};
export const sceneDjMid = (f: number) => {
	const {S, o} = djCam(f);
	const {pose, fc} = djPose(f);
	let s = '';
	// tanzende Silhouetten auf den Podesten
	[[70, 0.3, 0, '#2a0b52'], [1010, 0.3, 1, '#2a0b52']].forEach(([x, k, i, c]) => {
		const q = mikaAll({id: `s${i}`, pose: silPose(i as number, f), face: F({eyeL: 1}), outfit: 'silver', sway: sway(f + (i as number) * 9, 90), t: 0});
		s += `<g transform="translate(${x} 830) scale(${k})" class="rim2">${q}</g><g transform="translate(${x} 830) scale(${k})" class="sil" style="--c:${c}">${q}</g>`;
	});
	const w = (f / BEAT) * Math.PI;
	const m = mika({id: 'd', pose, face: fc, outfit: 'black', sway: sway(f, 64, Math.sin(w * 0.5 + 0.6) * 46), t: f / FPS, ballT: (f - (LENGTH - CUT.dj)) / FPS, phones: true, legs: false});
	const at = (q: string, ex = '') => `<g transform="translate(${o[0]} ${o[1]}) scale(${S})" ${ex}>${q}</g>`;
	const all = m.back + m.foreR;
	return {back: s + at(all, 'class="rim"') + at(all), front: at(m.foreL, 'class="rim"') + at(m.foreL)};
};
export const DJ_STYLE = `${RIM}<style>.rim2 *{stroke:#ff4fa6!important;stroke-width:26px!important;fill:#ff4fa6!important}</style>`;
export const sceneDjFront = (f: number) => {
	let s = twinkles(f, 7, 90, [30, 60, 230, 900], '#fff', 62) + twinkles(f, 7, 140, [820, 60, 230, 900], '#fff', 62) + twinkles(f, 4, 170, [330, 60, 420, 170], '#fff', 62);
	// Konfetti
	for (let i = 0; i < 46; i++) {
		const v = 7 + rand(i) * 7;
		const y = ((rand(i * 3.3) * 2200 + f * v) % 2200) - 140;
		const x = rand(i * 9.1) * 1080 + Math.sin(f * 0.12 + i) * 26;
		if (Math.abs(x - 540) < 200 && y > 420 && y < 960) continue; // Gesicht frei halten
		const c = ['#ff4fa6', '#ffd23f', '#fff', '#b48cf0'][i % 4];
		s += `<rect x="-11" y="-6" width="22" height="12" fill="${c}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(f * (6 + rand(i) * 9) + i * 40).toFixed(1)}) scale(1 ${Math.cos(f * 0.35 + i).toFixed(2)})"/>`;
	}
	// jubelnde Hände vorn
	const hop = (i: number) => -Math.abs(Math.sin((f / BEAT) * Math.PI + (i % 3) * 0.35)) * 46;
	for (let i = 0; i < 8; i++) {
		const x = 30 + i * 146 + (rand(i) - 0.5) * 60;
		const y = 1800 + rand(i + 4) * 70 + hop(i);
		const a = (rand(i + 2) - 0.5) * 26 + Math.sin((f / BEAT) * Math.PI + i) * 7;
		const c = i % 2 ? '#0c0318' : '#1c0836';
		const fingers = [-22, -8, 6, 19].map((q, j) => (i % 3 === 1 && (j === 0 || j === 3) ? '' : `<path d="M${q * 0.7} -40L${q * 1.5} ${-104 - (j === 1 || j === 2 ? 14 : 0)}" stroke="${c}" stroke-width="15" stroke-linecap="round"/>`)).join('');
		s += g(`translate(${x} ${y}) rotate(${a}) scale(1.15)`, `<path d="M-24 220L-19 0Q-32 -30 -26 -56Q0 -72 25 -56Q32 -28 18 0L26 220Z" fill="${c}"/>${fingers}<path d="M24 -28L50 -62" stroke="${c}" stroke-width="15" stroke-linecap="round"/>`);
	}
	return s;
};
export const djFlash = (f: number) => flash(0.9 - f / 6);
export type {P as Pt};
export {C};
