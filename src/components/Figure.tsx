import { useId } from 'react';

/**
 * The anonymous athlete: an original geometric silhouette built from strokes, so it has no face,
 * skin tone, kit or identity. Used across the site at different sizes and in different states.
 */
export function FigureStrokes({ color = 'currentColor' }: { color?: string }) {
  return (
    <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <circle cx={123} cy={34} r={15} fill={color} stroke="none" />
      <path d="M116 48 L111 60" strokeWidth={11} />
      <path d="M99 57 C114 54 129 60 126 72 L104 140 C99 150 80 149 79 138 L92 69 C93 62 95 58 99 57 Z" fill={color} stroke="none" />
      <path d="M103 72 L79 101 L67 128" strokeWidth={12} />
      <path d="M117 70 L137 98 L159 84" strokeWidth={12} />
      <circle cx={161} cy={83} r={6.5} fill={color} stroke="none" />
      <circle cx={66} cy={131} r={6.5} fill={color} stroke="none" />
      <path d="M89 139 L73 194" strokeWidth={23} />
      <path d="M73 194 L39 225" strokeWidth={16} />
      <path d="M39 225 L27 234" strokeWidth={10} />
      <path d="M97 137 L134 162" strokeWidth={23} />
      <path d="M134 162 L124 213" strokeWidth={16} />
      <path d="M124 213 L144 219" strokeWidth={10} />
    </g>
  );
}

/** Figure viewBox is 0 0 180 270. `split` (0–1) is where the body turns into data, left to right. */
export function DataFigure({
  split = 0.5,
  ink = 'var(--fig-ink)',
  data = 'var(--fig-data)',
  showDigits = true,
  className,
  title,
}: {
  split?: number;
  ink?: string;
  data?: string;
  showDigits?: boolean;
  className?: string;
  title?: string;
}) {
  const id = useId().replace(/:/g, '');
  const x = 10 + split * 160;
  const digits: { x: number; y: number; d: string }[] = [];
  const seq = '8791648273905172846359174028';
  let k = 0;
  for (let y = 20; y < 270; y += 8) {
    for (let cx = 2; cx < 180; cx += 6) {
      digits.push({ x: cx, y, d: seq[k++ % seq.length] });
    }
  }
  return (
    <svg viewBox="0 0 180 270" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <mask id={`m-${id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={180} height={270}>
          <FigureStrokes color="#fff" />
        </mask>
        <clipPath id={`l-${id}`}>
          <rect x={0} y={0} width={x} height={270} />
        </clipPath>
        <clipPath id={`r-${id}`}>
          <rect x={x} y={0} width={180 - x} height={270} />
        </clipPath>
      </defs>
      <g clipPath={`url(#l-${id})`}>
        <FigureStrokes color={ink} />
      </g>
      <g clipPath={`url(#r-${id})`} opacity={0.14}>
        <FigureStrokes color={ink} />
      </g>
      <g clipPath={`url(#r-${id})`} mask={`url(#m-${id})`}>
        {showDigits ? (
          <g fill={data} fontFamily="var(--mono)" fontSize={7.6} fontWeight={700}>
            {digits.map((g, i) => (
              <text key={i} x={g.x} y={g.y}>
                {g.d}
              </text>
            ))}
          </g>
        ) : (
          <g fill={data}>
            {digits.map((g, i) => (
              <rect key={i} x={g.x} y={g.y - 6} width={4} height={4} />
            ))}
          </g>
        )}
      </g>
      {split > 0.02 && split < 0.98 && <line x1={x} y1={6} x2={x} y2={264} stroke={data} strokeWidth={0.8} strokeDasharray="2 3" />}
    </svg>
  );
}
