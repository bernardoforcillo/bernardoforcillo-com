import { FOCUS_RING } from '@monorepo/components';
import { Plane } from 'lucide-react';
import { useId, useRef, useState } from 'react';

// A straight-line estimate using the town-centre coordinates of Bernalda and Pisa.
// This is an illustration of the move, independent of the mode of travel.
const JOURNEY_PATH = 'M 7 37 Q 92 -22 177 37';

export function LocationJourney() {
  const animation = useRef<SVGAnimateMotionElement>(null);
  const descriptionId = useId();
  const [replayVisible, setReplayVisible] = useState(false);
  const play = () => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animation.current?.beginElement();
    }
  };

  return (
    <button
      type='button'
      className={`location-journey ${FOCUS_RING}`}
      data-replay-visible={replayVisible || undefined}
      aria-label='Play journey from Bernalda to Pisa'
      aria-describedby={descriptionId}
      onPointerEnter={play}
      onFocus={play}
      onClick={() => {
        setReplayVisible(true);
        play();
      }}
      onBlur={() => setReplayVisible(false)}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setReplayVisible(false);
      }}
    >
      <span className='journey-dot' aria-hidden='true' />
      <span className='font-medium'>Bernalda</span>
      <span className='journey-connector'>to</span>
      <span className='font-medium'>Pisa</span>
      <span className='journey-dot' aria-hidden='true' />
      <span id={descriptionId} className='sr-only'>
        Approximately 635 kilometres in a straight line, from Basilicata to
        Tuscany.
      </span>
      <span className='journey-distance' aria-hidden='true'>
        ≈ 635 km <span>straight line</span>
      </span>
      <svg
        className='journey-arc'
        viewBox='0 0 184 40'
        preserveAspectRatio='none'
        aria-hidden='true'
      >
        <path
          d={JOURNEY_PATH}
          className='journey-path'
          fill='none'
          vectorEffect='non-scaling-stroke'
        />
        <g className='journey-plane' data-testid='journey-plane'>
          <g transform='rotate(45)'>
            <Plane x={-8} y={-8} size={16} strokeWidth={2} />
          </g>
          <animateMotion
            ref={animation}
            path={JOURNEY_PATH}
            begin='indefinite'
            dur='1.4s'
            rotate='auto'
            fill='freeze'
          />
        </g>
      </svg>
    </button>
  );
}
