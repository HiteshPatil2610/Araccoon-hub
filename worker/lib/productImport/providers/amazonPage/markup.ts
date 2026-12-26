import { is, selectAll, selectOne } from 'css-select';
import type { AnyNode, Element, ParentNode } from 'domhandler';
import { textContent } from 'domutils';
import { parseDocument } from 'htmlparser2';

/** The few read-only page lookups the importer needs. Nothing here runs or fetches what the markup holds. */
export type Markup = ParentNode;
export const parse = (html: string): Markup => parseDocument(html);
export const all = (selector: string, root: Markup): Element[] => selectAll<AnyNode, Element>(selector, root);
export const one = (selector: string, root: Markup): Element | null => selectOne<AnyNode, Element>(selector, root);
export const attr = (el: Element | null, name: string): string | undefined => el?.attribs[name];
export const rawText = (el: Element): string => textContent(el);

const isElement = (node: AnyNode): node is Element => 'attribs' in node;

/** The words of `nodes`, leaving out any element that matches `skip`. */
export function textOf(nodes: AnyNode | readonly AnyNode[] | null, skip = 'script, style, noscript'): string {
  if (!nodes) return '';
  let out = '';
  // A stack, not recursion: a page nested thousands deep must not overflow it.
  const stack = (Array.isArray(nodes) ? [...nodes] : [nodes as AnyNode]).reverse();
  while (stack.length) {
    const node = stack.pop()!;
    if (node.type === 'text') { out += (node as unknown as { data: string }).data; continue; }
    if (isElement(node) && is<AnyNode, Element>(node, skip)) continue;
    if ('children' in node) for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i] as AnyNode);
  }
  return out;
}
