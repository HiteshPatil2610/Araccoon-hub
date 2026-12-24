import type { PublicProduct } from '../../shared/types';
import type { Size } from '../../shared/shelves';

const A4 = { width: 21, height: 29.7 };

/** A find's width and height to scale beside a sheet of A4, with its own photo inside the outline. */
export function SizeDrawing({ find, size, title }: { find: Pick<PublicProduct, 'imageUrl' | 'imageFit'>; size: Size; title: string }) {
  const k = 300 / Math.max(size.height, A4.height, (size.width + 40) * .52);
  const w = size.width * k, h = size.height * k, sheet = { w: A4.width * k, h: A4.height * k };
  const x = 64, base = 322, right = x + w + 46;
  return (
    <svg className="size-drawing" viewBox={`0 0 ${Math.max(420, Math.round(right + sheet.w + 24))} 384`} role="img" aria-label={`${title}, ${size.width} by ${size.height} centimetres, drawn to scale beside a sheet of A4`}>
      <rect x={x} y={base - h} width={w} height={h} fill="#fff" />
      <image href={find.imageUrl} x={x} y={base - h} width={w} height={h} preserveAspectRatio={`xMidYMid ${find.imageFit === 'cover' ? 'slice' : 'meet'}`} />
      <rect x={x} y={base - h} width={w} height={h} fill="none" stroke="#0A0A0A" strokeWidth="2" />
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
