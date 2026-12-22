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

export const outfits = ['Original', 'Streetwear', 'Gamer', 'Detective', 'Ninja', 'Sleepy'] as const;
export type Outfit = typeof outfits[number];
export const petActions: Record<Outfit, string> = {
  Original: 'Send a heart', Streetwear: 'Tip the cap', Gamer: 'Power up',
  Detective: 'Look for clues', Ninja: 'Vanish', Sleepy: 'Blow a sleep bubble',
};

export const actionDuration = 2100;

// A single idle performance fits between the greeting and the first walk at 9s.
export function actionProgress(elapsed: number, idleSeconds = 0) {
  const ms = elapsed < actionDuration ? elapsed : idleSeconds * 1000 - 6000;
  return ms > 0 && ms < actionDuration ? ms / actionDuration : 0;
}

export interface PetProfile { name: string; outfit: Outfit }
export const defaultPet: PetProfile = { name: 'Raccoon', outfit: 'Original' };
export const nameLimit = 18;

export function petName(value: string) {
  const clean = value.replace(/[\p{Cc}\p{Bidi_Control}]/gu, '').trim().replace(/\s+/g, ' ');
  return clean.length <= nameLimit && /[\p{L}\p{N}\p{S}]/u.test(clean) ? clean : '';
}

export function savedPet(raw: string | null): PetProfile {
  if (!raw) return defaultPet;
  try {
    const data = JSON.parse(raw);
    return {
      name: typeof data?.name === 'string' ? petName(data.name) || defaultPet.name : defaultPet.name,
      outfit: outfits.find(item => item === data?.outfit) ?? defaultPet.outfit,
    };
  } catch { return defaultPet; }
}

export function petText(text: string, name: string) {
  // Older owner overrides may still use the original pet name.
  return text.replace(/\{name\}|\bScout\b/g, () => name);
}

export function scoutRequest(raw: string, name = defaultPet.name) {
  const input = raw.trim().slice(0, 100);
  const phrase = input.replace(/[?!.]+$/, '').trim();
  const greeting = /^(?:hi|hello|hey)(?:\s+(.+))?$/i.exec(phrase);
  if (greeting && (!greeting[1] || ['scout', 'raccoon', name.toLowerCase().replace(/[?!.]+$/, '')].includes(greeting[1].toLowerCase()))) return { kind: 'hello' } as const;
  if (/^(show (me )?all( finds| products)?|reset|start over|clear filters)$/i.test(phrase)) return { kind: 'reset' } as const;
  if (/^(surprise me|random( find| product)?)$/i.test(phrase)) return { kind: 'surprise' } as const;
  const query = phrase.replace(/^(?:(?:can|could|would) you |please )?(?:find|show|search|look for|i want|i need|i['’]m looking for|help me find) (?:me |for )?(?:a |an |some )?/i, '')
    .replace(/\s+please$/i, '').trim().replace(/\bmice\b/gi, 'mouse');
  return { kind: 'search', query: query || input } as const;
}
