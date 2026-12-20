// Builds the bead sculptures off the main thread, so a morph never stutters.
import { build } from './forms.js'
onmessage = async ({ data: [key, id, n, extra] }) => {
  try { const f = await build(id, n, extra); postMessage([key, f], [f.p.buffer, f.n.buffer, f.c.buffer]) } catch (e) { postMessage([key, null, String(e)]) }
}
