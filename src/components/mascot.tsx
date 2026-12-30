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

function Shade({ id, size = 0.9 }: { id: string; size?: number }) {
  return (
    <pattern id={id} width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <circle cx="1.8" cy="1.8" r={size} fill={INK} />
    </pattern>
  );
}

function Body({ id }: { id: string }) {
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

// The desk runs on past both sides of the picture, so a wide frame shows more desk and never crops CAD.
const LEFT = -640, RIGHT = 1200;
const back = (x: number) => 214 - x * 0.0679;

/** CAD on its cutting mat, drawing the arc it is standing on. */
export function MatScene({ className }: { className?: string }) {
  const ticks = Array.from({ length: (RIGHT - LEFT) / 20 }, (_, i) => LEFT + i * 20);
  const line = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const };
  return (
    <div className={`overflow-hidden bg-[#e4f1eb] ${className ?? ""}`}>
      <svg viewBox="0 0 560 300" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible" role="img" aria-label="CAD, a walking drafting compass, draws an arc on a green cutting mat">
        <defs><Shade id="scene-shade" /><Shade id="scene-light" size={0.55} /></defs>
        <path d={`M${LEFT} 300V${back(LEFT)}L${RIGHT} ${back(RIGHT)}V300Z`} fill={GREEN} />
        <path d={`M${LEFT} 300V290L${RIGHT} 210V300Z`} fill="url(#scene-shade)" opacity=".5" />
        <path d={`M${LEFT} ${back(LEFT)} ${RIGHT} ${back(RIGHT)}`} stroke={INK} strokeWidth="2.4" />
        {ticks.map((x) => <path key={x} d={`M${x} ${back(x).toFixed(1)}v${x % 100 === 0 ? 14 : 8}`} stroke={MINT} strokeWidth="1.6" />)}

        {/* Behind CAD: a sheet and a set square. */}
        <path d="M34 210V92l96-7v118Z" fill={PAPER} {...line} />
        <path d="M50 116 112 111M50 132 112 127M50 148 90 145" stroke={GREEN} strokeWidth="4" strokeLinecap="round" />
        <path d="M114 87 130 85V203L114 204.500Z" fill="url(#scene-light)" />
        <path d="M404 188 V58 L520 180Z M428 164 V112 L475 161Z" fill={MINT} fillRule="evenodd" {...line} />
        <path d="M404 58 520 180 500 181.500 404 82Z" fill="url(#scene-shade)" />

        {/* Further along the desk, for wide frames: a plan on the left, rolled drawings on the right. */}
        <path d="M-250 230V74L-60 60V217Z" fill={PAPER} {...line} />
        <path d="M-232 208V92L-78 80V198ZM-160 86.500V152L-78 146M-232 157 -190 154M-160 180V203" fill="none" stroke={GREEN} strokeWidth="4" strokeLinejoin="round" />
        <path d="M-78 61 -60 60V217L-78 218Z" fill="url(#scene-light)" />
        <path d="M618 172 604 62 626 59 642 170Z" fill={PAPER} {...line} />
        <path d="M650 170 652 40 676 40 676 168Z" fill={MINT} {...line} />
        <path d="M684 168 708 74 730 79 710 166Z" fill={PAPER} {...line} />
        <path d="M600 173V118L736 109V164Z" fill={GREEN} {...line} />
        <path d="M704 111 736 109V164L704 166Z" fill="url(#scene-shade)" />

        <path d="M346 266A120 30 0 1 1 330 234" fill="none" stroke={PAPER} strokeWidth="3.500" strokeLinecap="round" transform="translate(14 -2)" />
        <path d="M232 256 372 240 330 268Z" fill={INK} opacity=".35" />
        <g transform="translate(150 28) scale(1.220)"><Body id="scene-shade" /></g>
      </svg>
    </div>
  );
}
