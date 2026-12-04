import { useState } from 'react';
import { useReducedMotion } from '../useReducedMotion';
import { PressableScale } from '../PressableScale';

export const ToggleHarness = () => {
  const [reduced, setReduced] = useState(false);
  const prefersReduced = useReducedMotion();

  return (
    <div>
      <button type="button" onClick={() => setReduced(true)}>
        enable reduced motion
      </button>
      <PressableScale forceReducedMotion={reduced || prefersReduced}>target</PressableScale>
    </div>
  );
};
