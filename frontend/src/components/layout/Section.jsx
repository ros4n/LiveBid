import { Link } from 'react-router-dom';

/** Page gutter. Every full-width surface uses this and nothing else. */
export const Container = ({ className = '', children }) => (
  <div className={`mx-auto w-full max-w-[1360px] px-5 md:px-10 ${className}`}>{children}</div>
);

export const PageTitle = ({ title, note, children, className = '' }) => (
  <Container className={`flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-8 pt-10 md:pb-10 md:pt-14 ${className}`}>
    <div>
      <h1 className="display text-4xl md:text-5xl">{title}</h1>
      {note && <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-2">{note}</p>}
    </div>
    {children}
  </Container>
);

export const SectionHead = ({ title, note, actionTo, actionLabel, className = '' }) => (
  <div className={`flex flex-wrap items-end justify-between gap-x-12 gap-y-4 ${className}`}>
    <div>
      <h2 className="display text-3xl md:text-4xl">{title}</h2>
      {note && <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-2">{note}</p>}
    </div>
    {actionTo && actionLabel && <Link to={actionTo} className="link text-[0.9375rem]">{actionLabel}</Link>}
  </div>
);
