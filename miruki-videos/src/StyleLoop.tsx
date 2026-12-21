import React from 'react';
import {
	AbsoluteFill,
	Img,
	interpolate,
	OffthreadVideo,
	Sequence,
	staticFile,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

export type Shot = {
	src: string; // Datei in public/
	kind: 'video' | 'image';
	startFromSeconds: number;
	// Ken-Burns-Fokus (0..1) für Standbilder und Videos
	focusX: number;
	focusY: number;
};

export type StyleLoopProps = {
	shots: [Shot, Shot];
	glow: string;
	sparkle: string;
	accent: string;
};

// 10 s bei 30 fps. Der Loop-Punkt liegt genau im weißen Verwandlungs-Blitz,
// deshalb ist der Übergang vom Ende zum Anfang unsichtbar.
export const STYLE_LOOP_DURATION = 300;
const HALF = STYLE_LOOP_DURATION / 2;
const TRANSFORM = 36; // Frames Aufbau vor dem Blitz
const RELEASE = 18; // Frames Ausklingen nach dem Blitz

const TAU = Math.PI * 2;
const rand = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

export const Star: React.FC<{x: number; y: number; size: number; color: string; opacity: number; rot: number}> = ({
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
			filter: `drop-shadow(0 0 ${size * 0.3}px ${color})`,
		}}
	>
		<path d="M0,-10 Q1.2,-1.2 10,0 Q1.2,1.2 0,10 Q-1.2,1.2 -10,0 Q-1.2,-1.2 0,-10 Z" fill={color} />
	</svg>
);

const ShotView: React.FC<{shot: Shot; local: number}> = ({shot, local}) => {
	// langsamer Zoom über die 5 Sekunden + starker Zoom in den Blitz hinein
	const build = interpolate(local, [HALF - TRANSFORM, HALF], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const release = interpolate(local, [0, RELEASE], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const scale = 1.04 + (local / HALF) * 0.08 + build * build * 0.35 + release * release * 0.2;
	const style: React.CSSProperties = {
		width: '100%',
		height: '100%',
		objectFit: 'cover',
		transformOrigin: `${shot.focusX * 100}% ${shot.focusY * 100}%`,
		transform: `scale(${scale}) rotate(${(build - release) * 4}deg)`,
		filter: `brightness(${1 + (build ** 2 + release ** 2) * 0.7}) saturate(${1 + build * 0.3})`,
	};
	return (
		<AbsoluteFill>
			{shot.kind === 'video' ? (
				<OffthreadVideo src={staticFile(shot.src)} muted startFrom={Math.round(shot.startFromSeconds * 30)} style={style} />
			) : (
				<Img src={staticFile(shot.src)} style={style} />
			)}
		</AbsoluteFill>
	);
};

export const StyleLoop: React.FC<StyleLoopProps> = ({shots, glow, sparkle, accent}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const phase = (frame / STYLE_LOOP_DURATION) * TAU;

	// Abstand zum nächsten Blitz (bei 0, 150, 300)
	const local = frame % HALF;
	const build = interpolate(local, [HALF - TRANSFORM, HALF], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const release = interpolate(local, [0, RELEASE], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const intensity = Math.max(build, release);
	const flash = Math.max(build ** 5, release ** 3);

	// Glitzer, der über den ganzen Loop nahtlos nach oben schwebt
	const floating = Array.from({length: 30}, (_, i) => {
		const speed = 1 + Math.floor(rand(i + 50) * 2);
		const y = ((rand(i + 100) + (frame / STYLE_LOOP_DURATION) * speed) % 1) * (height + 200) - 100;
		const tw = 0.5 + 0.5 * Math.sin(phase * (3 + (i % 4)) + i);
		return (
			<Star
				key={`f${i}`}
				x={rand(i) * width + Math.sin(phase * speed + i) * 30}
				y={height - y}
				size={14 + rand(i + 200) * 34}
				color={i % 3 === 0 ? glow : sparkle}
				opacity={0.25 + tw * 0.6}
				rot={(frame * 2 * speed) % 360}
			/>
		);
	});

	// Verwandlungs-Wirbel: Sterne kreisen um die Bildmitte und ziehen sich zusammen
	const swirl =
		intensity > 0
			? Array.from({length: 34}, (_, i) => {
					const a = i / 34;
					const ang = a * TAU + frame * 0.18 + rand(i) * 0.6;
					const r = width * (0.18 + 0.4 * (1 - build) * a + release * 0.6 * a);
					const front = Math.sin(ang) > 0;
					return (
						<Star
							key={`s${i}`}
							x={width / 2 + Math.cos(ang) * r}
							y={height * 0.45 + Math.sin(ang) * r * 1.5 - a * height * 0.2 * build}
							size={(front ? 70 : 40) * intensity + 8}
							color={i % 2 ? sparkle : i % 3 ? glow : accent}
							opacity={intensity * (front ? 1 : 0.6)}
							rot={ang * 57}
						/>
					);
				})
			: null;

	// Herzen fliegen nach dem Blitz nach außen
	const hearts =
		release > 0
			? Array.from({length: 14}, (_, i) => {
					const p = 1 - release;
					const ang = (i / 14) * TAU + 0.2;
					const dist = (0.1 + p) * width * 0.6;
					return (
						<svg
							key={`h${i}`}
							viewBox="0 0 20 20"
							style={{
								position: 'absolute',
								left: width / 2 + Math.cos(ang) * dist - 36,
								top: height * 0.45 + Math.sin(ang) * dist * 1.3 - 36,
								width: 72,
								height: 72,
								opacity: release,
								filter: `drop-shadow(0 0 12px ${glow})`,
							}}
						>
							<path d="M10,18 C0,11 2,3 10,7 C18,3 20,11 10,18 Z" fill={i % 2 ? glow : accent} />
						</svg>
					);
				})
			: null;

	return (
		<AbsoluteFill style={{backgroundColor: 'white', overflow: 'hidden'}}>
			<Sequence durationInFrames={HALF} name="Look A">
				<ShotView shot={shots[0]} local={frame} />
			</Sequence>
			<Sequence from={HALF} durationInFrames={HALF} name="Look B">
				<ShotView shot={shots[1]} local={frame - HALF} />
			</Sequence>
			{/* rosa Glow-Schleier, pulsiert leicht */}
			<AbsoluteFill
				style={{
					background: `radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0) 40%, ${glow} 140%)`,
					opacity: 0.2 + 0.08 * Math.sin(phase * 6) + intensity * 0.35,
					mixBlendMode: 'screen',
				}}
			/>
			{floating}
			{swirl}
			{hearts}
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at 50% 45%, white 0%, white ${30 + flash * 70}%, ${glow} 140%)`,
					opacity: flash,
				}}
			/>
		</AbsoluteFill>
	);
};

export const style2D: StyleLoopProps = {
	shots: [
		{src: 'refs/2d-vanity.mp4', kind: 'video', startFromSeconds: 0.5, focusX: 0.4, focusY: 0.35},
		{src: 'refs/2d-shibuya.mp4', kind: 'video', startFromSeconds: 0, focusX: 0.35, focusY: 0.3},
	],
	glow: '#FF8CC6',
	sparkle: '#FFFFFF',
	accent: '#FFD6EC',
};
