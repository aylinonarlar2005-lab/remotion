import {Composition} from 'remotion';
import {MirukiIntro, INTRO_DURATION, mirukiDefaults} from './MirukiIntro';
import {LOOP_DURATION, MirukiLoop, mirukiLoopDefaults} from './MirukiLoop';

export const RemotionRoot: React.FC = () => {
	return (
		<>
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
