import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import ConfettiCannon from 'react-native-confetti-cannon';

export type CelebrationHandle = {
  blast: () => void;
};

const Celebration = forwardRef<CelebrationHandle>((_props, ref) => {
  const [run, setRun] = useState(false);
  const shotKey = useRef(0);

  useImperativeHandle(ref, () => ({
    blast() {
      // toggle by changing the key so the cannon remounts for each shot
      shotKey.current += 1;
      setRun(true);
      // auto stop after a moment
      setTimeout(() => setRun(false), 1200);
    },
  }));

  if (!run) return null;

  return (
    <ConfettiCannon
      key={shotKey.current}
      count={60}
      origin={{ x: 0, y: 0 }}
      fadeOut
      autoStart
      explosionSpeed={450}
      fallSpeed={900}
    />
  );
});

export default Celebration;
