import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Mika, Outfit} from './Mika';

export type MirukiLoopProps = {
	outfits: Outfit[];
	bgTop: string;
	bgBottom: string;
	glow: string;
	sparkle: string;
};

export const LOOP_DURATION = 300; // 10 s bei 30 fps

export const mirukiLoopDefaults: MirukiLoopProps = {
	outfits: [
		{
			suit: '#F25C9C',
			suitLight: '#FF9CC6',
			trim: '#FFFFFF',
			shoes: '#FFD1E6',
			headphones: null,
			charm: null,
			hairClips: null,
		},
		{
			suit: '#9B7BFF',
			suitLight: '#CDBBFF',
			trim: '#FFE066',
			shoes: '#FFFFFF',
			headphones: '#FF6FB1',
			charm: '#FFE066',
			hairClips: '#7EE0FF',
		},
	],
	bgTop: '#FFC4E1',
	bgBottom: '#B9A4FF',
	glow: '#FF7EC8',
	sparkle: '#FFFFFF',
};

// Zwei Verwandlungen pro Loop; Outfit 0 läuft über den Loop-Punkt hinweg weiter.
const TRANSFORMS = [
	{start: 90, end: 135, from: 0, to: 1},
	{start: 225, end: 270, from: 1, to: 0},
];

const TAU = Math.PI * 2;

// 4-zackiger Glitzerstern
const Star: React.FC<{x: number; y: number; size: number; color: string; opacity: number; rot: number}> = ({
	x,
	y,
	size,
	color,
	opacity,
	rot,
}) => (
	<svg
		viewBox="-10 -10 20 20"
		style={{
			position: 'absolute',
			left: x - size / 2,
			top: y - size / 2,
			width: size,
			height: size,
			opacity,
			transform: `rotate(${rot}deg)`,
			filter: `drop-shadow(0 0 ${size * 0.25}px ${color})`,
		}}
	>
		<path d="M0,-10 Q1.2,-1.2 10,0 Q1.2,1.2 0,10 Q-1.2,1.2 -10,0 Q-1.2,-1.2 0,-10 Z" fill={color} />
	</svg>
);

// deterministische Pseudo-Zufallswerte
const rand = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

export const MirukiLoop: React.FC<MirukiLoopProps> = ({outfits, bgTop, bgBottom, glow, sparkle}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const phase = (frame / LOOP_DURATION) * TAU;

	// aktive Verwandlung
	const t = TRANSFORMS.find((tr) => frame >= tr.start && frame < tr.end);
	const progress = t ? (frame - t.start) / (t.end - t.start) : 0;
	const intensity = t ? Math.sin(progress * Math.PI) : 0;

	let outfitIndex = 0;
	for (const tr of TRANSFORMS) {
		if (frame >= tr.start + (tr.end - tr.start) / 2) outfitIndex = tr.to;
	}
	const outfit = outfits[outfitIndex % outfits.length];

	// Drehung: 2 volle Umdrehungen um die Y-Achse, beschleunigt in der Mitte
	const spin = t ? Math.cos(progress * progress * (3 - 2 * progress) * TAU * 2) : 1;
	const lift = intensity * 120;
	const bob = Math.sin(phase * 5) * 12;

	// Blinzeln zweimal pro Loop, außerhalb der Verwandlungen
	const blink = [45, 185].reduce((acc, b) => {
		const d = Math.abs(frame - b);
		return Math.max(acc, d < 4 ? 1 - d / 4 : 0);
	}, 0);

	const flash = t ? interpolate(progress, [0.38, 0.5, 0.65], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 0;

	const mikaH = height * 0.62;
	const mikaW = (mikaH * 400) / 760;
	const cx = width / 2;
	const cy = height * 0.56;

	// Hintergrund-Glitzer: periodisch über den Loop
	const bgStars = Array.from({length: 38}, (_, i) => {
		const baseX = rand(i) * width;
		const speed = 1 + Math.floor(rand(i + 50) * 3); // ganze Zahl => nahtlos
		const y = (((rand(i + 100) + frame / LOOP_DURATION * speed) % 1) * (height + 200)) - 100;
		const tw = 0.5 + 0.5 * Math.sin(phase * (2 + (i % 4)) + i);
		return (
			<Star
				key={i}
				x={baseX + Math.sin(phase * speed + i) * 30}
				y={height - y}
				size={20 + rand(i + 200) * 50}
				color={i % 3 === 0 ? glow : sparkle}
				opacity={0.35 + tw * 0.65}
				rot={(frame * 3 * speed) % 360}
			/>
		);
	});

	// Verwandlungs-Spirale aus Sternen
	const spiral = t
		? Array.from({length: 26}, (_, i) => {
				const a = i / 26;
				const ang = a * TAU * 2 + progress * TAU * 3;
				const r = mikaW * (0.45 + 0.25 * Math.sin(progress * Math.PI));
				const y = cy + mikaH * 0.5 - a * mikaH * 1.1 * Math.min(1, progress * 2.2) - lift;
				const front = Math.sin(ang) > 0;
				return (
					<Star
						key={i}
						x={cx + Math.cos(ang) * r}
						y={y}
						size={(front ? 50 : 30) * intensity + 10}
						color={i % 2 ? sparkle : glow}
						opacity={intensity * (front ? 1 : 0.6)}
						rot={ang * 57}
					/>
				);
			})
		: null;

	// Herzen-Burst direkt nach dem Blitz
	const burst = t && progress > 0.5
		? Array.from({length: 16}, (_, i) => {
				const p = (progress - 0.5) / 0.5;
				const ang = (i / 16) * TAU;
				const dist = p * width * 0.55;
				return (
					<svg
						key={i}
						viewBox="0 0 20 20"
						style={{
							position: 'absolute',
							left: cx + Math.cos(ang) * dist - 30,
							top: cy - mikaH * 0.25 + Math.sin(ang) * dist - 30 - lift,
							width: 60,
							height: 60,
							opacity: 1 - p,
							transform: `scale(${1 - p * 0.4})`,
						}}
					>
						<path d="M10,18 C0,11 2,3 10,7 C18,3 20,11 10,18 Z" fill={i % 2 ? glow : '#FFE066'} />
					</svg>
				);
			})
		: null;

	return (
		<AbsoluteFill style={{background: `linear-gradient(180deg, ${bgTop}, ${bgBottom})`, overflow: 'hidden'}}>
			{/* rotierende Strahlen */}
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${(frame / LOOP_DURATION) * 360}deg at 50% 45%, rgba(255,255,255,0.22) 0deg 9deg, rgba(255,255,255,0) 9deg 22.5deg)`,
				}}
			/>
			{/* weicher Glow hinter Mika */}
			<div
				style={{
					position: 'absolute',
					left: cx - width * 0.6,
					top: cy - width * 0.75 - lift,
					width: width * 1.2,
					height: width * 1.2,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${glow} 0%, rgba(255,255,255,0) 65%)`,
					opacity: 0.55 + 0.1 * Math.sin(phase * 4) + intensity * 0.4,
					transform: `scale(${1 + intensity * 0.35})`,
				}}
			/>
			{bgStars}
			{/* Bodenschatten */}
			<div
				style={{
					position: 'absolute',
					left: cx - mikaW * 0.45,
					top: cy + mikaH * 0.47,
					width: mikaW * 0.9,
					height: mikaW * 0.14,
					borderRadius: '50%',
					background: 'rgba(90,40,120,0.25)',
					transform: `scale(${1 - intensity * 0.4})`,
				}}
			/>
			{/* Mika */}
			<div
				style={{
					position: 'absolute',
					left: cx - mikaW / 2,
					top: cy - mikaH / 2 + bob - lift,
					width: mikaW,
					height: mikaH,
					transform: `scaleX(${Math.abs(spin) < 0.05 ? 0.05 : spin})`,
					filter: `drop-shadow(0 0 ${20 + intensity * 60}px ${glow}) brightness(${1 + intensity * 0.8})`,
				}}
			>
				<Mika outfit={outfit} blink={blink} id={`o${outfitIndex}`} />
			</div>
			{spiral}
			{burst}
			<AbsoluteFill style={{background: 'white', opacity: flash}} />
		</AbsoluteFill>
	);
};
