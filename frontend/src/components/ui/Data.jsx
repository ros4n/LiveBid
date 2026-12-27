import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { EASE } from '../../lib/motion';
import { pad2, saleDate } from '../../lib/format';
import { isClosingSoon, useCountdown, useLotPhase } from '../../hooks/useCountdown';

/**
 * A figure that counts to its new value instead of snapping, and flashes once
 * when it climbs — the core "something just happened" signal of the saleroom.
 */
export const Figure = ({ value, prefix = 'Rs ', precise = false, className = '', flash = true }) => {
  const reduce = useReducedMotion();
  const target = Number(value);
  const safe = Number.isFinite(target) ? target : 0;

  const motionValue = useMotionValue(safe);
  const first = useRef(true);
  const previous = useRef(safe);
  const [flashing, setFlashing] = useState(false);

  const text = useTransform(motionValue, (latest) =>
    `${prefix}${latest.toLocaleString('en-US', {
      minimumFractionDigits: precise ? 2 : 0,
      maximumFractionDigits: precise ? 2 : 0,
    })}`,
  );

  useEffect(() => {
    if (first.current || reduce) {
      motionValue.set(safe);
      previous.current = safe;
      first.current = false;
      return undefined;
    }

    const climbed = safe > previous.current;
    previous.current = safe;
    const controls = animate(motionValue, safe, { duration: 0.85, ease: EASE });

    let timer;
    if (climbed && flash) {
      setFlashing(true);
      timer = setTimeout(() => setFlashing(false), 900);
    }

    return () => {
      controls.stop();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safe, reduce, flash]);

  return (
    <motion.span className={`figure ${flashing ? 'flash-in' : ''} ${className}`}>
      {text}
    </motion.span>
  );
};

/** Open for bids right now. */
export const LiveTag = ({ label = 'Live', className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 text-sm font-medium text-baize ${className}`}>
    <span className="h-2 w-2 rounded-full bg-baize" aria-hidden="true" />
    {label}
  </span>
);

export const Tag = ({ children, className = '' }) => (
  <span className={`inline-flex items-center text-sm text-ink-3 ${className}`}>{children}</span>
);

export const LotStatus = ({ lot, className = '' }) => {
  const phase = useLotPhase(lot);
  if (phase === 'live') return <LiveTag className={className} />;
  return <Tag className={className}>{phase === 'upcoming' ? 'Upcoming' : 'Closed'}</Tag>;
};

/** The clock that matters for the lot's state, with the word that explains it. */
export const LotClock = ({ lot, className = '' }) => {
  const phase = useLotPhase(lot);
  if (phase === 'closed') {
    return <span className={`text-ink-3 ${className}`}>{saleDate(lot.endTime)}</span>;
  }
  return (
    <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap ${className}`}>
      <span className="text-ink-3">{phase === 'upcoming' ? 'Opens in' : 'Closes in'}</span>
      <Countdown end={phase === 'upcoming' ? lot.startTime : lot.endTime} calm={phase === 'upcoming'} />
    </span>
  );
};

const Cell = ({ value, unit, urgent }) => (
  <div>
    <span className={`display figure block text-3xl md:text-4xl ${urgent ? 'text-urgent' : 'text-ink'}`}>
      {pad2(value)}
    </span>
    <span className="label">{unit}</span>
  </div>
);

/**
 * `inline` for list rows, `panel` for the bid console. Both stop ticking the
 * moment the lot closes.
 */
export const Countdown = ({ end, variant = 'inline', onEnd, calm = false, className = '' }) => {
  const time = useCountdown(end, onEnd);
  const urgent = !calm && isClosingSoon(time);

  if (variant === 'panel') {
    if (time.ended) {
      return (
        <div className={`flex items-baseline gap-3 ${className}`}>
          <span className="display text-3xl text-ink-2">Closed</span>
        </div>
      );
    }
    return (
      <div className={`flex items-start gap-5 ${className}`}>
        {time.days > 0 && <Cell value={time.days} unit="Days" urgent={urgent} />}
        <Cell value={time.hours} unit="Hours" urgent={urgent} />
        <Cell value={time.minutes} unit="Min" urgent={urgent} />
        <Cell value={time.seconds} unit="Sec" urgent={urgent} />
      </div>
    );
  }

  if (time.ended) {
    return <span className={`figure text-ink-3 ${className}`}>Closed</span>;
  }

  return (
    <span className={`figure ${urgent ? 'font-medium text-urgent' : 'text-ink'} ${className}`}>
      {time.days > 0
        ? `${time.days}d ${pad2(time.hours)}h ${pad2(time.minutes)}m`
        : `${pad2(time.hours)}:${pad2(time.minutes)}:${pad2(time.seconds)}`}
    </span>
  );
};

export const Stat = ({ label, children, className = '' }) => (
  <div className={className}>
    <div className="display figure text-2xl md:text-3xl">{children}</div>
    <div className="label mt-1">{label}</div>
  </div>
);
