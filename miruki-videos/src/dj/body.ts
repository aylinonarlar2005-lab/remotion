import {backHair, C, face, Face, frontHair, headphones, hoop, Sway} from './head';
import {circ, g, heart, joint, lerp, line, P, path, rand, smooth, sp, star, tube, Tube, V} from './svg';

export type HandPose = 'relax' | 'spread' | 'curl' | 'peace' | 'hip' | 'pinch';
export type Arm = {hand: V; bend: 1 | -1; rot: number; pose: HandPose; front?: boolean};
export type Leg = {foot: V; bend: 1 | -1; toe: number};
export type Outfit = 'velour' | 'silver' | 'black';
export type Pose = {
	hipX: number; hipY: number; hipTilt: number;
	chestX: number; chestY: number; chestTilt: number;
	headX: number; headY: number; headTilt: number;
	armL: Arm; armR: Arm; legL: Leg; legR: Leg;
};

const rot = (p: V, c: V, deg: number): V => {
	const a = (deg * Math.PI) / 180;
	const x = p[0] - c[0];
	const y = p[1] - c[1];
	return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
};

/** Abbildung vom Ruhe-Torso in die Pose; Kleidung wird im Ruhe-Torso gezeichnet und biegt sich mit. */
export const torsoMap = (p: Pose) => (x: number, y: number): V => {
	const a = rot([x, y], [0, 540], p.chestTilt);
	const c: V = [a[0] + p.chestX, a[1] + p.chestY];
	const b = rot([x, y], [0, 640], p.hipTilt);
	const h: V = [b[0] + p.hipX, b[1] + p.hipY];
	const k = smooth((y - 400) / 300);
	return [lerp(c[0], h[0], k), lerp(c[1], h[1], k)];
};
type Map2 = (x: number, y: number) => V;
const M = (m: Map2, pts: P[]): P[] => pts.map(([x, y, c]) => [...m(x, y), c] as P);
const STR = `stroke="${C.line}" stroke-width="5" stroke-linejoin="round"`;

// ---------- Hände: Handgelenk im Ursprung, Finger zeigen nach +y, Daumen auf +x ----------
const nail = '#ff3f9c';
const finger = (b: V, a: number, len: number, curl: number, w = 11, col = C.skin) => {
	const r1 = (a * Math.PI) / 180;
	const r2 = ((a + curl) * Math.PI) / 180;
	const r3 = ((a + curl * 1.7) * Math.PI) / 180;
	const s = (p: V, r: number, l: number): V => [p[0] - Math.sin(r) * l, p[1] + Math.cos(r) * l];
	const p1 = s(b, r1, len * 0.42);
	const p2 = s(p1, r2, len * 0.32);
	const p3 = s(p2, r3, len * 0.26);
	const n1 = s(p2, r3, len * 0.12);
	const n2 = s(p3, r3, 21);
	const t = tube([b, p1, p2, p3], [w, w * 0.94, w * 0.84, w * 0.55]);
	const nl = tube([n1, p3, n2], [w * 0.55, w * 0.66, 1.5], true);
	return path(t.fill, col, `stroke="${C.line}" stroke-width="3.4"`) + path(t.strip(-0.6, -0.1, 0.1, 0.9), C.skinL, 'opacity=".8"')
		+ path(nl.fill, nail, 'stroke="#5c0b36" stroke-width="2"') + path(nl.strip(-0.6, 0, 0.1, 0.8), '#fff', 'opacity=".9"');
};
export const hand = (at: V, r: number, pose: HandPose, flip: 1 | -1, part: 'all' | 'back' | 'front' = 'all') => {
	const F: Record<HandPose, {f: [number, number, number][]; th: [number, number, number]}> = {
		relax: {f: [[10, 78, -6], [4, 92, -8], [-2, 96, -9], [-7, 88, -12]], th: [-34, 74, 26]},
		spread: {f: [[27, 82, -6], [10, 98, -3], [-6, 102, 2], [-22, 92, 6]], th: [-62, 80, 18]},
		curl: {f: [[8, 74, 22], [2, 88, 24], [-4, 90, 24], [-10, 84, 22]], th: [-48, 78, -14]},
		peace: {f: [[6, 34, 100], [2, 38, 100], [6, 108, -2], [-20, 104, 0]], th: [-20, 56, 60]},
		hip: {f: [[24, 80, 10], [16, 92, 10], [8, 94, 10], [0, 86, 8]], th: [-70, 80, -20]},
		pinch: {f: [[14, 80, 10], [6, 92, 4], [-4, 88, -10], [-16, 78, -26]], th: [-30, 78, 22]},
	};
	const q = F[pose];
	const bx = [-27, -10, 8, 25];
	const by = [78, 86, 87, 80];
	let s = '';
	if (part !== 'front') s += finger([24, 34], q.th[0], q.th[1], q.th[2], 13);
	if (part !== 'back') {
		for (let i = 0; i < 4; i++) s += finger([bx[i], by[i]], q.f[i][0], q.f[i][1], q.f[i][2], i === 0 ? 9.5 : 11);
	}
	const palm = sp([[-23, -14], [-28, 24], [-37, 64], [-34, 88], [-10, 97], [12, 97], [33, 88], [36, 60], [31, 26], [23, -14]]);
	s += path(palm, C.skin) + line(sp([[-23, -14], [-28, 24], [-37, 64], [-36, 84]], false) + sp([[36, 84], [36, 58], [31, 26], [23, -14]], false), C.line, 3.4);
	s += path(sp([[24, -10], [31, 26], [35, 60], [31, 86], [18, 60], [14, 20]]), C.skinS);
	s += line('M-18 72q3 8 1 16M0 78q2 8 0 14M17 74q1 8 -1 14', C.skinS, 3);
	return g(`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) rotate(${r.toFixed(1)}) scale(${flip * 1.08} 1.08)`, s);
};

// ---------- Glieder ----------
const armParts = (S: V, E: V, W: V, grow = 0) => ({
	up: tube([S, [lerp(S[0], E[0], 0.5), lerp(S[1], E[1], 0.5)], E], [46, 40, 33], false, grow),
	lo: tube([E, [lerp(E[0], W[0], 0.3), lerp(E[1], W[1], 0.3)], [lerp(E[0], W[0], 0.7), lerp(E[1], W[1], 0.7)], W], [32, 37, 30, 23], false, grow),
});

const gloss = (t: Tube, side: 1 | -1, u0: number, u1: number, col: string, op = 1) => path(t.strip(side * 0.62 - 0.16, side * 0.62 + 0.14, u0, u1), col, `opacity="${op}"`);

const legTube = (H: V, K: V, A: V, w: number[], grow = 0) =>
	tube([H, [lerp(H[0], K[0], 0.35), lerp(H[1], K[1], 0.35)], [lerp(H[0], K[0], 0.8), lerp(H[1], K[1], 0.8)], K, [lerp(K[0], A[0], 0.28), lerp(K[1], A[1], 0.28)], [lerp(K[0], A[0], 0.7), lerp(K[1], A[1], 0.7)], A], w, false, grow);

const pump = (A: V, toe: number, r: number, col: string, dark: string, boot = false) => {
	// Fuß in High Heels, von schräg vorn
	let s = '';
	const f = toe < 0 ? -1 : 1;
	s += path(sp([[-26 * f, 40, 1], [-34 * f, 120], [-34 * f, 214, 1], [-24 * f, 214, 1], [-14 * f, 130], [0, 60, 1]]), dark, STR);
	s += path(sp([[-31, -20], [-34, 30], [-38 + f * 8, 90], [-26 + f * 26, 158], [f * 52, 212], [f * 62, 206], [36 + f * 30, 140], [36 + f * 6, 70], [32, 20], [31, -20]]), col, boot ? '' : STR);
	if (!boot) s += path(sp([[-24, -22, 1], [-28, 30], [-22 + f * 6, 86], [4 + f * 14, 112], [28 + f * 10, 80], [26, 30], [24, -22, 1]]), C.skin, `stroke="${C.line}" stroke-width="3.5"`);
	if (boot) {
		s += line(sp([[-34, 6], [-38 + f * 8, 90], [-26 + f * 26, 158], [f * 52, 212], [f * 62, 206], [36 + f * 30, 140], [36 + f * 6, 70], [34, 6]], false), C.line, 5);
		s += path(sp([[10, 0], [16 + f * 6, 80], [20 + f * 24, 140], [f * 56, 200], [30 + f * 28, 138], [32 + f * 6, 70], [30, 0]]), dark);
	}
	s += path(sp([[f * 20, 130], [f * 40, 168], [f * 54, 200], [f * 34, 178], [f * 14, 146]]), '#fff', 'opacity=".85"');
	return g(`translate(${A[0]} ${A[1]}) rotate(${r})`, s);
};

const sequins = (id: string, t: number, cols: string[], size = 22) => {
	const n = 6;
	let s = '';
	for (let y = -1; y <= n; y++) {
		for (let x = -1; x <= n; x++) {
			const i = Math.floor(rand(((x + n) % n) * 7 + ((y + n) % n) * 31 + Math.floor(t * 7 + rand(((x + n) % n) + ((y + n) % n) * 9) * 7)) * cols.length);
			s += `<circle cx="${x * size + (Math.abs(y) % 2) * size * 0.5}" cy="${y * size * 0.86}" r="${size * 0.44}" fill="${cols[i]}"/>`;
		}
	}
	return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${n * size}" height="${n * size * 0.86}">${s}</pattern>`;
};

export type MikaOpts = {id: string; pose: Pose; face: Face; outfit: Outfit; sway: Sway; t: number; phones?: boolean; legs?: boolean; ballT?: number};

export const mika = (o: MikaOpts) => {
	const {pose: p, id, t} = o;
	const m = torsoMap(p);
	const sty = o.outfit;
	const phones = o.phones ?? false;

	// ---- Skelett ----
	const SL = m(-184, 72);
	const SR = m(184, 72);
	const AL = p.armL;
	const AR = p.armR;
	const EL = joint(SL, AL.hand, 440, 405, AL.bend);
	const ER = joint(SR, AR.hand, 440, 405, AR.bend);
	const HL = m(-104, 880);
	const HR = m(104, 880);
	const KL = joint(HL, p.legL.foot, 905, 905, p.legL.bend);
	const KR = joint(HR, p.legR.foot, 905, 905, p.legR.bend);

	const headAt = m(0, 0);
	const headTr = `translate(${headAt[0] + p.headX} ${headAt[1] + p.headY}) rotate(${p.headTilt}) translate(0 -352)`;

	// ---- Torso ----
	const torsoPts: P[] = [
		[-44, -166], [-56, -40], [-96, 8], [-176, 32], [-222, 80], [-196, 170], [-178, 270], [-160, 370], [-128, 470], [-118, 550], [-146, 650], [-190, 760], [-212, 880], [-200, 980],
		[0, 1035], [200, 980], [212, 880], [190, 760], [146, 650], [118, 550], [128, 470], [160, 370], [178, 270], [196, 170], [222, 80], [176, 32], [96, 8], [56, -40], [44, -166],
	];
	const torsoD = sp(M(m, torsoPts));

	let back = '';
	let legs = '';
	let body = '';
	let over = '';

	back += g(headTr, backHair(o.sway));

	// ---- Beine ----
	if (o.legs !== false) {
		const one = (H: V, K: V, A: V, L: Leg, sd: 1 | -1) => {
			let s = '';
			const ar = (Math.atan2(A[1] - K[1], A[0] - K[0]) * 180) / Math.PI - 90;
			if (sty === 'silver') {
				const sk = legTube(H, K, A, [112, 104, 70, 62, 70, 44, 30]);
				s += path(sk.fill, C.skin, STR) + path(sk.shade(0.25), C.skinS) + gloss(sk, -1, 0.1, 0.48, C.skinL);
				s += path(sk.strip(-0.5, -0.34, 0.16, 0.42), '#ffe6cf', 'opacity=".9"');
				
				const bt = legTube(H, K, A, [112, 104, 70, 66, 76, 50, 36]);
				s += path(bt.band(0.53, 1.0, 0.04), '#cfd4e8', STR);
				s += path(bt.strip(0.15, 1.0, 0.54, 1.0), '#8086ad') + path(bt.strip(0.55, 0.9, 0.58, 0.97), '#c7cce6');
				s += path(bt.strip(-0.85, -0.25, 0.55, 0.98), '#fff') + path(bt.strip(-0.12, 0.05, 0.6, 0.9), '#fff');
				s += pump(A, L.toe, ar * 0.6, '#cfd4e8', '#8d92b4', true);
				s += path(bt.band(0.53, 0.555, 0.1), '#f4f5ff', STR);
			} else {
				const vel = sty === 'velour';
				const base = vel ? C.pink : '#17121d';
				const dark = vel ? C.pinkD : '#060308';
				const A2: V = [A[0], A[1] + 84];
				s += pump(A, L.toe, ar * 0.4, vel ? '#fff' : '#ff4fa6', vel ? '#cbbfd6' : '#a01460');
				const pt = tube([H, [lerp(H[0], K[0], 0.35), lerp(H[1], K[1], 0.35)], [lerp(H[0], K[0], 0.8), lerp(H[1], K[1], 0.8)], K, [lerp(K[0], A2[0], 0.3), lerp(K[1], A2[1], 0.3)], [lerp(K[0], A2[0], 0.7), lerp(K[1], A2[1], 0.7)], A2], [116, 112, 82, 76, 88, 128, 168]);
				s += path(pt.fill, base, STR);
				s += path(pt.shade(0.3), dark);
				s += path(pt.strip(-0.3, 0.02, 0.62, 1), dark) + path(pt.strip(0.14, 0.3, 0.7, 1), vel ? '#ff86c3' : '#4a3b63');
				if (vel) {
					s += gloss(pt, -1, 0.05, 0.6, C.pinkL) + gloss(pt, -1, 0.66, 0.98, C.pinkL, 0.9);
				} else {
					s += path(pt.strip(-0.82, -0.42, 0.04, 0.5), '#cdb9ea') + path(pt.strip(-0.7, -0.54, 0.08, 0.42), '#fff');
					s += path(pt.strip(-0.86, -0.56, 0.6, 0.98), '#cdb9ea') + path(pt.strip(-0.78, -0.66, 0.66, 0.94), '#fff');
					s += path(pt.strip(0.62, 0.82, 0.2, 0.55), '#ff4fa6', 'opacity=".8"') + path(pt.strip(0.66, 0.84, 0.64, 0.96), '#ff4fa6', 'opacity=".8"');
				}
				// Falten am Knie
				for (const u of [0.46, 0.5, 0.54]) {
					const a = pt.at(u, 0.95 * sd * -1);
					const b = pt.at(u + 0.012, 0.15 * sd * -1);
					s += line(`M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${a[1] + 26} ${b[0]} ${b[1]}`, dark, 5);
				}
			}
			return s;
		};
		legs += one(HR, KR, p.legR.foot, p.legR, 1) + one(HL, KL, p.legL.foot, p.legL, -1);
	}

	// ---- Haut Oberkörper ----
	body += path(torsoD, C.skin, STR);
	body += `<clipPath id="${id}t"><path d="${torsoD}"/></clipPath>`;
	const inT = (s: string) => `<g clip-path="url(#${id}t)">${s}</g>`;
	const mp = (pts: P[], col: string, ex = '') => path(sp(M(m, pts)), col, ex);
	const ml = (pts: P[], col: string, w: number, ex = '') => line(sp(M(m, pts), false), col, w, ex);
	body += inT(
		mp([[-70, -260, 1], [70, -260, 1], [66, -40], [50, 10], [10, 34], [-26, 10], [-54, -50]], C.skinS)
		+ mp([[230, 60, 1], [176, 180], [140, 290], [120, 400], [84, 520], [88, 640], [130, 760], [150, 900], [240, 1000, 1], [280, 500, 1]], C.skinS)
		+ mp([[-150, 62], [-90, 48], [-28, 60], [-88, 62]], C.skinL) + mp([[36, 64], [96, 48], [150, 62], [92, 66]], C.skinL)
		+ mp([[-160, 90], [-120, 84], [-104, 130], [-130, 170], [-158, 140]], C.skinL)
		+ mp([[-92, 470], [-84, 540], [-104, 650], [-120, 720], [-112, 620], [-104, 530]], C.skinL)
		+ mp([[-6, 440], [6, 440], [4, 560], [0, 610], [-6, 560]], C.skinS, 'opacity=".7"'),
	);
	body += ml([[-150, 74], [-84, 58], [-22, 76]], C.skinD, 4) + ml([[150, 74], [84, 58], [22, 76]], C.skinD, 4);
	body += ml([[-8, 90], [0, 104], [8, 90]], C.skinD, 3.5);
	body += path(sp(M(m, [[-8, 640], [0, 632], [7, 642], [1, 662]])), C.skinD) + (sty === 'velour' ? '' : star(...m(0, 652), 13));

	// ---- Arme ----
	const sleeves = sty === 'velour';
	const armS = (S: V, E: V, W: V, A: Arm, sd: 1 | -1, only: 'full' | 'fore') => {
		const hnd = hand(W, A.rot, A.pose, sd === 1 ? -1 : 1);
		const grow = sleeves ? 13 : 0;
		const {up, lo} = armParts(S, E, W, grow);
		const col = sleeves ? C.pink : C.skin;
		const dark = sleeves ? C.pinkD : C.skinS;
		const hi = sleeves ? C.pinkL : C.skinL;
		const elbow = circ(E[0], E[1], 33 + grow, col, `stroke="${C.line}" stroke-width="10"`);
		const cross = (E[0] - S[0]) * (W[1] - E[1]) - (E[1] - S[1]) * (W[0] - E[0]) > 0 ? 1 : -1;
		let s = sleeves ? hnd : '';
		// erst Kontur beider Teile, dann Füllung: saubere Ellbogen ohne Naht
		s += (only === 'full' ? path(up.fill, col, STR.replace('"5"', '"10"')) : '') + path(lo.fill, col, STR.replace('"5"', '"10"')) + elbow;
		s += (only === 'full' ? path(up.fill, col) : path(up.band(0.9, 1), col)) + path(lo.fill, col) + circ(E[0], E[1], 33 + grow, col);
		// Lichtseite bleibt oben/links
		const side = (t: Tube): 1 | -1 => {
			const a = t.at(0.5, 1);
			const b = t.at(0.5, -1);
			return a[0] + a[1] * 0.35 > b[0] + b[1] * 0.35 ? 1 : -1;
		};
		const u1 = side(up);
		const l1 = side(lo);
		if (only === 'full') s += path(up.shade(0.3, u1, 0.1, 1), dark) + gloss(up, -u1 as 1 | -1, 0.15, 0.85, hi) + (sleeves ? '' : path(up.strip(-u1 * 0.5 - 0.08, -u1 * 0.5 + 0.08, 0.25, 0.65), '#ffe6cf'));
		s += path(lo.shade(0.3, l1, 0.02, 1), dark) + gloss(lo, -l1 as 1 | -1, 0.12, 0.8, hi);
		const fold = lo.at(0.05, cross);
		const fo2 = lo.at(0.1, cross * 0.25);
		s += line(`M${fold[0]} ${fold[1]}L${fo2[0]} ${fo2[1]}`, sleeves ? '#a01460' : C.skinD, 5);
		if (sleeves) {
			s += path(lo.band(0.8, 1.0, 0.12), '#ff79bd', STR) + path(lo.strip(l1 * 0.2, l1, 0.81, 0.995), C.pinkD);
			for (const u of [0.8, 0.88]) {
				const a = up.at(u, cross);
				const b = up.at(u - 0.05, 0.1 * cross);
				s += line(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, C.pinkD, 5);
			}
		} else {
			s += hnd;
			const bc = sty === 'silver' ? ['#fff', '#b9bfdc', '#5b608a'] : ['#ffd873', '#b97a12', '#5b2f08'];
			for (const u of [0.72, 0.8, 0.88]) {
				s += path(lo.band(u, u + 0.045, 0.22), bc[0], `stroke="${bc[2]}" stroke-width="3"`) + path(lo.band(u + 0.028, u + 0.045, 0.2), bc[1]);
				const q = lo.at(u + 0.012, -l1 * 0.5);
				s += circ(q[0], q[1], 4, '#fff');
			}
		}
		return s;
	};
	const armLs = armS(SL, EL, AL.hand, AL, -1, 'full');
	const armRs = armS(SR, ER, AR.hand, AR, 1, 'full');
	const foreL = AL.front ? armS(SL, EL, AL.hand, AL, -1, 'fore') : '';
	const foreR = AR.front ? armS(SR, ER, AR.hand, AR, 1, 'fore') : '';
	// Schulterübergang ohne Naht
	const cap = sleeves ? '' : inT('') + path(sp(M(m, [[-196, 48], [-150, 44], [-120, 90], [-150, 150], [-186, 130]])), C.skin) + path(sp(M(m, [[196, 48], [150, 44], [120, 90], [150, 150], [186, 130]])), C.skin);

	// ---- Kleidung ----
	if (sty === 'velour') {
		// Hose
		over += `<clipPath id="${id}h"><path d="${sp(M(m, [[-240, 742, 1], [-100, 772], [0, 780], [100, 772], [240, 742, 1], [240, 1080, 1], [-240, 1080, 1]]))}"/></clipPath>`;
		const hips = sp(M(m, [[-186, 742, 1], [-212, 850], [-218, 960], [-216, 1040, 1], [-110, 1050], [0, 1090, 1], [110, 1050], [216, 1040, 1], [218, 960], [212, 850], [186, 742, 1], [100, 772], [0, 780], [-100, 772]]));
		over += path(hips, C.pink) + ml([[-186, 742], [-212, 850], [-220, 980]], C.line, 5) + ml([[186, 742], [212, 850], [220, 980]], C.line, 5);
		over += mp([[168, 790, 1], [150, 900], [126, 1050, 1], [220, 1050, 1], [214, 880], [192, 785, 1]], C.pinkD) ;
		over += mp([[-170, 800], [-150, 812], [-150, 900], [-172, 980], [-186, 900]], C.pinkL) + ml([[0, 800], [4, 900], [0, 1000]], C.pinkD, 5) + ml([[0, 1000], [40, 960], [96, 940]], C.pinkD, 5) + ml([[0, 1000], [-40, 965], [-90, 948]], C.pinkD, 5);
		over += path(sp(M(m, [[-186, 736, 1], [-100, 768], [0, 776], [100, 768], [186, 736, 1], [192, 774, 1], [100, 808], [0, 816], [-100, 808], [-192, 774, 1]])), '#ff79bd', STR);
		over += ml([[0, 796], [-44, 830], [-30, 780], [0, 796], [44, 830], [32, 780], [0, 796]], '#fff', 7) + ml([[0, 796], [-16, 880]], '#fff', 6) + ml([[0, 796], [22, 890]], '#fff', 6);
		// Jacke
		const jk = M(m, [[-74, -34, 1], [-130, 14], [-196, 26], [-236, 80], [-214, 190], [-196, 290], [-184, 400], [-166, 500], [-160, 610, 1], [-70, 636], [0, 640, 1], [70, 636], [160, 610, 1], [166, 500], [184, 400], [196, 290], [214, 190], [236, 80], [196, 26], [130, 14], [74, -34, 1], [40, 100], [4, 232, 1], [-40, 100]]);
		over += path(sp(jk), C.pink, STR) + `<clipPath id="${id}j"><path d="${sp(jk)}"/></clipPath>`;
		over += `<g clip-path="url(#${id}j)">` + mp([[250, 0, 1], [170, 120], [176, 220], [120, 330], [60, 372], [124, 400], [110, 520], [120, 660, 1], [260, 660, 1]], C.pinkD)
			+ mp([[-24, 250], [-60, 350], [-130, 372], [-60, 392], [-14, 330]], C.pinkD) + mp([[-130, 150, 1], [-170, 220], [-160, 300], [-124, 350, 1], [-136, 290], [-132, 216]], C.pinkL) + mp([[-150, 420], [-132, 420], [-126, 540], [-140, 580]], C.pinkL)
			+ mp([[70, 170, 1], [40, 224], [44, 290], [76, 330, 1], [66, 276], [66, 224]], C.pinkL, 'opacity=".8"') + '</g>';
		over += ml([[-150, 470], [-60, 470], [-46, 580]], C.pinkD, 5) + ml([[150, 470], [60, 470], [46, 580]], '#a01460', 5);
		over += path(sp(M(m, [[-164, 584, 1], [-70, 610], [0, 614, 1], [70, 610], [164, 584, 1], [160, 634, 1], [70, 660], [0, 664, 1], [-70, 660], [-160, 634, 1]])), '#ff79bd', STR);
		over += ml([[2, 232], [0, 440], [0, 664]], '#6d1244', 13) + ml([[2, 232], [0, 440], [0, 664]], '#f4eefb', 7, 'stroke-dasharray="4 7"') + g(`translate(${m(2, 236)})`, `<rect x="-9" y="0" width="18" height="46" rx="8" fill="#f4eefb" stroke="${C.line}" stroke-width="4"/>`);
		// Kapuze um den Hals
		over += path(sp(M(m, [[-74, -46, 1], [-132, -26], [-190, 20], [-150, 74], [-70, 130], [0, 238, 1], [-34, 120], [-60, 30]])), '#ff79bd', STR) + path(sp(M(m, [[74, -46, 1], [132, -26], [190, 20], [150, 74], [70, 130], [8, 238, 1], [34, 120], [60, 30]])), C.pinkD, STR);
		over += mp([[-150, 14], [-116, -4], [-84, 30], [-72, 80], [-110, 60]], C.pinkL);
		// weißes Top + Kette
	} else if (sty === 'silver') {
		const dr = M(m, [[-176, 178, 1], [-120, 150], [-60, 176], [0, 214, 1], [60, 176], [120, 150], [176, 178, 1], [182, 270], [164, 370], [132, 470], [122, 550], [150, 650], [196, 760], [222, 880], [232, 1110, 1], [110, 1140], [0, 1146], [-110, 1140], [-232, 1110, 1], [-222, 880], [-196, 760], [-150, 650], [-122, 550], [-132, 470], [-164, 370], [-182, 270]]);
		over += sequins(id + 'sq', t, ['#dfe3f5', '#c3c8e4', '#fff', '#aab0d6', '#eef0ff', '#f7d3ea']);
		over += `<clipPath id="${id}d"><path d="${sp(dr)}"/></clipPath>` + path(sp(dr), '#8a90b8', STR) + path(sp(dr), `url(#${id}sq)`);
		over += `<g clip-path="url(#${id}d)">` + mp([[250, 120, 1], [150, 200], [130, 320], [60, 390], [130, 400], [84, 520], [96, 660], [150, 800], [150, 1180, 1], [280, 1180, 1]], '#4d5288', 'opacity=".55"')
			+ mp([[-20, 220], [-50, 340], [-140, 380], [-50, 400], [-6, 330]], '#4d5288', 'opacity=".5"') + mp([[-10, 860], [30, 800], [40, 960], [20, 1160], [-20, 1160]], '#4d5288', 'opacity=".4"')
			+ mp([[-140, 184, 1], [-166, 240], [-156, 310], [-120, 360, 1], [-132, 300], [-128, 232]], '#fff', 'opacity=".8"') + mp([[-190, 820], [-150, 760], [-140, 900], [-160, 1090], [-196, 1060]], '#fff', 'opacity=".75"')
			+ mp([[-120, 470], [-96, 480], [-92, 560], [-116, 600]], '#fff', 'opacity=".7"') + '</g>';
		over += ml([[-120, 156], [-84, 60], [-56, -30]], '#eef0ff', 10) + ml([[120, 156], [84, 60], [56, -30]], '#c3c8e4', 10);
		for (let i = 0; i < 7; i++) {
			const k = Math.max(0, Math.sin(t * 5 + i * 2.1));
			const q = m(-170 + rand(i + 2) * 330, 200 + rand(i + 12) * 900);
			over += star(q[0], q[1], 50 * k * k);
		}
	} else {
		// Vinylhose
		const hips = sp(M(m, [[-188, 764, 1], [-214, 860], [-220, 960], [-218, 1040, 1], [-110, 1050], [0, 1090, 1], [110, 1050], [218, 1040, 1], [220, 960], [214, 860], [188, 764, 1], [100, 796], [0, 804], [-100, 796]]));
		over += path(hips, '#17121d') + ml([[-188, 764], [-214, 860], [-222, 980]], '#060308', 5) + ml([[188, 764], [214, 860], [222, 980]], '#060308', 5);
		over += mp([[-176, 820], [-140, 836], [-150, 940], [-180, 1010], [-196, 920]], '#cdb9ea') + mp([[-168, 840], [-154, 850], [-160, 930], [-176, 970]], '#fff') + mp([[176, 830], [196, 880], [200, 990], [184, 960]], '#ff4fa6', 'opacity=".8"') + ml([[0, 806], [4, 900], [0, 1000], [40, 960], [96, 940]], '#4a3b63', 5);
		// Kettengürtel mit Anhänger
		const N = 15;
		for (let i = 0; i <= N; i++) {
			const x = lerp(-190, 190, i / N);
			const q = m(x, 800 - Math.pow(x / 190, 2) * 40);
			over += circ(q[0], q[1], 12, 'none', 'stroke="#5b2f08" stroke-width="10"') + circ(q[0], q[1], 12, 'none', `stroke="${i % 2 ? '#ffd873' : '#ffeeb5'}" stroke-width="6"`);
		}
		const hq = m(-70, 800);
		over += g(`translate(${hq[0]} ${hq[1]}) rotate(${o.sway(0.5, 60)[0] * -0.25})`, line('M0 10L0 70', '#ffd873', 5) + g('translate(0 100) scale(.55)', path(heart, C.pink, 'stroke="#5c0b36" stroke-width="9"') + path('M-44 -18Q-40 -42 -20 -38Q-38 -20 -36 0Z', '#fff')));
		// Neckholder-Top
		const top = M(m, [[-62, -58, 1], [-84, 10], [-128, 100], [-180, 190], [-184, 280], [-166, 370], [-146, 424, 1], [-70, 446], [0, 450], [70, 446], [146, 424, 1], [166, 370], [184, 280], [180, 190], [128, 100], [84, 10], [62, -58, 1], [44, -30], [38, 60], [0, 246, 1], [-38, 60], [-44, -30]]);
		over += path(sp(top), '#17121d', STR) + `<clipPath id="${id}n"><path d="${sp(top)}"/></clipPath>`;
		over += `<g clip-path="url(#${id}n)">` + mp([[250, 60, 1], [160, 180], [140, 300], [70, 384], [130, 460, 1], [260, 460, 1]], '#060308')
			+ mp([[-150, 172, 1], [-168, 230], [-160, 300], [-128, 352, 1], [-140, 290], [-138, 220]], '#cdb9ea') + mp([[-150, 196, 1], [-158, 240], [-150, 292, 1], [-148, 240]], '#fff') + mp([[-112, 178, 1], [-70, 196], [-50, 236, 1], [-78, 210]], '#8f79b8')
			+ mp([[58, 184, 1], [34, 232], [40, 296], [72, 336, 1], [62, 280], [60, 230]], '#8f79b8') + mp([[54, 206, 1], [45, 240], [52, 280, 1], [54, 240]], '#fff')
			+ mp([[-20, 330], [-70, 372], [-140, 380], [-60, 398], [-6, 380]], '#4a3b63') + mp([[166, 210], [176, 280], [160, 360], [158, 280]], '#ff4fa6') + '</g>';
		// Strasskante
		const edge = (a: P[], n: number) => {
			let s = '';
			for (let i = 0; i <= n; i++) {
				const x = (i / n) * (a.length - 1);
				const j = Math.min(a.length - 2, Math.floor(x));
				const q = m(lerp(a[j][0], a[j + 1][0], x - j), lerp(a[j][1], a[j + 1][1], x - j));
				s += circ(q[0], q[1], 6.4, i % 3 ? '#fff' : '#ffc3e2', 'stroke="#8b6fae" stroke-width="2"');
			}
			return s;
		};
		over += edge([[-46, -30], [-38, 60], [-20, 160], [0, 240]], 15) + edge([[46, -30], [38, 60], [20, 160], [0, 240]], 15) + edge([[-140, 418], [-70, 436], [0, 440], [70, 436], [140, 418]], 18);
	}

	// ---- Kopf ----
	const hs = o.sway(0.25, 50)[0];
	const earr = phones ? '' : hoop(-158, 112, hs * -0.3, sty === 'silver' ? '#dfe3f5' : undefined) + hoop(158, 112, hs * -0.3, sty === 'silver' ? '#dfe3f5' : undefined);
	const headS = g(headTr, earr + face(id, o.face, o.ballT ?? t) + frontHair(id, o.sway, {long: true}) + (phones ? headphones(o.face.turn) : ''));

	return {back: back + legs + armLs + armRs + body + cap + over + headS, foreL, foreR};
};
export const mikaAll = (o: MikaOpts) => {
	const q = mika(o);
	return q.back + q.foreL + q.foreR;
};

/** Punkt am Kopf (relativ zur Halsgrube) in Körperkoordinaten, damit Hände dem Kopf folgen */
export const onHead = (p: Pose, x: number, y: number): V => {
	const m = torsoMap(p)(0, 0);
	const q = rot([x, y], [0, 0], p.headTilt);
	return [m[0] + p.headX + q[0], m[1] + p.headY + q[1]];
};

/** Mittelpunkt der rechten Pupille in Körperkoordinaten, Ziel der Kamerafahrt */
export const pupil = (p: Pose, f: Face): V => {
	return onHead(p, 77 + f.turn * 20 + f.lookX * 17 * 1.12, -352 + (-6 + f.lookY * 9) * 1.12);
};

export const lerpPose = (a: Pose, b: Pose, k: number): Pose => {
	const w = (x: unknown, y: unknown): unknown => {
		if (typeof x === 'number' && typeof y === 'number') return lerp(x, y, k);
		if (Array.isArray(x) && Array.isArray(y)) return x.map((q, i) => w(q, y[i]));
		if (x && y && typeof x === 'object') return Object.fromEntries(Object.keys({...x, ...(y as object)}).map((q) => [q, w((x as Record<string, unknown>)[q], (y as Record<string, unknown>)[q])]));
		return k < 0.5 ? x : y;
	};
	return w(a, b) as Pose;
};
