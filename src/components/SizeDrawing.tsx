import { useLayoutEffect, useRef } from 'react';
import type { Size } from '../../shared/shelves';
import { drawing, drawingOfType } from '../lib/roomArt';

const A4 = { width: 21, height: 29.7 };

/** A find's width and height to scale beside a sheet of A4. The outline is the kind of thing, stretched to the real size. */
export function SizeDrawing({ type, size, title }: { type: string | null; size: Size; title: string }) {
  const thing = useRef<SVGGElement>(null);
  const k = 300 / Math.max(size.height, A4.height, (size.width + 40) * .52);
  const w = size.width * k, h = size.height * k, sheet = { w: A4.width * k, h: A4.height * k };
  const x = 64, base = 322, right = x + w + 46;
  // Drawings have their own margins, so measure the ink and fit that to the box.
  useLayoutEffect(() => {
    const g = thing.current;
    if (!g || size.flat) return;
    g.removeAttribute('transform');
    const b = g.getBBox();
    if (b.width && b.height) g.setAttribute('transform', `translate(${x - b.x * w / b.width} ${base - h - b.y * h / b.height}) scale(${w / b.width} ${h / b.height})`);
  }, [type, size, w, h]);
  return (
    <svg className="size-drawing" viewBox={`0 0 ${Math.max(420, Math.round(right + sheet.w + 24))} 384`} role="img" aria-label={`${title}, ${size.width} by ${size.height} centimetres, drawn to scale beside a sheet of A4`}>
      {size.flat ? <g><rect x={x} y={base - h} width={w} height={h} fill="#fff" stroke="#DADADA" />{[0, .4, .8].map((at, i) => <rect key={at} x={x + w * at} y={base - h} width={w * .12} height={h} fill={i === 1 ? '#0A0A0A' : '#C8202F'} />)}</g>
        : <g ref={thing} dangerouslySetInnerHTML={{ __html: drawing(drawingOfType(type), false) }} />}
      <path d={`M${x} ${base + 20}h${w}M${x} ${base + 13}v14M${x + w} ${base + 13}v14M${x - 22} ${base - h}v${h}M${x - 29} ${base - h}h14M${x - 29} ${base}h14`} fill="none" stroke="#C8202F" strokeWidth="2" />
      <rect x={right} y={base - sheet.h} width={sheet.w} height={sheet.h} fill="#fff" stroke="#8C8C8C" strokeWidth="2" />
      <g fontSize="15" fontWeight="600" fill="#0A0A0A" textAnchor="middle">
        <text x={x + w / 2} y={base + 46}>{size.width} cm</text>
        <text transform={`translate(${x - 36} ${base - h / 2}) rotate(-90)`}>{size.height} cm</text>
        <text x={right + sheet.w / 2} y={base + 46} fill="#5A5A5A">A4</text>
      </g>
    </svg>
  );
}
