/** A heading's words with their last mark in crimson. The owner writes the words, so a full stop is added when there is none. */
export function Title({ children }: { children: string }) {
  const [, words, mark] = /^(.*?)([.?!…]?)$/s.exec(children.trim())!;
  return <>{words}<span className="text-red">{mark || '.'}</span></>;
}
