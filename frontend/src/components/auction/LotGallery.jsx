import { useState } from 'react';
import { MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react';
import { ImagePlaceholder } from '../ui/Form';

/**
 * The whole photograph, uncropped: bidders need to see all of the item. One
 * press zooms in, and the pointer or a finger moves around the enlargement.
 */
export const LotGallery = ({ lot }) => {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState('50% 50%');

  if (!lot.image) return <ImagePlaceholder className="aspect-[4/3] w-full rounded-xl" />;

  const follow = (event) => {
    if (!zoomed) return;
    const box = event.currentTarget.getBoundingClientRect();
    setOrigin(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`);
  };

  const Icon = zoomed ? MagnifyingGlassMinus : MagnifyingGlassPlus;

  return (
    <button
      type="button"
      onClick={() => setZoomed((z) => !z)}
      onPointerMove={follow}
      aria-pressed={zoomed}
      aria-label={`Zoom photograph of ${lot.name}`}
      className={`relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-sheet lg:aspect-[1/1] xl:aspect-[5/4] ${
        zoomed ? 'cursor-zoom-out touch-none' : 'cursor-zoom-in'
      }`}
    >
      <img
        src={lot.image}
        alt={lot.name}
        style={{ transformOrigin: origin }}
        className={`h-full w-full object-contain transition-transform duration-300 ease-out ${zoomed ? 'scale-[2.2]' : ''}`}
      />
      <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-lg bg-wall-2 text-ink" aria-hidden="true">
        <Icon className="h-5 w-5" />
      </span>
    </button>
  );
};
