import React from 'react';
import { Composition } from 'remotion';
import {
  FPS,
  TOTAL_FRAMES,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from '../audio/voiceover';
import { TrillionDollarComposition } from './TrillionDollarComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="TrillionDollarMorning"
      component={TrillionDollarComposition}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
  );
};
