'use client';

import { useState } from 'react';
import { reviews, type Review } from '@/data/reviews';

function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="tlp-card tlp-review m-0 shrink-0">
      <div className="st" aria-label={`${review.rating} out of 5`}>
        {'★'.repeat(review.rating)}
      </div>
      <q className="line-clamp-5">{review.text}</q>
      <figcaption className="who">
        @{review.handle} · {review.source}
      </figcaption>
    </figure>
  );
}

/** "Kind words": real reviews only (src/data/reviews.ts), slow linear marquee with a pause button. */
export function ReviewsMarquee() {
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const paused = manuallyPaused || hovered;

  return (
    <section id="reviews" className="tlp-rise pt-4 pb-20">
      <div className="mb-8 flex items-center justify-center gap-4 px-5">
        <h2 className="text-center text-[clamp(28px,7vw,44px)] font-[350] leading-[1.1] tracking-[-0.01em]">
          Kind <i className="text-clay-deep">words</i>
        </h2>
        <button
          type="button"
          onClick={() => setManuallyPaused((p) => !p)}
          aria-pressed={manuallyPaused}
          aria-label={manuallyPaused ? 'Play reviews' : 'Pause reviews'}
          className="tlp-btn tlp-btn--outline tlp-btn--sm"
        >
          {manuallyPaused ? 'Play' : 'Pause'}
        </button>
      </div>
      <div
        role="region"
        aria-label="Client reviews"
        className="overflow-hidden"
        style={{
          maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
        }}
      >
        <div
          className="motion-persist flex w-max items-stretch gap-5 px-6 pt-3 pb-6"
          style={{
            animation: 'tlpMarquee 70s linear infinite',
            animationPlayState: paused ? 'paused' : 'running',
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
          <div className="contents" aria-hidden="true">
            {reviews.map((review) => (
              <ReviewCard key={`dup-${review.id}`} review={review} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
