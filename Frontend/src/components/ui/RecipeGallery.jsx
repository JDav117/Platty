import { useEffect, useRef, useState } from 'react';
import { HiChevronLeft, HiChevronRight, HiPhotograph } from 'react-icons/hi';
import { sizedImage } from '../../utils/media';

// Galería con scroll-snap nativo: se desliza con el dedo, con flechas y con
// el teclado. La primera foto comparte nombre de transición con la tarjeta,
// así que al abrir una receta la foto "viaja" desde la lista.
export default function RecipeGallery({ images = [], title = '', className = '' }) {
  const track = useRef(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setCurrent(Number(e.target.dataset.index)); }),
      { root: el, threshold: 0.6 }
    );
    el.querySelectorAll('[data-index]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [images.length]);

  const go = (i) => {
    const el = track.current;
    const n = Math.max(0, Math.min(images.length - 1, i));
    el?.children[n]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  };

  if (!images.length) {
    return (
      <div className={`grid aspect-[16/10] place-items-center rounded-tile bg-paper-2 text-muted ${className}`} style={{ viewTransitionName: 'recipe-hero' }}>
        <HiPhotograph className="h-12 w-12" aria-hidden="true" />
        <span className="sr-only">Receta sin fotos</span>
      </div>
    );
  }

  return (
    <section aria-roledescription="carrusel" aria-label={`Fotos de ${title}`} className={`relative ${className}`}>
      <div
        ref={track}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
        }}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-tile [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((img, i) => (
          <figure
            key={img.id || img.url}
            data-index={i}
            aria-roledescription="foto"
            aria-label={`${i + 1} de ${images.length}`}
            className="aspect-[16/10] w-full shrink-0 snap-start bg-paper-2"
          >
            <img
              src={sizedImage(img.url, 1400)}
              alt={i === 0 ? title : `${title}, foto ${i + 1}`}
              className="h-full w-full object-cover"
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'auto'}
              decoding="async"
              style={i === 0 ? { viewTransitionName: 'recipe-hero' } : undefined}
            />
          </figure>
        ))}
      </div>

      {images.length > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <button type="button" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Foto anterior" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-fg shadow-card transition-opacity duration-short disabled:opacity-0">
              <HiChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(current + 1)} disabled={current === images.length - 1} aria-label="Foto siguiente" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-fg shadow-card transition-opacity duration-short disabled:opacity-0">
              <HiChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex justify-center gap-2" role="tablist" aria-label="Elegir foto">
            {images.map((img, i) => (
              <button
                key={img.id || img.url}
                type="button"
                role="tab"
                aria-selected={i === current}
                aria-label={`Ver foto ${i + 1}`}
                onClick={() => go(i)}
                className="grid h-6 w-6 place-items-center"
              >
                <span className={`block h-2 w-6 rounded-full transition-[transform,background-color] duration-short ease-out ${i === current ? 'scale-x-100 bg-primary' : 'scale-x-[0.34] bg-field/50'}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
