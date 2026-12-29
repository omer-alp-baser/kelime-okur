// Tarayıcı önizlemesi için
export async function offsetAt(node, x, y) {
  const range = document.caretRangeFromPoint(x, y);
  if (!range || !node.contains(range.startContainer)) return -1;
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let at = 0;
  while (walk.nextNode()) {
    if (walk.currentNode === range.startContainer) return at + range.startOffset;
    at += walk.currentNode.length;
  }
  return -1;
}
