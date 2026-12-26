const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 61.803) % 100,
  y: (i * 37.719) % 78,
  r: 0.6 + ((i * 7) % 5) * 0.28,
  o: 0.35 + ((i * 11) % 7) * 0.09
}));

/** Langit di belakang rumah: matahari terbenam saat bulan terbit. */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="sky-night">
        <svg width="100%" height="100%">
          {STARS.map((star, i) => (
            <circle key={i} cx={`${star.x}%`} cy={`${star.y}%`} r={star.r} fill="#fff" opacity={star.o} />
          ))}
        </svg>
      </div>
      <div className="sun" />
      <div className="moon">
        <i />
        <i />
        <i />
      </div>
      <svg className="cloud cloud-a" viewBox="0 0 220 80">
        <path d="M30 78a26 26 0 0 1 2-52 40 40 0 0 1 74-8 32 32 0 0 1 52 14 24 24 0 0 1 34 46Z" />
      </svg>
      <svg className="cloud cloud-b" viewBox="0 0 220 80">
        <path d="M30 78a26 26 0 0 1 2-52 40 40 0 0 1 74-8 32 32 0 0 1 52 14 24 24 0 0 1 34 46Z" />
      </svg>
    </div>
  );
}
