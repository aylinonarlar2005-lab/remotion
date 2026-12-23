import {Composition} from 'remotion';
import {DJ_DURATION, DjNacht} from './dj/DjNacht';
import {MirukiIntro, INTRO_DURATION, mirukiDefaults} from './MirukiIntro';
import {STYLE_LOOP_DURATION, StyleLoop, style2D} from './StyleLoop';
import {V2_DURATION, Video02} from './Video02';
import {LOOP_DURATION, MirukiLoop, mirukiLoopDefaults} from './MirukiLoop';

export const RemotionRoot: React.FC = () => {
	return (
		<>
			{/* Folge "DJ-Nacht": selbst gezeichnete Vektor-Mika + Blender-Requisiten */}
			<Composition id="MirukiDjNacht" component={DjNacht} durationInFrames={DJ_DURATION} fps={30} width={1080} height={1920} />
			{/* Video 02: Skript -> generierte Bilder -> Animation + eigene Musik */}
			<Composition id="MirukiVideo02" component={Video02} durationInFrames={V2_DURATION} fps={30} width={1080} height={1920} />
			{/* Haupt-Loop im 2D-Stil: Mika-Clips mit Glitzer-Verwandlung, nahtlos */}
			<Composition id="MirukiLoop2D" component={StyleLoop} durationInFrames={STYLE_LOOP_DURATION} fps={30} width={1080} height={1920} defaultProps={style2D} />
			{/* 10-Sekunden-Loop für Reels/TikTok: Mika-Verwandlung, kein Text */}
			<Composition
				id="MirukiOutfitLoop"
				component={MirukiLoop}
				durationInFrames={LOOP_DURATION}
				fps={30}
				width={1080}
				height={1920}
				defaultProps={mirukiLoopDefaults}
			/>
			{/* Erster Entwurf mit Text-Platzhaltern */}
			<Composition
				id="MirukiIntro"
				component={MirukiIntro}
				durationInFrames={INTRO_DURATION}
				fps={30}
				width={1080}
				height={1920}
				defaultProps={mirukiDefaults}
			/>
		</>
	);
};
