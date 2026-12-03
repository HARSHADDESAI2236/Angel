import React, { useMemo } from 'react';
import skyCloudsUrl from '../assets/sky-clouds.jpg';
import {
  CHAPTER_SKY_DIM,
  WORK_ITEMS,
  type ChapterId,
} from '../data/siteData';
import { createStormSkyPlates } from '../scene/textures';

interface BackgroundLayersProps {
  chapter: ChapterId;
  workIndex: number;
}

export const BackgroundLayers: React.FC<BackgroundLayersProps> = ({
  chapter,
  workIndex,
}) => {
  const plates = useMemo(() => createStormSkyPlates(), []);
  const nightOpacity = CHAPTER_SKY_DIM[chapter] ?? 0;
  const activeWork = WORK_ITEMS[workIndex] ?? WORK_ITEMS[0];

  return (
    <>
      {/* Layer 0: Uploaded sunlit celestial cloud sea backdrop + atmospheric drift */}
      <div className="sky-wrap" aria-hidden="true">
        <div
          className="sky-plate sky-a"
          style={{ backgroundImage: `url(${skyCloudsUrl})` }}
        />
        <div
          className="sky-plate sky-b"
          style={{ backgroundImage: `url(${plates.skyB})` }}
        />
        <div className="sky-glow" />
        <div className="sky-shade" />
        <div className="sky-night" style={{ opacity: nightOpacity }} />
      </div>

      {/* Layer 1: Monumental serif words positioned BEHIND the WebGL angel */}
      <div className="bg-word-layer" aria-hidden="true">
        {chapter === 'work' && (
          <div
            className={`bg-word-work ${
              activeWork.align === 'right' ? 'pos-left' : 'pos-right'
            }`}
          >
            <div className="display bg-word-text">{activeWork.bgWord}</div>
          </div>
        )}

        {chapter === 'contact' && (
          <div className="display bg-word-begin">BEGIN</div>
        )}

        {chapter === 'footer' && (
          <div className="display bg-word-footer">AUREOLE</div>
        )}
      </div>
    </>
  );
};
