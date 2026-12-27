import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { AuthContext } from '../context/AuthContext';
import { createAuction } from '../api/auth';
import { CATEGORIES, CATEGORY_OPTIONS } from '../lib/categories';
import { EASE } from '../lib/motion';
import { money, saleTime, suggestedIncrement } from '../lib/format';
import { Container, PageTitle } from '../components/layout/Section';
import { Paddle } from '../components/ui/Paddle';
import { Button, ActionLink } from '../components/ui/Button';
import { Field, ImageDrop, ImagePlaceholder, SelectField, TextArea } from '../components/ui/Form';
import { Notice } from '../components/ui/Feedback';
import { Countdown } from '../components/ui/Data';

const STEPS = [
  { id: 1, label: 'Item' },
  { id: 2, label: 'Photograph' },
  { id: 3, label: 'Opening price' },
  { id: 4, label: 'Schedule' },
  { id: 5, label: 'Review' },
];

const EMPTY = {
  title: '',
  description: '',
  category_id: '',
  starting_price: '',
  start_time: '',
  end_time: '',
  image: null,
};

/** Consignment, staged like a real listing flow instead of one long form. */
const Sell = () => {
  const { user } = useContext(AuthContext);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [published, setPublished] = useState(null);

  const stepBarRef = useRef(null);

  const preview = useMemo(() => (form.image ? URL.createObjectURL(form.image) : ''), [form.image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Each step starts at the top of its own panel rather than wherever the
  // previous, longer step left the scroll position.
  useEffect(() => {
    const bar = stepBarRef.current;
    if (!bar) return;
    const top = bar.getBoundingClientRect().top + window.scrollY - 64;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }, [step]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const problems = useMemo(() => {
    const list = {};
    if (step >= 1) {
      if (!form.title.trim()) list.title = 'Give the lot a title.';
      if (!form.description.trim()) list.description = 'Describe the item and its condition.';
      if (!form.category_id) list.category_id = 'Choose a department.';
    }
    if (step >= 3 && (!form.starting_price || Number(form.starting_price) <= 0)) {
      list.starting_price = 'Set an opening price above zero.';
    }
    if (step >= 4) {
      if (!form.end_time) list.end_time = 'Bidding needs a closing time.';
      else if (new Date(form.end_time).getTime() <= Date.now()) list.end_time = 'Closing time must be in the future.';
      else if (form.start_time && new Date(form.end_time) <= new Date(form.start_time)) {
        list.end_time = 'Bidding must close after it opens.';
      }
    }
    return list;
  }, [form, step]);

  const canAdvance = () => {
    if (step === 1) return !problems.title && !problems.description && !problems.category_id;
    if (step === 3) return !problems.starting_price;
    if (step === 4) return !problems.end_time;
    return true;
  };

  const next = () => { if (canAdvance()) setStep((s) => Math.min(5, s + 1)); };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const publish = async () => {
    setError('');
    if (!user?.id) {
      setError('Your session expired. Sign in again to publish.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('seller_id', String(user.id));
      payload.append('title', form.title.trim());
      payload.append('description', form.description.trim());
      payload.append('category_id', String(form.category_id));
      payload.append('starting_price', String(form.starting_price));
      if (form.start_time) payload.append('start_time', new Date(form.start_time).toISOString());
      if (form.end_time) payload.append('end_time', new Date(form.end_time).toISOString());
      if (form.image) payload.append('image', form.image);

      const res = await createAuction(payload);
      setPublished(res.data ?? {});
    } catch (err) {
      setError(err.response?.data?.error || 'The lot could not be published. Check the details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Published ──────────────────────────────────────────────────────── */

  if (published) {
    const newId = published.id ?? published.auction_id;
    return (
      <div className="pt-16">
        <Container className="flex min-h-[70dvh] flex-col items-center justify-center py-24 text-center">
          <Paddle tone="lead" className="h-24">{String(user.id).padStart(3, '0')}</Paddle>
          <h1 className="display mt-8 text-4xl md:text-5xl">Your lot is listed</h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-ink-2">
            {form.title} takes bids from {form.start_time ? saleTime(form.start_time) : 'now'} until {saleTime(form.end_time)}.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {newId ? (
              <ActionLink to={`/auctionPage/${newId}`} variant="primary" size="lg">View the lot</ActionLink>
            ) : (
              <ActionLink to="/dashboard?tab=selling" variant="primary" size="lg">View in account</ActionLink>
            )}
            <Button
              variant="ghost"
              size="lg"
              onClick={() => { setPublished(null); setForm(EMPTY); setStep(1); }}
            >
              List another
            </Button>
          </div>
        </Container>
      </div>
    );
  }

  /* ── Wizard ─────────────────────────────────────────────────────────── */

  return (
    <div className="pt-16">
      <PageTitle title="Sell a lot" note="Five short steps. Nothing is published until the last one." />

      {/* Step index doubles as progress and as navigation backwards. */}
      <div ref={stepBarRef} className="sticky top-16 z-30 border-y border-line bg-wall">
        <Container>
          <ol className="no-scrollbar flex items-center gap-7 overflow-x-auto">
            {STEPS.map((item) => {
              const state = item.id === step ? 'current' : item.id < step ? 'done' : 'todo';
              return (
                <li key={item.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => item.id < step && setStep(item.id)}
                    disabled={item.id > step}
                    aria-current={state === 'current' ? 'step' : undefined}
                    className="tab flex items-center gap-2 disabled:cursor-default disabled:text-ink-3"
                  >
                    <span className="figure">{item.id}</span>
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ol>
        </Container>
      </div>

      <Container className="grid grid-cols-[minmax(0,1fr)] gap-12 pb-20 pt-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-20">
        <div className="max-w-2xl">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {step === 1 && (
              <div className="space-y-8">
                <Field
                  label="Lot title"
                  required
                  value={form.title}
                  onChange={set('title')}
                  maxLength={255}
                  placeholder="Leica M6 rangefinder, 1988"
                  hint="What a bidder would search for."
                />
                <TextArea
                  label="Description"
                  required
                  rows={7}
                  value={form.description}
                  onChange={set('description')}
                  maxLength={500}
                  hint={`${form.description.length} / 500`}
                  placeholder="Condition, age, what is included, and any faults"
                />
                <SelectField
                  label="Department"
                  required
                  value={form.category_id}
                  onChange={set('category_id')}
                >
                  <option value="">Select a department</option>
                  {CATEGORY_OPTIONS.map(([id, name]) => (
                    <option key={id} value={id}>{name}</option>
                  ))}
                </SelectField>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <ImageDrop
                  file={form.image}
                  preview={preview}
                  onSelect={(event) => setForm((prev) => ({ ...prev, image: event.target.files?.[0] || null }))}
                  onClear={() => setForm((prev) => ({ ...prev, image: null }))}
                />
                <p className="text-base leading-relaxed text-ink-2">
                  Fill the frame, shoot in daylight, and show any faults. Bidders
                  see the whole photograph, uncropped, on the lot page.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-8">
                <Field
                  label="Opening price"
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.starting_price}
                  onChange={set('starting_price')}
                  placeholder="1500"
                  hint="The first bid has to beat this."
                  error={step >= 3 ? problems.starting_price : undefined}
                />
                {Number(form.starting_price) > 0 && (
                  <p className="text-base leading-relaxed text-ink-2">
                    Bidders will be offered steps of{' '}
                    <span className="figure font-medium text-ink">{money(suggestedIncrement(form.starting_price))}</span>{' '}
                    to begin with.
                  </p>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-8">
                <Field
                  label="Bidding opens"
                  type="datetime-local"
                  value={form.start_time}
                  onChange={set('start_time')}
                  hint="Leave empty to open the moment you publish."
                />
                <Field
                  label="Bidding closes"
                  required
                  type="datetime-local"
                  value={form.end_time}
                  onChange={set('end_time')}
                  error={problems.end_time}
                  hint="Uses the time zone of this device."
                />
              </div>
            )}

            {step === 5 && (
              <div className="space-y-8">
                <div>
                  <h2 className="display text-2xl md:text-3xl">Check your lot</h2>
                  <p className="mt-2 text-base text-ink-2">
                    Bidders can register as soon as you publish. You can edit or
                    withdraw the lot until bidding opens.
                  </p>
                </div>

                <dl className="border-t border-line">
                  {[
                    ['Title', form.title],
                    ['Department', CATEGORIES[Number(form.category_id)] || '—'],
                    ['Opening price', money(form.starting_price || 0)],
                    ['Opens', form.start_time ? saleTime(form.start_time) : 'On publish'],
                    ['Closes', form.end_time ? saleTime(form.end_time) : '—'],
                    ['Photograph', form.image ? form.image.name : 'None'],
                  ].map(([term, value]) => (
                    <div key={term} className="flex items-baseline justify-between gap-6 border-b border-line-soft py-3">
                      <dt className="text-ink-3">{term}</dt>
                      <dd className="truncate text-right">{value || '—'}</dd>
                    </div>
                  ))}
                </dl>

                <p className="whitespace-pre-line text-base leading-relaxed text-ink-2">
                  {form.description}
                </p>

                {error && <Notice tone="error">{error}</Notice>}
              </div>
            )}
          </motion.div>

          <div className="mt-12 flex items-center justify-between gap-4 border-t border-line pt-8">
            <Button variant="ghost" onClick={back} disabled={step === 1}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>

            {step < 5 ? (
              <Button variant="primary" size="md" onClick={next} disabled={!canAdvance()}>
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button variant="primary" size="lg" onClick={publish} disabled={submitting}>
                {submitting ? 'Publishing…' : 'Publish lot'}
              </Button>
            )}
          </div>
        </div>

        {/* Live catalogue preview — what the room will actually see. */}
        <aside className="lg:sticky lg:top-40 lg:self-start">
          <h2 className="font-medium">How bidders will see it</h2>
          <div className="mt-3 rounded-xl bg-sheet p-4">
            <div className="aspect-[4/3] overflow-hidden rounded-md bg-wall-2">
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImagePlaceholder className="h-full w-full" />
              )}
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-x-3 text-sm text-ink-3">
              <span>{form.category_id ? CATEGORIES[Number(form.category_id)] : 'Department'}</span>
              {form.end_time && <span className="inline-flex gap-1.5">Closes in <Countdown end={form.end_time} calm /></span>}
            </div>
            <h3 className="display mt-1.5 line-clamp-2 text-lg">{form.title || 'Lot title'}</h3>
            <p className="figure mt-2 text-lg font-medium">{money(form.starting_price || 0)}</p>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink-3">
            Listing is free. When the lot closes, the final price is added to
            your balance.
          </p>
        </aside>
      </Container>
    </div>
  );
};

export default Sell;
