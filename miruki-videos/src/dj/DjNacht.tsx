import {AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {CUT, DJ_STYLE, djCam, djFlash, LENGTH, sceneDjBack, sceneDjFront, sceneDjMid, sceneEye, sceneLooks, scenePropBack, scenePropFront} from './scenes';

export const DJ_DURATION = LENGTH;

const Svg: React.FC<{markup: string}> = ({markup}) => (
	<svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', inset: 0}} dangerouslySetInnerHTML={{__html: markup}} />
);
const seq = (dir: string, f: number) => staticFile(`dj/${dir}/${String(f).padStart(3, '0')}.png`);

const Eye: React.FC = () => <Svg markup={sceneEye(useCurrentFrame())} />;
const Looks: React.FC = () => <Svg markup={sceneLooks(useCurrentFrame())} />;

const Prop: React.FC = () => {
	const f = useCurrentFrame();
	const push = interpolate(f, [0, 45], [1, 1.1], {easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill>
			<Svg markup={scenePropBack(f)} />
			<Img src={seq('case', Math.min(44, f))} style={{position: 'absolute', width: 1080, height: 1920, scale: String(push)}} />
			<Svg markup={scenePropFront(f)} />
		</AbsoluteFill>
	);
};

const Dj: React.FC = () => {
	const f = useCurrentFrame();
	const cam = djCam(f);
	const mid = sceneDjMid(f);
	// Kamera als eine SVG-Gruppe je Ebene, damit die Vektoren beim Zoom ins Auge scharf bleiben
	const zoomed = (s: string) => `<g transform="${cam.tr}">${s}</g>`;
	const img: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: cam.css};
	const props = cam.z < 12;
	return (
		<AbsoluteFill style={{backgroundColor: '#180733'}}>
			{props ? <Svg markup={zoomed(sceneDjBack(f))} /> : null}
			{props ? (
				<div style={img}>
					<Img src={seq('ball', f % 105)} style={{position: 'absolute', left: 540 - 540, top: 470 - 540, width: 1080, height: 1080}} />
				</div>
			) : null}
			<Svg markup={DJ_STYLE + zoomed(mid.back)} />
			{props ? (
				<div style={img}>
					<Img src={seq('deck', f % 105)} style={{position: 'absolute', left: -44, top: 1236, width: 1168}} />
				</div>
			) : null}
			{props ? <Svg markup={zoomed(mid.front + sceneDjFront(f))} /> : null}
			<Svg markup={djFlash(f)} />
		</AbsoluteFill>
	);
};

/** Miruki-Folge "DJ-Nacht": komplett gezeichnet (Vektor) plus Blender-Requisiten, 10-s-Loop ohne Text. */
export const DjNacht: React.FC = () => (
	<AbsoluteFill style={{backgroundColor: '#ff3f9c'}}>
		<Audio src={staticFile('miruki-dj-loop.wav')} />
		<Sequence durationInFrames={CUT.looks}><Eye /></Sequence>
		<Sequence from={CUT.looks} durationInFrames={CUT.prop - CUT.looks}><Looks /></Sequence>
		<Sequence from={CUT.prop} durationInFrames={CUT.dj - CUT.prop}><Prop /></Sequence>
		<Sequence from={CUT.dj} durationInFrames={LENGTH - CUT.dj}><Dj /></Sequence>
	</AbsoluteFill>
);
