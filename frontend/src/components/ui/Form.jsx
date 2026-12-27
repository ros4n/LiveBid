import { useId, useState } from 'react';
import { Image as ImageIcon, UploadSimple } from '@phosphor-icons/react';

// Label sits above the control, helper below it, error replaces helper. No
// placeholder-as-label anywhere in the system.

export const Field = ({ label, hint, error, required, className = '', ...rest }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        className="control"
        aria-invalid={Boolean(error) || undefined} aria-describedby={error || hint ? `${id}-help` : undefined}
        required={required}
        {...rest}
      />
      {error ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-urgent">{error}</p>
      ) : hint ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
};

export const TextArea = ({ label, hint, error, required, rows = 5, className = '', ...rest }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <textarea id={id} rows={rows} className="control resize-y" aria-invalid={Boolean(error) || undefined} aria-describedby={error || hint ? `${id}-help` : undefined} required={required} {...rest} />
      {error ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-urgent">{error}</p>
      ) : hint ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
};

export const SelectField = ({ label, hint, error, required, children, className = '', ...rest }) => {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-medium">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <select id={id} className="control" aria-invalid={Boolean(error) || undefined} aria-describedby={error || hint ? `${id}-help` : undefined} required={required} {...rest}>
        {children}
      </select>
      {error ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-urgent">{error}</p>
      ) : hint ? (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
};

/** Photograph picker with a preview. Takes a file by browsing or dropping. */
export const ImageDrop = ({ file, preview, onSelect, onClear, label = 'Photograph' }) => {
  const id = useId();
  const [over, setOver] = useState(false);

  const drop = (event) => {
    event.preventDefault();
    setOver(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped?.type.startsWith('image/')) onSelect({ target: { files: [dropped] } });
  };

  return (
    <div>
      <input id={id} type="file" accept="image/*" className="peer sr-only" onChange={onSelect} aria-label={label} />
      {preview ? (
        <div className="overflow-hidden rounded-xl bg-sheet">
          <img src={preview} alt="Your photograph" className="h-80 w-full bg-wall-2 object-contain" />
          <div className="flex items-center gap-5 px-4 py-3 text-[0.9375rem]">
            <span className="min-w-0 flex-1 truncate text-ink-2">{file?.name}</span>
            <label htmlFor={id} className="link cursor-pointer">Replace</label>
            <button type="button" onClick={onClear} className="link">Remove</button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={drop}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors peer-focus-visible:border-baize ${
            over ? 'border-baize bg-sheet' : 'border-line-control hover:bg-sheet'
          }`}
        >
          <UploadSimple className="h-6 w-6 text-ink-3" aria-hidden="true" />
          <span className="font-medium">Drop a photograph here, or browse</span>
          <span className="text-sm text-ink-3">One image, JPG or PNG</span>
        </label>
      )}
    </div>
  );
};

export const ImagePlaceholder = ({ className = '' }) => (
  <div className={`flex items-center justify-center bg-wall-2 ${className}`}>
    <ImageIcon className="h-8 w-8 text-ink-3" aria-hidden="true" />
  </div>
);
