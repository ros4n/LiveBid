/**
 * A bidder, drawn as the paddle they would hold up in a saleroom. Holds an
 * initial or a paddle number. Decorative: the name is always beside it.
 */
export const Paddle = ({ children, tone = 'quiet', className = 'h-10' }) => {
  const tones = {
    quiet: ['var(--color-wall-3)', 'var(--color-ink)'],
    lead: ['var(--color-baize)', '#fff'],
    light: ['#fff', 'var(--color-baize)'],
  };
  const [fill, text] = tones[tone] ?? tones.quiet;
  const label = String(children ?? '');

  return (
    <svg viewBox="0 0 40 56" className={`w-auto shrink-0 ${className}`} aria-hidden="true">
      <path d="M16 36h8v16a4 4 0 0 1-8 0z" fill={fill} />
      <circle cx="20" cy="20" r="19" fill={fill} />
      <text
        x="20"
        y="20"
        dy="0.36em"
        textAnchor="middle"
        fill={text}
        fontFamily="var(--font-display)"
        fontWeight="600"
        fontSize={label.length > 3 ? 11 : label.length > 1 ? 15 : 19}
      >
        {label}
      </text>
    </svg>
  );
};
