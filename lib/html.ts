import { parse, type DefaultTreeAdapterTypes as Dom } from 'parse5'

type Node = Dom.Node | null | undefined
export const documentOf = (html: string) => parse(html, { scriptingEnabled: false })
export function attr(el: Node, name: string) {
  return el && 'attrs' in el ? el.attrs.find((a) => a.name === name)?.value || '' : ''
}
function* walk(root: Node, omit?: string): Generator<Dom.Node> {
  if (!root || !('childNodes' in root)) return
  const stack: Dom.Node[] = [...root.childNodes].reverse()
  while (stack.length) {
    const node = stack.pop()!
    if (node.nodeName === omit) continue
    yield node
    if ('childNodes' in node)
      for (let i = node.childNodes.length - 1; i >= 0; i--) stack.push(node.childNodes[i])
  }
}
export function elements(root: Node, tag?: string, cssClass?: string) {
  const hits: Dom.Element[] = []
  for (const node of walk(root)) {
    if (!('tagName' in node) || (tag && node.tagName !== tag)) continue
    if (!cssClass || attr(node, 'class').split(/\s+/).includes(cssClass)) hits.push(node)
  }
  return hits
}
export function byId(root: Node, id: string) {
  for (const node of walk(root)) if (attr(node, 'id') === id) return node
}
export function textOf(root: Node, omit?: string) {
  const out = []
  for (const node of walk(root, omit)) if ('value' in node) out.push(node.value)
  return out.join('').replace(/\s+/g, ' ').trim()
}
export function inside(root: Node, cssClass: string) {
  return elements(root, undefined, cssClass)[0]
}
