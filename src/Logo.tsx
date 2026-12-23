export function Badge({ size = 46 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="57" fill="#4B1E6E" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="#C9A13B" strokeWidth="3" />
      <g fontFamily="'Playfair Display', Georgia, serif" fontWeight="800" fontSize="46" textAnchor="middle"
        fill="#C9A13B" stroke="#4B1E6E" strokeWidth="3" paintOrder="stroke">
        <text x="79" y="72">A</text>
        <text x="59" y="72" fill="#A8822C">K</text>
        <text x="41" y="72" fill="#FBF7EF" strokeWidth="4">I</text>
      </g>
      <path d="M38 85h44" stroke="#C9A13B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ light = false, size = 46 }: { light?: boolean; size?: number }) {
  return (
    <span className={`logo${light ? " logo--light" : ""}`}>
      <Badge size={size} />
      <span className="logo__text">
        <span className="logo__name">Iyanunioluwa</span>
        <span className="logo__tag">Kitchen Appliances</span>
      </span>
    </span>
  );
}
