import React from 'react';

export type Outfit = {
	// Velours-Trainingsanzug
	suit: string;
	suitLight: string;
	trim: string;
	shoes: string;
	// Accessoires aus dem Miruki-Sortiment
	headphones: string | null;
	charm: string | null;
	hairClips: string | null;
};

const HAIR = '#6B3E26';
const HAIR_DARK = '#4E2A18';
const STREAK = '#FF5FA2';
const SKIN = '#FFE3D1';

// Mika: 2000er-Cartoonfigur, braune Haare mit pinker Strähne, Velours-Trainingsanzug.
// viewBox 400 x 760
export const Mika: React.FC<{outfit: Outfit; blink: number; id: string}> = ({
	outfit,
	blink,
	id,
}) => {
	const eyeRy = 30 * (1 - blink * 0.92);
	const velour = `velour-${id}`;
	return (
		<svg viewBox="0 0 400 760" width="100%" height="100%">
			<defs>
				<linearGradient id={velour} x1="0" y1="0" x2="1" y2="1">
					<stop offset="0" stopColor={outfit.suitLight} />
					<stop offset="0.45" stopColor={outfit.suit} />
					<stop offset="0.6" stopColor={outfit.suitLight} />
					<stop offset="1" stopColor={outfit.suit} />
				</linearGradient>
			</defs>
			{/* Haare hinten */}
			<path
				d="M92,175 Q90,55 200,55 Q310,55 308,175 L325,340 Q262,372 200,350 Q138,372 75,340 Z"
				fill={HAIR_DARK}
			/>
			<path d="M300,150 L322,338 Q308,348 292,350 Z" fill={STREAK} />
			{/* Beine / Hose mit Schlag */}
			<path
				d="M112,462 L288,462 L304,700 L214,700 L200,545 L186,700 L96,700 Z"
				fill={`url(#${velour})`}
			/>
			<path d="M128,470 L112,700" stroke={outfit.trim} strokeWidth={7} />
			<path d="M272,470 L288,700" stroke={outfit.trim} strokeWidth={7} />
			{/* Plateau-Sneaker */}
			<rect x={88} y={692} width={100} height={40} rx={18} fill={outfit.shoes} />
			<rect x={212} y={692} width={100} height={40} rx={18} fill={outfit.shoes} />
			<rect x={88} y={720} width={100} height={14} rx={7} fill="#ffffff" />
			<rect x={212} y={720} width={100} height={14} rx={7} fill="#ffffff" />
			{/* Arme */}
			<g transform="rotate(14 112 300)">
				<rect x={88} y={292} width={46} height={175} rx={23} fill={`url(#${velour})`} />
				<rect x={92} y={300} width={6} height={160} fill={outfit.trim} />
				<circle cx={111} cy={478} r={22} fill={SKIN} />
			</g>
			<g transform="rotate(-14 288 300)">
				<rect x={266} y={292} width={46} height={175} rx={23} fill={`url(#${velour})`} />
				<rect x={302} y={300} width={6} height={160} fill={outfit.trim} />
				<circle cx={289} cy={478} r={22} fill={SKIN} />
			</g>
			{/* Hals + Jacke */}
			<rect x={184} y={250} width={32} height={40} fill={SKIN} />
			<path
				d="M118,302 Q126,278 200,276 Q274,278 282,302 L296,472 Q200,490 104,472 Z"
				fill={`url(#${velour})`}
			/>
			<path d="M170,280 L200,318 L230,280" fill="none" stroke={outfit.trim} strokeWidth={8} strokeLinejoin="round" />
			<line x1={200} y1={318} x2={200} y2={478} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={4} />
			<circle cx={200} cy={340} r={6} fill="#E8E8F0" />
			<rect x={104} y={462} width={192} height={14} rx={7} fill={outfit.trim} />
			{/* Anhänger am Bund */}
			{outfit.charm ? (
				<g>
					<line x1={262} y1={476} x2={262} y2={512} stroke="#C9C9D6" strokeWidth={3} />
					<path
						d="M262,548 C230,525 238,502 262,516 C286,502 294,525 262,548 Z"
						fill={outfit.charm}
						stroke="#ffffff"
						strokeWidth={3}
					/>
					<circle cx={254} cy={521} r={4} fill="#ffffff" opacity={0.9} />
				</g>
			) : null}
			{/* Kopf */}
			<ellipse cx={200} cy={172} rx={96} ry={100} fill={SKIN} />
			{/* Augen */}
			{[156, 244].map((x) => (
				<g key={x}>
					<ellipse cx={x} cy={186} rx={23} ry={eyeRy} fill="#3A1D12" />
					{blink < 0.5 ? (
						<>
							<ellipse cx={x} cy={194} rx={16} ry={eyeRy * 0.55} fill="#8A4B2E" />
							<circle cx={x - 8} cy={176} r={8} fill="#ffffff" />
							<circle cx={x + 8} cy={200} r={4} fill="#ffffff" />
						</>
					) : null}
					<path
						d={`M${x - 28},${186 - eyeRy - 2} Q${x},${186 - eyeRy - 14} ${x + 28},${186 - eyeRy - 2}`}
						stroke="#3A1D12"
						strokeWidth={5}
						fill="none"
						strokeLinecap="round"
					/>
				</g>
			))}
			<ellipse cx={128} cy={226} rx={20} ry={11} fill="#FF8FB8" opacity={0.6} />
			<ellipse cx={272} cy={226} rx={20} ry={11} fill="#FF8FB8" opacity={0.6} />
			<path d="M186,232 Q200,246 214,232" stroke="#C2475F" strokeWidth={5} fill="none" strokeLinecap="round" />
			{/* Pony */}
			<path
				d="M100,175 Q98,62 200,62 Q302,62 300,175 Q282,118 246,128 Q224,98 200,126 Q172,98 150,132 Q118,120 100,175 Z"
				fill={HAIR}
			/>
			{/* pinke Strähne */}
			<path d="M136,74 Q114,112 118,160 Q130,130 150,132 Q146,98 166,68 Z" fill={STREAK} />
			<path d="M210,66 Q236,70 252,86" stroke="#9A5B3C" strokeWidth={6} fill="none" strokeLinecap="round" />
			{/* Haarspangen */}
			{outfit.hairClips ? (
				<g>
					<path d="M258,96 l14,-10 l4,16 Z M276,102 l14,-10 l4,16 Z" fill={outfit.hairClips} stroke="#ffffff" strokeWidth={2} />
					<path d="M262,112 l14,-10 l4,16 Z" fill={outfit.hairClips} stroke="#ffffff" strokeWidth={2} />
				</g>
			) : null}
			{/* Kopfhörer mit Hülle */}
			{outfit.headphones ? (
				<g>
					<path d="M98,160 Q100,40 200,38 Q300,40 302,160" fill="none" stroke="#F4F0FF" strokeWidth={16} strokeLinecap="round" />
					{[92, 308].map((x) => (
						<g key={x}>
							<rect x={x - 26} y={140} width={52} height={78} rx={24} fill={outfit.headphones!} stroke="#ffffff" strokeWidth={4} />
							<path
								d={`M${x},196 C${x - 16},184 ${x - 12},170 ${x},178 C${x + 12},170 ${x + 16},184 ${x},196 Z`}
								fill="#ffffff"
							/>
							<circle cx={x - 12} cy={152} r={4} fill="#ffffff" />
						</g>
					))}
				</g>
			) : null}
		</svg>
	);
};
