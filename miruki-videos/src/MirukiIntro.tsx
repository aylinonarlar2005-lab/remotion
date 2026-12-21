import {loadFont} from '@remotion/google-fonts/Poppins';
import {
	AbsoluteFill,
	Easing,
	interpolate,
	Sequence,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';

const {fontFamily} = loadFont('normal', {weights: ['400', '600', '800']});

export type MirukiProps = {
	brand: string;
	tagline: string;
	points: string[];
	cta: string;
	url: string;
	primary: string;
	accent: string;
	background: string;
};

// Alle Texte und Farben hier anpassen (oder im Studio rechts unter "Props").
export const mirukiDefaults: MirukiProps = {
	brand: 'Miruki',
	tagline: 'Dein Slogan steht hier',
	points: ['Punkt Nummer eins', 'Punkt Nummer zwei', 'Punkt Nummer drei'],
	cta: 'Jetzt entdecken',
	url: '@miruki',
	primary: '#FF6FA8',
	accent: '#FFD166',
	background: '#1B1033',
};

const INTRO = 75;
const TAGLINE = 60;
const POINT = 45;
const OUTRO = 90;
export const INTRO_DURATION = INTRO + TAGLINE + POINT * 3 + OUTRO;

const Background: React.FC<MirukiProps> = ({primary, accent, background}) => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const size = Math.max(width, height);
	const blobs = [
		{color: primary, x: 0.2, y: 0.25, speed: 0.012, r: 0.55},
		{color: accent, x: 0.8, y: 0.7, speed: 0.009, r: 0.5},
		{color: primary, x: 0.7, y: 0.15, speed: 0.015, r: 0.35},
	];
	return (
		<AbsoluteFill style={{backgroundColor: background, overflow: 'hidden'}}>
			{blobs.map((b, i) => (
				<div
					key={i}
					style={{
						position: 'absolute',
						width: size * b.r,
						height: size * b.r,
						borderRadius: '50%',
						background: b.color,
						opacity: 0.35,
						filter: `blur(${size * 0.08}px)`,
						left: width * b.x + Math.sin(frame * b.speed + i) * width * 0.08,
						top: height * b.y + Math.cos(frame * b.speed + i) * height * 0.05,
						transform: 'translate(-50%, -50%)',
					}}
				/>
			))}
		</AbsoluteFill>
	);
};

const Logo: React.FC<MirukiProps> = ({brand, primary, accent}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const letters = brand.split('');
	const ring = spring({frame, fps, config: {damping: 14}});
	const exit = interpolate(frame, [INTRO - 12, INTRO], [1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	return (
		<AbsoluteFill
			style={{justifyContent: 'center', alignItems: 'center', opacity: exit}}
		>
			<div
				style={{
					position: 'absolute',
					width: width * 0.75,
					height: width * 0.75,
					borderRadius: '50%',
					border: `${width * 0.012}px solid ${accent}`,
					transform: `scale(${ring}) rotate(${frame * 1.5}deg)`,
					borderTopColor: primary,
				}}
			/>
			<div style={{display: 'flex'}}>
				{letters.map((l, i) => {
					const s = spring({frame: frame - 8 - i * 3, fps, config: {damping: 10}});
					return (
						<span
							key={i}
							style={{
								fontFamily,
								fontWeight: 800,
								fontSize: width * 0.19,
								color: 'white',
								display: 'inline-block',
								transform: `translateY(${(1 - s) * 120}px) scale(${s})`,
								opacity: s,
								textShadow: `0 10px 40px ${primary}`,
							}}
						>
							{l}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

const Tagline: React.FC<MirukiProps> = ({tagline, accent}) => {
	const frame = useCurrentFrame();
	const {width} = useVideoConfig();
	const words = tagline.split(' ');
	return (
		<AbsoluteFill
			style={{
				justifyContent: 'center',
				alignItems: 'center',
				padding: width * 0.08,
			}}
		>
			<div
				style={{
					fontFamily,
					fontWeight: 800,
					fontSize: width * 0.1,
					color: 'white',
					textAlign: 'center',
					lineHeight: 1.15,
				}}
			>
				{words.map((w, i) => {
					const o = interpolate(frame - i * 5, [0, 12], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
						easing: Easing.out(Easing.cubic),
					});
					return (
						<span
							key={i}
							style={{
								display: 'inline-block',
								marginRight: '0.25em',
								opacity: o,
								transform: `translateY(${(1 - o) * 40}px)`,
								color: i === words.length - 1 ? accent : 'white',
							}}
						>
							{w}
						</span>
					);
				})}
			</div>
		</AbsoluteFill>
	);
};

const Point: React.FC<{text: string; index: number} & MirukiProps> = ({
	text,
	index,
	primary,
	accent,
}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const enter = spring({frame, fps, config: {damping: 13}});
	const exit = interpolate(frame, [POINT - 8, POINT], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const fromLeft = index % 2 === 0 ? -1 : 1;
	return (
		<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
			<div
				style={{
					width: width * 0.84,
					padding: `${width * 0.06}px ${width * 0.06}px`,
					borderRadius: width * 0.05,
					background: 'rgba(255,255,255,0.1)',
					border: '2px solid rgba(255,255,255,0.25)',
					display: 'flex',
					alignItems: 'center',
					gap: width * 0.05,
					transform: `translateX(${(1 - enter) * fromLeft * width + exit * -fromLeft * width}px) rotate(${(1 - enter) * fromLeft * 8}deg)`,
				}}
			>
				<div
					style={{
						flexShrink: 0,
						width: width * 0.16,
						height: width * 0.16,
						borderRadius: '50%',
						background: `linear-gradient(135deg, ${primary}, ${accent})`,
						display: 'flex',
						justifyContent: 'center',
						alignItems: 'center',
						fontFamily,
						fontWeight: 800,
						fontSize: width * 0.08,
						color: 'white',
					}}
				>
					{index + 1}
				</div>
				<div
					style={{
						fontFamily,
						fontWeight: 600,
						fontSize: width * 0.065,
						color: 'white',
						lineHeight: 1.2,
					}}
				>
					{text}
				</div>
			</div>
		</AbsoluteFill>
	);
};

const Outro: React.FC<MirukiProps> = ({brand, cta, url, primary, accent}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const s = spring({frame, fps, config: {damping: 12}});
	const btn = spring({frame: frame - 15, fps, config: {damping: 9}});
	const pulse = 1 + Math.sin(frame / 6) * 0.03 * Math.min(1, frame / 30);
	const urlO = interpolate(frame, [30, 45], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	return (
		<AbsoluteFill
			style={{
				justifyContent: 'center',
				alignItems: 'center',
				flexDirection: 'column',
				gap: width * 0.06,
			}}
		>
			<div
				style={{
					fontFamily,
					fontWeight: 800,
					fontSize: width * 0.16,
					color: 'white',
					transform: `scale(${s})`,
				}}
			>
				{brand}
			</div>
			<div
				style={{
					fontFamily,
					fontWeight: 600,
					fontSize: width * 0.06,
					color: 'white',
					padding: `${width * 0.03}px ${width * 0.08}px`,
					borderRadius: 999,
					background: `linear-gradient(90deg, ${primary}, ${accent})`,
					transform: `scale(${btn * pulse})`,
					boxShadow: `0 20px 60px ${primary}88`,
				}}
			>
				{cta}
			</div>
			<div
				style={{
					fontFamily,
					fontWeight: 400,
					fontSize: width * 0.045,
					color: 'rgba(255,255,255,0.85)',
					opacity: urlO,
				}}
			>
				{url}
			</div>
		</AbsoluteFill>
	);
};

export const MirukiIntro: React.FC<MirukiProps> = (props) => {
	let t = 0;
	const at = (d: number) => {
		const from = t;
		t += d;
		return from;
	};
	return (
		<AbsoluteFill>
			<Background {...props} />
			<Sequence from={at(INTRO)} durationInFrames={INTRO} name="Logo">
				<Logo {...props} />
			</Sequence>
			<Sequence from={at(TAGLINE)} durationInFrames={TAGLINE} name="Slogan">
				<Tagline {...props} />
			</Sequence>
			{props.points.slice(0, 3).map((p, i) => (
				<Sequence
					key={i}
					from={at(POINT)}
					durationInFrames={POINT}
					name={`Punkt ${i + 1}`}
				>
					<Point {...props} text={p} index={i} />
				</Sequence>
			))}
			<Sequence from={at(OUTRO)} durationInFrames={OUTRO} name="Abschluss">
				<Outro {...props} />
			</Sequence>
		</AbsoluteFill>
	);
};
