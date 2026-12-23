// Kleine Vektor-Werkstatt: weiche Kurven, Gliedmaßen und Haarsträhnen als SVG-Strings.
export type P = [number, number, number?]; // dritter Wert 1 = Ecke
export type V = [number, number];

const r = (n: number) => Math.round(n * 10) / 10;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {
	const c = clamp(x);
	return c * c * (3 - 2 * c);
};
export const rand = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

/** Catmull-Rom-Kurve durch die Punkte, Ecken bleiben scharf. */
export const sp = (pts: P[], closed = true, k = 1): string => {
	const n = pts.length;
	const at = (i: number) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
	let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
	const segs = closed ? n : n - 1;
	for (let i = 0; i < segs; i++) {
		const p0 = at(i - 1);
		const p1 = at(i);
		const p2 = at(i + 1);
		const p3 = at(i + 2);
		const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
		const tan = (a: P, b: P, c: P): V => {
			if (b[2]) return [0, 0];
			const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
			const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
			const tx = (b[0] - a[0]) / l1 * l2 + (c[0] - b[0]) / l2 * l1;
			const ty = (b[1] - a[1]) / l1 * l2 + (c[1] - b[1]) / l2 * l1;
			const m = l1 + l2;
			return [tx / m, ty / m];
		};
		const t1 = tan(p0, p1, p2);
		const t2 = tan(p1, p2, p3);
		const h = (len / 3) * k;
		const c1: V = p1[2] ? mix([p1[0], p1[1]], [p2[0], p2[1]], 0.3) : [p1[0] + t1[0] * h, p1[1] + t1[1] * h];
		const c2: V = p2[2] ? mix([p2[0], p2[1]], [p1[0], p1[1]], 0.3) : [p2[0] - t2[0] * h, p2[1] - t2[1] * h];
		d += `C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
	}
	return closed ? d + 'Z' : d;
};

const cr = (a: number, b: number, c: number, d: number, t: number) =>
	0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

export type Tube = {
	fill: string;
	sides: string;
	at: (u: number, v: number) => V;
	/** spitz zulaufender Streifen auf der Form, v von -1 (links) bis 1 (rechts) */
	strip: (v0: number, v1: number, u0: number, u1: number) => string;
	/** Farbfläche von u0 bis u1 über die ganze Breite (Stiefel, Ärmelbund ...) */
	band: (u0: number, u1: number, grow?: number) => string;
	/** Schattenseite, folgt der Kontur */
	shade: (v0: number, side?: 1 | -1, u0?: number, u1?: number) => string;
};

/** Form mit Breitenprofil entlang einer Mittellinie. u läuft über die Punkte 0..1. */
export const tube = (pts: V[], w: number[], tip = false, grow = 0): Tube => {
	const n = pts.length - 1;
	const g = (i: number) => clamp(i, 0, n);
	const sample = (u: number): {p: V; w: number; nx: number; ny: number} => {
		const x = clamp(u) * n;
		const i = Math.min(n - 1, Math.floor(x));
		const t = x - i;
		const f = (k: 0 | 1, tt: number, ii: number) => cr(pts[g(ii - 1)][k], pts[ii][k], pts[g(ii + 1)][k], pts[g(ii + 2)][k], tt);
		const p: V = [f(0, t, i), f(1, t, i)];
		const e = 0.02;
		const ta = Math.max(0, t - e);
		const tb = Math.min(1, t + e);
		const dx = f(0, tb, i) - f(0, ta, i);
		const dy = f(1, tb, i) - f(1, ta, i);
		const l = Math.hypot(dx, dy) || 1;
		const ww = Math.max(0, cr(w[g(i - 1)], w[i], w[g(i + 1)], w[g(i + 2)], t)) + grow;
		// v=-1 liegt bei nach unten laufenden Formen links
		return {p, w: ww, nx: -dy / l, ny: dx / l};
	};
	const at = (u: number, v: number): V => {
		const s = sample(u);
		return [s.p[0] - s.nx * s.w * -v, s.p[1] - s.ny * s.w * -v].map((q) => q) as V;
	};
	const pt = (u: number, v: number): P => {
		const s = sample(u);
		// nx zeigt bei Laufrichtung "runter" nach links => v umdrehen
		return [s.p[0] - s.nx * s.w * v, s.p[1] - s.ny * s.w * v];
	};
	const N = Math.max(8, n * 5);
	const line = (v: number, a = 0, b = 1, m = N): P[] => Array.from({length: m + 1}, (_, i) => pt(lerp(a, b, i / m), v));
	const L = line(-1);
	const R = line(1).reverse();
	if (tip) R[0] = [R[0][0], R[0][1], 1];
	void at;
	return {
		fill: sp([...L, ...R]),
		sides: sp(L, false) + sp(R, false),
		at: (u, v) => {
			const q = pt(u, v);
			return [q[0], q[1]];
		},
		strip: (v0, v1, u0, u1) => {
			const m = 12;
			const mid = (v0 + v1) / 2;
			const half = (v1 - v0) / 2;
			const a: P[] = [];
			const b: P[] = [];
			for (let i = 0; i <= m; i++) {
				const q = i / m;
				const k = Math.pow(Math.sin(Math.PI * q), 0.6);
				const u = lerp(u0, u1, q);
				a.push(pt(u, mid - half * k));
				if (i > 0 && i < m) b.push(pt(u, mid + half * k));
			}
			a[0][2] = 1;
			a[m][2] = 1;
			return sp([...a, ...b.reverse()]);
		},
		band: (u0, u1, gr = 0) => {
			const k = 1 + gr;
			return sp([...line(-k, u0, u1, 10).map((p, i, z): P => (i === 0 || i === z.length - 1 ? [p[0], p[1], 1] : p)), ...line(k, u0, u1, 10).reverse().map((p, i, z): P => (i === 0 || i === z.length - 1 ? [p[0], p[1], 1] : p))]);
		},
		shade: (v0, side = 1, u0 = 0, u1 = 1) => {
			const m = 14;
			const inner = Array.from({length: m + 1}, (_, i): P => {
				const q = i / m;
				const k = Math.pow(Math.sin(Math.PI * clamp(q, 0.0, 1)), 0.5);
				return pt(lerp(u0, u1, q), lerp(1, v0, k) * side);
			});
			const outer = line(1.0 * side, u0, u1, m).reverse();
			return sp([...inner, ...outer]);
		},
	};
};

/** Zwei-Knochen-IK: gibt das Gelenk (Ellbogen/Knie) zurück. */
export const joint = (a: V, b: V, l1: number, l2: number, bend: 1 | -1): V => {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
	const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
	const an = Math.atan2(dy, dx) + Math.acos(c) * bend;
	return [a[0] + Math.cos(an) * l1, a[1] + Math.sin(an) * l1];
};

export const path = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d: string, stroke: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
export const g = (tr: string, inner: string, extra = '') => `<g transform="${tr}" ${extra}>${inner}</g>`;
export const circ = (x: number, y: number, rad: number, fill: string, extra = '') => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fill}" ${extra}/>`;

/** Vierzackiger Glanzstern */
export const star = (x: number, y: number, s: number, fill = '#fff', rot = 0) => {
	const k = s * 0.09;
	return `<path transform="translate(${r(x)} ${r(y)}) rotate(${r(rot)})" fill="${fill}" d="M0 ${-s}Q${k} ${-k} ${s * 0.72} 0Q${k} ${k} 0 ${s}Q${-k} ${k} ${-s * 0.72} 0Q${-k} ${-k} 0 ${-s}Z"/>`;
};
/** Fünfzackiger Stern */
export const star5 = (x: number, y: number, s: number, fill: string, rot = 0, extra = '') => {
	const p = Array.from({length: 10}, (_, i) => {
		const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
		const q = i % 2 ? s * 0.45 : s;
		return `${r(Math.cos(a) * q)},${r(Math.sin(a) * q)}`;
	}).join(' ');
	return `<polygon transform="translate(${r(x)} ${r(y)}) rotate(${r(rot)})" points="${p}" fill="${fill}" stroke-linejoin="round" ${extra}/>`;
};
export const heart = 'M0 -28C-18 -62 -70 -52 -66 -8C-63 26 -22 44 0 68C22 44 63 26 66 -8C70 -52 18 -62 0 -28Z';
