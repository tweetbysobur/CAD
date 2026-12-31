import { Body, Shade } from "./mascot";
import views from "./street.json";

/**
 * CAD's street. Every house shares the same arch, round window and roof, the way one person's projects do.
 * CAD draws the outline of the next one, and it goes up in the same style. scripts/street.py makes the pictures.
 */
type View = keyof typeof views;
type Lines = { front: number[][]; side: number[][]; band: number[][]; roof: number[][]; slope: number[][]; door: number[][]; eye: number[][] };
const path = (points: number[][]) => `M${points.map((p) => p.join(" ")).join("L")}`;

/** `built` is how much of the next house stands, 0 to 1. Without it the house is drawn and raised once, as the page opens. */
function Scene({ view, crop, built, walking, align, picture }: { view: View; crop?: string; built?: number; walking?: boolean; align: string; picture: boolean }) {
  const v = views[view], [x, y, w, h] = v.next as [number, number, number, number], lines = v.lines as Lines;
  const size = (v.metre * 5.6) / 192, stands = built === undefined || built > 0;
  return (
    <svg viewBox={crop ?? `0 0 ${v.width} ${v.height}`} preserveAspectRatio={`${align} slice`} className={`absolute inset-0 size-full ${built === undefined ? "opening" : ""}`} aria-hidden="true">
      {picture && <image href={`/street-${view}.webp`} width={v.width} height={v.height} />}
      <g className="drawing" fill="none" stroke="#111a16" strokeWidth={v.metre * 0.075} strokeLinejoin="round" strokeLinecap="round">
        {[lines.front, lines.side, lines.band, lines.roof, lines.slope, lines.door, lines.eye].map((l, i) => <path key={i} d={path(l)} pathLength={1} style={{ "--at": `${300 + i * 190}ms` } as React.CSSProperties} />)}
      </g>
      {stands && <image className="next" href={`/street-${view}-next.webp`} x={x} y={y} width={w} height={h} style={built === undefined ? undefined : { clipPath: `inset(${Math.round((1 - built) * 100)}% 0 0 0)` }} />}
      <g transform={`translate(${v.foot[0]! - 100 * size} ${v.foot[1]! - 189 * size}) scale(${size})`} className={walking ? "walk" : "drawer"}>
        <defs><Shade id={`street-${view}`} /></defs>
        <path d="M52 187 214 158l12 4L64 190Z" fill="#111a16" opacity=".3" />
        <Body id={`street-${view}`} />
      </g>
    </svg>
  );
}

/** Fills its parent. A crop shows one part of the wide picture and needs no second file on phones. */
export function Street({ crop, built, walking, align = "xMidYMax", first = false }: { crop?: string; built?: number; walking?: boolean; align?: string; first?: boolean }) {
  if (crop) return <Scene view="wide" crop={crop} built={built} walking={walking} align={align} picture />;
  return (
    <>
      <picture>
        <source media="(max-width: 767px)" srcSet="/street-tall.webp" />
        <img src="/street-wide.webp" alt="" width={views.wide.width} height={views.wide.height} fetchPriority={first ? "high" : undefined} loading={first ? "eager" : "lazy"} className={`absolute inset-0 size-full object-cover ${align === "xMaxYMax" ? "object-bottom md:object-right-bottom" : "object-bottom"}`} />
      </picture>
      <div className="md:hidden"><Scene view="tall" built={built} walking={walking} align="xMidYMax" picture={false} /></div>
      <div className="max-md:hidden"><Scene view="wide" built={built} walking={walking} align={align} picture={false} /></div>
    </>
  );
}
/** The plot for the next house, close up. */
export const PLOT = "1088 631 1157 653";

/** One house of the street, with nobody in front of it. */
export const House = ({ crop }: { crop: string }) => (
  <svg viewBox={crop} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" aria-hidden="true"><image href="/street-wide.webp" width={views.wide.width} height={views.wide.height} /></svg>
);
