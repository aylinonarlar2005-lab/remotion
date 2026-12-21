import React from 'react';
import {AbsoluteFill, Audio, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Star} from './StyleLoop';

// Miruki Video 02 "Mika's Glow-Up" – siehe Skript in /mnt/project-files/miruki/video-02/skript.md
// Bilder: public/video-02/s1.jpg … s4.jpg (9:16). Musik: public/miruki-y2k-loop.wav (eigene Komposition, 96 BPM).
export const V2_DURATION = 300;
const FPS = 30;
const BEAT = (60 / 96) * FPS; // 18,75 Frames
const FLASHES = [150, 300, 0];

type Scene = {src: string; from: number; to: number; zoomFrom: number; zoomTo: number; originX: number; originY: number; spin: boolean};
const SCENES: Scene[] = [
	{src: 'video-02/s1.jpg', from: 0, to: 75, zoomFrom: 1.05, zoomTo: 1.18, originX: 0.45, originY: 0.35, spin: false},
	{src: 'video-02/s2.jpg', from: 75, to: 113, zoomFrom: 1.05, zoomTo: 1.3, originX: 0.4, originY: 0.25, spin: false},
	{src: 'video-02/s3.jpg', from: 113, to: 150, zoomFrom: 1.15, zoomTo: 1.6, originX: 0.5, originY: 0.35, spin: true},
	{src: 'video-02/s4.jpg', from: 150, to: 300, zoomFrom: 1.04, zoomTo: 1.16, originX: 0.55, originY: 0.25, spin: false},
];

const TAU = Math.PI * 2;
const rand = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const Video02: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const phase = (frame / V2_DURATION) * TAU;

	// Aufbau vor / Ausklingen nach jedem Blitz
	const build = Math.max(...FLASHES.map((f) => interpolate(frame, [f - 30, f], [0, 1], clamp) * (frame <= f ? 1 : 0)));
	const release = Math.max(...FLASHES.map((f) => interpolate(frame, [f, f + 18], [1, 0], clamp) * (frame >= f ? 1 : 0)));
	const flash = Math.max(build ** 5, release ** 3);
	const intensity = Math.max(build, release);

	// kleiner Puls auf jedem Kick
	const beatPos = (frame % BEAT) / BEAT;
	const pulse = Math.exp(-beatPos * 6) * 0.012;

	const scenes = SCENES.map((s, i) => {
		const p = (frame - s.from) / (s.to - s.from);
		const z = s.zoomFrom + (s.zoomTo - s.zoomFrom) * p + pulse + build * build * 0.25 + release * release * 0.15;
		const rot = s.spin ? p * p * 12 : (build - release) * 3;
		return (
			<Sequence key={i} from={s.from} durationInFrames={s.to - s.from} name={`Szene ${i + 1}`}>
				<AbsoluteFill>
					<Img
						src={staticFile(s.src)}
						style={{
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							transformOrigin: `${s.originX * 100}% ${s.originY * 100}%`,
							transform: `scale(${z}) rotate(${rot}deg)`,
							filter: `brightness(${1 + (build ** 2 + release ** 2) * 0.7}) saturate(${1 + build * 0.3})`,
						}}
					/>
				</AbsoluteFill>
				{/* Szene 2: Glanzstreifen über das Produkt */}
				{i === 1 ? (
					<AbsoluteFill
						style={{
							background: 'linear-gradient(115deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 60%)',
							transform: `translateX(${interpolate(frame - s.from, [6, 26], [-110, 110], clamp)}%)`,
							mixBlendMode: 'screen',
						}}
					/>
				) : null}
			</Sequence>
		);
	});

	const floating = Array.from({length: 30}, (_, i) => {
		const speed = 1 + Math.floor(rand(i + 50) * 2);
		const y = ((rand(i + 100) + (frame / V2_DURATION) * speed) % 1) * (height + 200) - 100;
		const tw = 0.5 + 0.5 * Math.sin(phase * (3 + (i % 4)) + i);
		return (
			<Star key={`f${i}`} x={rand(i) * width + Math.sin(phase * speed + i) * 30} y={height - y} size={14 + rand(i + 200) * 34} color={i % 3 === 0 ? '#FF8CC6' : '#FFFFFF'} opacity={0.25 + tw * 0.6} rot={(frame * 2 * speed) % 360} />
		);
	});

	const swirl =
		intensity > 0
			? Array.from({length: 34}, (_, i) => {
					const a = i / 34;
					const ang = a * TAU + frame * 0.18 + rand(i) * 0.6;
					const r = width * (0.18 + 0.4 * (1 - build) * a + release * 0.6 * a);
					const front = Math.sin(ang) > 0;
					return (
						<Star key={`s${i}`} x={width / 2 + Math.cos(ang) * r} y={height * 0.45 + Math.sin(ang) * r * 1.5} size={(front ? 70 : 40) * intensity + 8} color={i % 2 ? '#FFFFFF' : '#FF8CC6'} opacity={intensity * (front ? 1 : 0.6)} rot={ang * 57} />
					);
				})
			: null;

	const hearts =
		release > 0
			? Array.from({length: 14}, (_, i) => {
					const dist = (0.1 + 1 - release) * width * 0.6;
					const ang = (i / 14) * TAU + 0.2;
					return (
						<svg key={`h${i}`} viewBox="0 0 20 20" style={{position: 'absolute', left: width / 2 + Math.cos(ang) * dist - 36, top: height * 0.45 + Math.sin(ang) * dist * 1.3 - 36, width: 72, height: 72, opacity: release, filter: 'drop-shadow(0 0 12px #FF8CC6)'}}>
							<path d="M10,18 C0,11 2,3 10,7 C18,3 20,11 10,18 Z" fill={i % 2 ? '#FF8CC6' : '#FFD6EC'} />
						</svg>
					);
				})
			: null;

	return (
		<AbsoluteFill style={{backgroundColor: 'white', overflow: 'hidden'}}>
			{scenes}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0) 40%, #FF8CC6 140%)', opacity: 0.2 + 0.08 * Math.sin(phase * 6) + intensity * 0.35, mixBlendMode: 'screen'}} />
			{floating}
			{swirl}
			{hearts}
			<AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, white 0%, white ${30 + flash * 70}%, #FF8CC6 140%)`, opacity: flash}} />
			<Audio src={staticFile('miruki-y2k-loop.wav')} />
		</AbsoluteFill>
	);
};
