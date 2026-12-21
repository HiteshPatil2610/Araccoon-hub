export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));
export type Position = [number, number];

export function savedPosition(raw: string | null): Position {
  if (raw) {
    try {
      const point = JSON.parse(raw);
      if (Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) {
        return [clamp(point[0], 0, 1), clamp(point[1], 0, 1)];
      }
    } catch { /* Ignore invalid browser preferences. */ }
  }
  return [.96, .70];
}

export function idleCycle(elapsed: number, paused: boolean) {
  const seconds = paused ? 0 : (elapsed / 1000) % 55;
  const leg = seconds >= 9 && seconds < 15 ? 1 : seconds >= 16 && seconds < 22 ? 2 : 0;
  return { seconds, leg };
}

export function scoutRequest(raw: string) {
  const input = raw.trim().slice(0, 100);
  const phrase = input.replace(/[?!.]+$/, '').trim();
  if (/^(hi|hello|hey)( scout)?$/i.test(phrase)) return { kind: 'hello' } as const;
  if (/^(show (me )?all( finds| products)?|reset|start over|clear filters)$/i.test(phrase)) return { kind: 'reset' } as const;
  if (/^(surprise me|random( find| product)?)$/i.test(phrase)) return { kind: 'surprise' } as const;
  const query = phrase.replace(/^(?:(?:can|could|would) you |please )?(?:find|show|search|look for|i want|i need|i['’]m looking for|help me find) (?:me |for )?(?:a |an |some )?/i, '')
    .replace(/\s+please$/i, '').trim().replace(/\bmice\b/gi, 'mouse');
  return { kind: 'search', query: query || input } as const;
}
