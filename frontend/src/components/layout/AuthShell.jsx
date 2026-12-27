import { Paddle } from '../ui/Paddle';
import { Wordmark } from './Wordmark';

/** Sign in, join and the staff door: one statement, one form. */
export const AuthShell = ({ statement, note, footnote, children }) => (
  <div className="grid min-h-dvh lg:grid-cols-2">
    <div className="on-baize relative hidden flex-col justify-between overflow-hidden bg-baize p-10 text-white lg:flex xl:p-14">
      <Wordmark light className="self-start" />

      <div className="relative z-10 max-w-md">
        <p className="display text-5xl xl:text-6xl">{statement}</p>
        {note && <p className="mt-6 text-base leading-relaxed text-chalk">{note}</p>}
      </div>

      <p className="relative z-10 text-sm text-chalk">{footnote}</p>

      <div className="absolute -bottom-72 -right-16 rotate-12 [--color-wall-3:var(--color-baize-deep)]" aria-hidden="true">
        <Paddle className="h-[36rem]" />
      </div>
    </div>

    <div className="flex flex-col justify-center px-5 py-12 sm:px-10 lg:px-14 xl:px-20">
      <Wordmark className="mb-10 self-start lg:hidden" />
      <div className="w-full max-w-md">{children}</div>
    </div>
  </div>
);
