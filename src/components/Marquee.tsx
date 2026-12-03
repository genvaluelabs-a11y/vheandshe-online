const words = ['Reserve online', 'Try on in store', 'Midi', 'Maxi', 'Evening', 'Shawnee, Kansas', 'New dresses in'];

export default function Marquee() {
  const row = [...words, ...words];
  return (
    <div className="overflow-hidden border-y border-ink/10 bg-white py-5" aria-hidden="true">
      <div className="marquee">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center">
            {row.map((w, i) => (
              <span key={i} className="flex items-center font-display text-[28px] italic">
                <span className="px-8">{w}</span>
                <span className="text-[14px] not-italic text-wine">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
