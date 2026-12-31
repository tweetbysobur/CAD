/**
 * CAD's mascot is a drafting compass that walks on its two points and draws with one of them.
 * Its face is the logo: a C drawn around a centre point.
 */
const INK = "#111a16";
const PAPER = "#fbfdfc";
const GREEN = "#0b6b4f";
const MINT = "#8fd3b8";

const C = "M7.5-7.500A10.600 10.600 0 1 0 7.500 7.500";

export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-18 -18 36 36" aria-hidden="true">
      <rect x="-18" y="-18" width="36" height="36" rx="9" fill={GREEN} />
      <path d={C} fill="none" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
      <circle r="2.900" fill="#fff" />
    </svg>
  );
}

export function Shade({ id }: { id: string }) {
  return (
    <pattern id={id} width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <circle cx="1.8" cy="1.8" r={0.9} fill={INK} />
    </pattern>
  );
}

export function Body({ id }: { id: string }) {
  const edge = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const };
  return (
    <>
      {/* The leg with the steel point. */}
      <g className="leg-a">
        <path d="M92 58 58 158l-7 27 17-22L106 66Z" fill={PAPER} {...edge} />
        <path d="M100 64 63 161l5 2L106 66Z" fill={`url(#${id})`} />
        <path d="M58 158 68 163" {...edge} />
      </g>
      {/* The leg with the pencil. */}
      <g className="leg-b">
        <path d="M108 58 136 138l-13 6L94 66Z" fill={PAPER} {...edge} />
        <path d="M108 58 136 138l-6 3L101 62Z" fill={`url(#${id})`} />
        <path d="M121 132 137 126l14 41-1 20-14-14Z" fill={MINT} {...edge} />
        <path d="m136 173 15-6-1 20Z" fill={PAPER} {...edge} />
        <path d="m146 179 4.600-3-.6 11Z" fill={INK} />
        <path d="M118 137 140 128" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      </g>
      <path d="M94 22V6h12v16" fill={MINT} {...edge} />
      <path d="M98 8v13M102 8v13" stroke={INK} strokeWidth="1.4" />
      <circle cx="100" cy="46" r="29" fill={GREEN} {...edge} />
      <path d="M100 17a29 29 0 0 1 0 58c12-8 17-18 17-29s-5-21-17-29Z" fill={`url(#${id})`} opacity=".55" />
      <g transform="translate(100 46) scale(1.500)">
        <path d={C} fill="none" stroke={PAPER} strokeWidth="4.2" strokeLinecap="round" />
        <circle r="2.900" fill={PAPER} />
      </g>
    </>
  );
}

/** The figure alone, for beside its work. */
export function Mascot({ height = 72, walking = false }: { height?: number; walking?: boolean }) {
  return (
    <svg height={height} width={height * 0.72} viewBox="36 0 138 192" className={walking ? "walk" : undefined} aria-hidden="true">
      <defs><Shade id="cad-shade" /></defs>
      <Body id="cad-shade" />
    </svg>
  );
}
