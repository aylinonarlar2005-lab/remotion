import {circ, clamp, g, heart, lerp, line, path, P, rand, smooth, sp, star, tube, V} from './svg';

export const C = {
	skin: '#d89a6c', skinL: '#efbd92', skinS: '#b9764c', skinD: '#965636', line: '#35150f',
	hair: '#24110f', hairM: '#43211a', hairL: '#7c4632', hairG: '#e0a184',
	pink: '#ff4fa6', pinkL: '#ffb1d6', pinkD: '#d41c7c',
};

export type Face = {
	/** 1 = offen, 0 = zu */
	eyeL: number;
	eyeR: number;
	lookX: number;
	lookY: number;
	turn: number;
	/** 0 = Schmollmund, 1 = lachend */
	smile: number;
	/** Discokugel-Spiegelung in der Pupille */
	ball?: number;
};

export type Sway = (depth: number, seed: number) => V;

// Auge in lokalen Koordinaten, Außenwinkel bei +x
const eye = (id: string, open: number, lx: number, ly: number, ball: number, t: number) => {
	const o = open;
	const inner: P = [-50, 12, 1];
	const outer: P = [55, -20, 1];
	const up = (k: number, dy = 0): P[] => [
		[-34, lerp(12, -4, k) + dy], [-8, lerp(13, -16, k) + dy], [24, lerp(7, -22, k) + dy], [42, lerp(-4, -23, k) + dy],
	];
	const low: P[] = [[42, 0], [20, 13], [-8, 18], [-34, 17]];
	const lid = up(o);
	const shape = sp([inner, ...lid, outer, ...low]);
	let s = '';
	// Smokey Eye in harten Stufen
	s += path(sp([[-54, 14, 1], [-44, -22], [-12, -47], [30, -53], [66, -42], [84, -36, 1], [62, -14], [50, -2, 1]]), '#c9527f', 'opacity=".55"');
	s += path(sp([[-52, 14, 1], [-38, -18], [-8, -38], [28, -42], [58, -32], [74, -30, 1], [56, -10], [48, -2, 1]]), '#6d2547', 'opacity=".85"');
	s += path(sp([[-20, -31], [6, -41], [30, -40], [10, -35]]), '#ffb9d9', 'opacity=".75"');
	// geschlossenes Lid
	s += path(sp([inner, ...up(1), outer, ...low]), '#7e2f52');
	s += path(sp([[-30, 0], [0, -14], [28, -16], [6, -4]]), '#e58fb6', `opacity="${clamp(1 - o * 1.4)}"`);
	s += `<clipPath id="${id}"><path d="${shape}"/></clipPath>`;
	if (o > 0.06) {
		const ix = 0 + lx * 17;
		const iy = -6 + ly * 9;
		let e = path(sp([inner, ...up(1, -4), outer, ...low.map(([x, y]): P => [x, y + 4])]), '#fff8f4');
		e += path(sp([[-60, 30, 1], [-52, 0], [-30, 10], [-36, 26]]), '#e7b7ac');
		e += circ(ix, iy, 27, '#12301a');
		e += circ(ix, iy, 24.2, '#3f8f3d');
		e += path(sp([[ix - 21, iy + 4], [ix - 12, iy + 18], [ix, iy + 22], [ix + 14, iy + 17], [ix + 21, iy + 3], [ix + 10, iy + 9], [ix - 9, iy + 10]]), '#a8dc55');
		for (let i = 0; i < 26; i++) {
			const a = (i / 26) * Math.PI * 2;
			const r0 = 13;
			const r1 = 19 + rand(i) * 4.5;
			e += `<line x1="${ix + Math.cos(a) * r0}" y1="${iy + Math.sin(a) * r0}" x2="${ix + Math.cos(a) * r1}" y2="${iy + Math.sin(a) * r1}" stroke="${i % 2 ? '#1d5a2a' : '#d5f58c'}" stroke-width=".9"/>`;
		}
		e += circ(ix, iy, 12.5, '#0a0508');
		if (ball > 0) e += g(`translate(${ix} ${iy})`, miniBall(t), `opacity="${ball}"`);
		// Lidschatten auf dem Augapfel
		e += path(sp([[-60, -40, 1], [-52, 14, 1], ...up(o, 9), [62, -8, 1], [62, -60, 1]]), '#2a0d1e', 'opacity=".42"');
		e += circ(ix - 9, iy - 10, 6.2, '#fff');
		e += circ(ix + 9, iy + 9, 3, '#fff', 'opacity=".9"');
		s += `<g clip-path="url(#${id})">${e}</g>`;
	}
	// Wimpernkranz oben mit Cat-Eye-Schwung
	const lash = up(o);
	s += path(sp([[-56, 17, 1], ...lash.map(([x, y]): P => [x, y - 1]), [56, lerp(-10, -20, o)], [96, -50, 1], [62, lerp(-16, -36, o)], [42, lash[3][1] - 11], [20, lash[2][1] - 11], [-10, lash[1][1] - 8], [-36, lash[0][1] - 4]]), '#120409');
	for (let i = 0; i < 9; i++) {
		const q = i / 8;
		const bx = lerp(4, 56, q);
		const by = lerp(lash[2][1] - 4, lerp(-10, -26, o), q) - (i === 0 ? -1 : 2);
		const len = lerp(11, 33, q) * (i % 2 ? 0.8 : 1);
		const up1 = lerp(12, -22, o);
		s += path(sp([[bx - 2.5, by + 2, 1], [bx + len * 0.35, by + up1 * 0.35], [bx + len * 0.75, by + up1 * lerp(1.1, 0.75, q), 1], [bx + len * 0.45, by + up1 * 0.25 + 4], [bx + 3.5, by + 3, 1]]), '#120409');
	}
	// unterer Lidstrich
	s += path(sp([[58, -18, 1], [42, 0], [20, 14], [-8, 19], [-18, 19.5, 1], [18, 19], [46, 6]]), '#2a0a16');
	for (let i = 0; i < 3; i++) s += line(`M${22 + i * 10} ${15 - i * 6}q4 4 ${8 + i * 2} ${7 - i}`, '#2a0a16', 1.8);
	return s;
};

/** kleine Discokugel als Reflex in der Pupille; erscheint nur in der Makroaufnahme groß */
const miniBall = (t: number) => {
	const R0 = 11.4;
	const n = 15;
	let s = circ(0, 0, R0, '#1b0f2e');
	const step = Math.floor(t * 3);
	const frac = t * 3 - step;
	for (let i = 0; i < n; i++) {
		const y0 = -Math.cos((i / n) * Math.PI) * R0;
		const y1 = -Math.cos(((i + 1) / n) * Math.PI) * R0;
		const R = Math.sin(((i + 0.5) / n) * Math.PI) * R0;
		for (let j = 0; j <= n; j++) {
			const a = (k: number) => clamp(-Math.PI / 2 + ((k + frac - 1) / n) * Math.PI, -Math.PI / 2, Math.PI / 2);
			const x0 = Math.sin(a(j)) * R;
			const x1 = Math.sin(a(j + 1)) * R;
			const c = ['#fff', '#ff7cc0', '#8d86b8', '#f4eaff', '#5a4a8c', '#ffd0ea', '#c3c1e2', '#b9b4dd', '#e8e4fb'][Math.floor(rand(i * 13.7 + (j - step) * 3.1 + 900) * 9)];
			if (x1 - x0 > 0.16) s += `<rect x="${x0 + 0.07}" y="${y0 + 0.07}" width="${x1 - x0 - 0.14}" height="${y1 - y0 - 0.14}" fill="${c}"/>`;
		}
	}
	return s + star(-4, -4.6, 5.4) + star(4.6, 3.4, 2.8);
};

const mouth = (sm: number) => {
	const w = lerp(43, 56, sm);
	const cy = lerp(3, -7, sm);
	const open = lerp(2.5, 15, sm);
	let s = '';
	const up: P[] = [[-w, cy, 1], [-24, -11], [-9, -18], [0, -14], [9, -18], [25, -11], [w, cy, 1]];
	const midU: P[] = [[24, lerp(1, -1, sm)], [8, 3], [0, 2], [-8, 3], [-24, lerp(1, -1, sm)]];
	const midL: P[] = [[24, open], [0, open + 5], [-24, open]];
	s += path(sp([[-w + 5, cy, 1], ...midU.slice().reverse(), [w - 5, cy, 1], ...midL]), '#5b1226');
	if (sm > 0.25) s += path(sp([[-w + 12, cy + 2, 1], ...midU.slice().reverse(), [w - 12, cy + 2, 1], [22, open * 0.62], [0, open * 0.72 + 2], [-22, open * 0.62]]), '#fffaf6');
	s += path(sp([...up, ...midU]), '#d6457c');
	s += path(sp([[-w, cy, 1], ...midL.slice().reverse(), [w, cy, 1], [32, 18 + open * 0.7], [12, 28 + open * 0.8], [-12, 28 + open * 0.8], [-32, 18 + open * 0.7]]), '#ff7fae');
	s += path(sp([[-26, 17 + open * 0.75], [0, 26 + open * 0.8], [27, 16 + open * 0.75], [14, 27 + open * 0.8], [-13, 27.5 + open * 0.8]]), '#cf4579');
	s += path(sp([[-22, 7 + open], [-8, 10 + open], [8, 9 + open], [-4, 15 + open], [-18, 13 + open]]), '#fff', 'opacity=".95"');
	s += circ(16, 10 + open, 3, '#fff');
	s += path(sp([[-20, -9], [-9, -14], [-2, -10], [-10, -8]]), '#ffc3da', 'opacity=".9"');
	s += line(`M${-w - 3} ${cy - 2}q4 3 8 2M${w + 3} ${cy - 2}q-4 3 -8 2`, C.line, 2.6);
	s += line(`M-13 ${43 + open * 0.8}q13 6 26 0`, C.skinS, 4);
	return s;
};

export const faceShape = (tu: number): P[] => [
	[-150 + tu * 6, -150], [-166 + tu * 10, -50], [-158 + tu * 14, 30], [-134 + tu * 16, 98], [-84 + tu * 12, 168], [-32 + tu * 8, 218], [0 + tu * 6, 228],
	[32 + tu * 8, 218], [84 + tu * 12, 168], [134 + tu * 12, 98], [158 + tu * 8, 30], [166 + tu * 6, -50], [150, -140], [80, -216], [-80, -216],
];

export const face = (id: string, f: Face, t: number) => {
	const tu = f.turn; // -1 .. 1
	const fs = faceShape(tu * 1.2);
	const sx = tu * 20;
	let s = path(sp(fs), C.skin, `stroke="${C.line}" stroke-width="5"`);
	s += `<clipPath id="${id}f"><path d="${sp(fs)}"/></clipPath>`;
	let c = '';
	// harte Schatten: rechte Gesichtsseite, unter den Haaren, Kinn
	c += path(sp([[190, -300, 1], [150, -120], [128 + sx, -20], [126 + sx, 40], [104 + sx, 104], [66 + sx, 160], [18 + sx, 206], [0, 240, 1], [200, 240, 1]]), C.skinS);
	c += path(sp([[-200, -300, 1], [200, -300, 1], [180, 40, 1], [150, -60], [96, -150], [36, -214], [10, -190], [-60, -110], [-120, -10], [-140, 90], [-180, 120, 1]]), C.skinS);
	c += path(sp([[-104 + sx, 66], [-70 + sx, 52], [-46 + sx, 66], [-66 + sx, 90], [-96 + sx, 92]]), '#ee9a83', 'opacity=".28"');
	c += path(sp([[-112 + sx, 44], [-86 + sx, 34], [-60 + sx, 44], [-88 + sx, 50]]), C.skinL);
	c += path(sp([[66 + sx, 40], [88 + sx, 32], [104 + sx, 40], [86 + sx, 48]]), C.skinL, 'opacity=".85"');
	c += path(sp([[-10 + sx, 190], [4 + sx, 184], [16 + sx, 190], [4 + sx, 198]]), C.skinL);
	s += `<g clip-path="url(#${id}f)">${c}</g>`;
	// Nase
	const nx = tu * 30;
	s += path(sp([[8 + nx * 0.6, -14, 1], [15 + nx * 0.8, 30], [17 + nx, 66], [28 + nx, 82], [20 + nx, 92], [6 + nx, 88], [12 + nx, 74], [9 + nx * 0.8, 30]]), C.skinS);
	s += path(sp([[-2 + nx * 0.7, -4, 1], [3 + nx, 40], [4 + nx, 66], [-3 + nx, 68], [-3 + nx, 38]]), C.skinL);
	s += path(sp([[-18 + nx, 88, 1], [-9 + nx, 85], [-3 + nx, 91, 1], [-10 + nx, 91]]), C.line);
	s += path(sp([[20 + nx, 88, 1], [12 + nx, 85], [6 + nx, 91, 1], [13 + nx, 91]]), C.line);
	s += line(`M${-24 + nx} 82q-3 -8 3 -13`, C.skinD, 3);
	// Augen
	s += g(`translate(${-77 + tu * 20} 0) scale(${-1.12 * (1 + tu * 0.05)} 1.12)`, eye(id + 'l', f.eyeL, -f.lookX, f.lookY, 0, t));
	s += g(`translate(${77 + tu * 20} 0) scale(${1.12 * (1 - tu * 0.05)} 1.12)`, eye(id + 'r', f.eyeR, f.lookX, f.lookY, f.ball ?? 0, t));
	// Brauen
	const brow = (o: number) => path(sp([[-52, -36 - o, 1], [-34, -51 - o], [-10, -63 - o], [32, -77 - o], [84, -62 - o, 1], [34, -69 - o], [-6, -54 - o], [-36, -40 - o]]), '#2c1210');
	s += g(`translate(${-77 + tu * 20} -8) scale(-1 1)`, brow((f.eyeL - 1) * 8));
	s += g(`translate(${77 + tu * 20} -8)`, brow((f.eyeR - 1) * 8));
	s += g(`translate(${tu * 26} 139)`, mouth(f.smile));
	// Schönheitsfleck
	s += circ(-66 + tu * 24, 118, 3.4, C.line);
	return s;
};

/** eine Haarsträhne mit Schatten und Glanz */
export const lock = (pts: V[], w: number[], col: string, sh: Sway, seed: number, o: {gloss?: number; dark?: string; hi?: string; line?: string; u?: number} = {}) => {
	const n = pts.length - 1;
	const q = pts.map(([x, y], i): V => {
		const d = sh(i / n, seed);
		return [x + d[0], y + d[1]];
	});
	const b = tube(q, w, true);
	let s = path(b.fill, col, `stroke="${o.line ?? '#120605'}" stroke-width="3.5"`);
	if (o.dark) s += path(b.strip(0.25, 0.95, 0.04, 0.96), o.dark);
	if (o.hi) {
		const u = o.u ?? 0.4;
		s += path(b.strip(-0.7, -0.25, u - 0.22, u + 0.3), o.hi);
		if (o.gloss) s += path(b.strip(-0.56, -0.36, u - 0.1, u + 0.14), C.hairG, `opacity="${o.gloss}"`);
	}
	return s;
};

// Haarmasse hinter Kopf und Schultern
export const backHair = (sh: Sway) => {
	let s = '';
	const base: P[] = [[-180, -100], [-190, 60], [-214, 300], [-250, 560], [-214, 800], [-60, 700], [60, 700], [214, 800], [250, 560], [214, 300], [190, 60], [180, -100], [110, -240], [-110, -240]].map(([x, y]) => {
		const d = sh(clamp((y + 130) / 1000), 1);
		return [x + d[0], y + d[1]] as P;
	});
	s += path(sp(base), '#170a09', 'stroke="#120605" stroke-width="4"');
	const N = 15;
	for (let k = 0; k < N; k++) {
		const i = k % 2 ? Math.floor(k / 2) : N - 1 - Math.floor(k / 2);
		const q = (i / (N - 1)) * 2 - 1;
		const a = Math.abs(q);
		const len = 780 + rand(i + 3) * 210 - a * 70;
		const x0 = q * 176;
		const out = q * (120 + rand(i) * 70);
		s += lock(
			[[x0 * 0.82, -150 + a * 70], [x0 * 0.98 + out * 0.08, 130], [x0 * 1.12 + out * 0.42, 370], [x0 * 1.3 + out * 0.5, 610], [x0 * 1.0 + out * 1.3, len]],
			[34, 50, 52, 38, 0], i % 3 ? '#24110f' : '#341914', sh, i, {hi: i % 2 ? '#4f281e' : undefined, gloss: 0, u: 0.5},
		);
	}
	return s;
};

const PART: V = [34, -286];
const HY = 0.86; // flacht den Oberkopf ab
const fl = <T extends V | P>(pts: T[]): T[] => pts.map((p) => [p[0], p[1] < 0 ? p[1] * HY : p[1], ...p.slice(2)] as unknown as T);

// Oberkopf mit Scheitel, seitlicher Pony, Vorderlängen und pinke Strähne
export const frontHair = (id: string, sh: Sway, o: {long?: boolean} = {}) => {
	let s = '';
	const cap = sp(fl<P>([[PART[0], -312], [-60, -314], [-140, -276], [-192, -170], [-206, -20], [-200, 130], [-176, 190], [-172, 90], [-168, 0], [-146, -70], [-84, -140], [-10, -196], [44, -216, 1], [92, -176], [142, -96], [166, 0], [170, 100], [178, 180], [204, 130], [208, -20], [196, -160], [150, -262], [96, -302]]));
	const L = (p: V[], w: number[], col: string, seed: number, q: Parameters<typeof lock>[5]) => lock(fl<V>(p), w, col, sh, seed, q);
	const k = o.long === false ? 0.8 : 1;
	s += L([[80, -250], [176, -130], [198, 60], [206, 260], [226, 470], [256, 690 * k], [226, 900 * k]], [14, 32, 36, 42, 46, 36, 0], C.hair, 21, {dark: '#160908', hi: C.hairM, u: 0.55, gloss: 0});
	s += L([[90, -230], [170, -90], [184, 70], [184, 240], [198, 420], [210, 610 * k], [180, 790 * k]], [10, 28, 26, 30, 34, 26, 0], '#321813', 22, {hi: C.hairL, gloss: 0.8, u: 0.52});
	s += L([[-60, -250], [-176, -120], [-200, 80], [-206, 280], [-226, 480], [-250, 700 * k], [-216, 930 * k]], [14, 32, 36, 42, 46, 36, 0], C.hair, 23, {dark: '#160908', hi: C.hairM, u: 0.55, gloss: 0});
	s += path(cap, C.hair, 'stroke="#120605" stroke-width="5" stroke-linejoin="round"');
	s += `<clipPath id="${id}cap"><path d="${cap}"/></clipPath>`;
	let c = '';
	// Glanzband: Strähnen laufen vom Scheitel über die Rundung nach unten
	const sideHair = (O: V[], I: V[], n: number, sd: number) => {
		for (let i = 0; i < n; i++) {
			const q = (i + 0.5) / n;
			const pts = O.map((p, j): V => [lerp(p[0], I[j][0], q), lerp(p[1], I[j][1], q)]);
			const b = tube(fl<V>(pts), [2, 9, 12, 12, 11, 10], true);
			const j0 = (rand(i + sd) - 0.5) * 0.12;
			const flip = sd > 20 ? 1 : -1;
			c += path(b.strip(-1, 1, 0.24 + j0, 0.86 + j0), C.hairM);
			c += path(b.strip(-0.7, 0.55, 0.36 + j0, 0.7 + j0 * 0.5), C.hairL);
			if (i % 2 === 0 || rand(i * 3 + sd) > 0.6) c += path(b.strip(-0.35 * flip - 0.3, -0.35 * flip + 0.35, 0.44 + j0, 0.6 + j0 * 0.5), C.hairG);
			c += line(sp(fl<P>(pts.map((p): P => [p[0] + 7, p[1]])), false), '#120605', 1.6, 'opacity=".7"');
		}
	};
	sideHair([[34, -306], [-70, -310], [-146, -268], [-190, -165], [-202, -20], [-196, 130]], [[34, -262], [-30, -212], [-100, -140], [-150, -60], [-172, 40], [-176, 140]], 7, 3);
	sideHair([[40, -306], [100, -300], [156, -254], [194, -155], [204, -20], [200, 130]], [[44, -250], [84, -206], [126, -140], [156, -60], [172, 40], [178, 140]], 4, 30);
	s += `<g clip-path="url(#${id}cap)">${c}</g>`;
	s += line(`M${PART[0]} ${-296 * HY}Q40 ${-256 * HY} 44 ${-222 * HY}`, '#0c0403', 4);
	// langer Seitenpony
	s += L([[42, -262], [-30, -196], [-112, -118], [-166, -10], [-182, 140], [-168, 290], [-182, 440], [-170, 600]], [6, 36, 40, 28, 22, 24, 20, 0], C.hair, 25, {dark: '#160908', hi: C.hairL, gloss: 0.95, u: 0.32});
	s += L([[46, -250], [104, -194], [154, -96], [174, 24], [180, 160], [166, 300], [180, 440]], [4, 22, 20, 17, 16, 14, 0], C.hair, 26, {hi: C.hairL, gloss: 0.9, u: 0.34});
	// Pinke Strähne
	s += L([[30, -272], [-56, -214], [-138, -124], [-188, -4], [-202, 150], [-186, 320], [-210, 500], [-200, 690]], [2, 15, 22, 24, 23, 22, 17, 0], C.pink, 27, {dark: C.pinkD, hi: C.pinkL, gloss: 0, u: 0.32, line: '#5c0b36'});
	return s;
};

/** Kreole mit Glanz */
export const hoop = (x: number, y: number, sw: number, col = '#f3c04b') =>
	g(`translate(${x} ${y}) rotate(${sw})`, `<ellipse cx="0" cy="44" rx="34" ry="44" fill="none" stroke="#5b2f08" stroke-width="13"/><ellipse cx="0" cy="44" rx="34" ry="44" fill="none" stroke="${col}" stroke-width="8"/><path d="M-30 30A34 44 0 0 1 -8 2" fill="none" stroke="#fff6cf" stroke-width="4" stroke-linecap="round"/>` + star(24, 74, 16));

/** Miruki-Kopfhörer: pinke Hüllen mit Strass-Herz */
export const headphones = (tu: number) => {
	let s = '';
	const arc = Array.from({length: 11}, (_, i): V => {
		const a = lerp(-1.62, 1.62, i / 10);
		return [Math.sin(a) * 203, -150 - Math.cos(a) * 208];
	});
	const band = tube([[-200, -30], ...arc, [200, -30]], Array(13).fill(17));
	s += path(band.fill, '#f7f1fb', 'stroke="#35150f" stroke-width="5"') + path(band.strip(-0.1, 1, 0.55, 0.98), '#b9aac9') + path(band.strip(0.1, 1, 0.02, 0.5), '#d9cfe6') + path(band.strip(-0.85, -0.35, 0.1, 0.6), '#fff');
	for (let i = 0; i < 17; i++) {
		const a = lerp(-1.25, 1.25, i / 16);
		s += circ(Math.sin(a) * 203, -150 - Math.cos(a) * 208, 6.5, i % 2 ? '#ff9ccb' : '#fff', 'stroke="#a8407a" stroke-width="2"');
	}
	const cup = (sd: number) => {
		const x = sd * 202 + tu * 8;
		let c = `<rect x="-26" y="-104" width="42" height="170" rx="20" fill="#241019" stroke="#120605" stroke-width="4"/>`;
		c += `<ellipse cx="-34" cy="-18" rx="40" ry="92" fill="${C.pink}" stroke="#5c0b36" stroke-width="5"/>`;
		c += path(sp([[-20, -100], [2, -60], [4, -10], [-6, 44], [-30, 72], [-8, 30], [-10, -40]]), C.pinkD);
		c += path(sp([[-58, -60], [-44, -92], [-32, -96], [-48, -56], [-54, -10]]), '#ffd9ec');
		c += g('translate(-38 -16) scale(.42 .55)', path(heart, '#fff', 'stroke="#c0397d" stroke-width="7"') + path(heart, '#ffe1f0', 'transform="scale(.6)"'));
		for (let i = 0; i < 12; i++) {
			const a = (i / 12) * Math.PI * 2;
			c += circ(-36 + Math.cos(a) * 29, -18 + Math.sin(a) * 74, 4.6, '#fff', 'stroke="#d86aa5" stroke-width="1.6"');
		}
		return g(`translate(${x} 10) scale(${-sd} 1) translate(18 0)`, c);
	};
	return g('translate(0 -8) scale(1 .8)', s) + cup(-1) + cup(1);
};

export {smooth};
