import { useEffect, useRef, useState } from 'react';
import { remaining } from '../lib/format';

// Ticking remaining-time for a lot. Stops its own interval the moment the lot
// closes so finished rows aren't each burning a timer for the rest of the session.
export const useCountdown = (endValue, onEnd) => {
  const endTs = endValue ? new Date(endValue).getTime() : 0;
  const [time, setTime] = useState(() => remaining(endValue));
  const [trackedEnd, setTrackedEnd] = useState(endTs);
  if (trackedEnd !== endTs) {
    setTrackedEnd(endTs);
    setTime(remaining(endTs || null));
  }

  const onEndRef = useRef(onEnd);
  useEffect(() => { onEndRef.current = onEnd; }, [onEnd]);

  useEffect(() => {
    if (!endTs || remaining(endTs).ended) return undefined;

    const id = setInterval(() => {
      const next = remaining(endTs);
      setTime(next);
      if (next.ended) {
        clearInterval(id);
        onEndRef.current?.();
      }
    }, 1000);

    return () => clearInterval(id);
  }, [endTs]);

  return time;
};

// True once a lot is inside its final stretch — drives the urgent treatment on
// the countdown and bid console.
export const isClosingSoon = (time, thresholdMs = 60 * 60 * 1000) =>
  !time.ended && time.total > 0 && time.total <= thresholdMs;

/** Which of its three states a lot is in, from its own clock. */
export const useLotPhase = (lot) => {
  const upcoming = !useCountdown(lot.startTime).ended;
  const { ended } = useCountdown(lot.endTime);
  if (upcoming) return 'upcoming';
  return lot.isLive && !ended ? 'live' : 'closed';
};
