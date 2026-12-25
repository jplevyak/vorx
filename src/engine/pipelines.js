// ============================================================================
// shaders are compiled side by side: what the first view needs while the world is built, the rest behind the menu and in play
// ============================================================================
// Each pipeline is a handle whose .gpu is what to draw with. Until a late one is done that is `blank`, which draws nothing.

export function createPipelines(device, { idle = 6, playing = 2 } = {}) {
  const early = [], late = [];
  let running = 0, done = 0, open = false, rank = () => 0, busy = () => false, blank = null;
  const start = (h) => (h.ready = device[h.kind](h.desc).then((p) => { h.gpu = p; h.desc = null; done++; return p; }));

  // needed before anything can be drawn: under way at once
  function need(desc, kind = 'createRenderPipelineAsync') {
    const h = { gpu: null, desc, kind, ready: null }; early.push(h);
    start(h).catch(() => {}); // whoever waits for it hears of it
    return h;
  }
  // can wait; `of` says what it is for, so that the most wanted go first
  function later(desc, of) {
    const h = { gpu: blank, desc, kind: 'createRenderPipelineAsync', of, ready: null }; late.push(h);
    return h;
  }
  function pump() {
    while (open && late.length && running < (busy() ? playing : idle)) {
      let best = 0; for (let i = 1; i < late.length; i++) if (rank(late[i].of) < rank(late[best].of)) best = i;
      const [h] = late.splice(best, 1); running++;
      start(h).catch((e) => console.error('[worx] shader for', h.of, 'failed:', e?.message || e)).finally(() => { running--; pump(); });
    }
  }
  return {
    need, later,
    blank: (desc) => { blank = device.createRenderPipeline(desc); },
    there: (h) => !!h.gpu && h.gpu !== blank,
    ready: (...hs) => Promise.all(hs.map((h) => h.ready)),
    // everything needed is compiled; tell(done, all) as they come in
    async needed(tell = () => {}) { let n = 0; await Promise.all(early.map((h) => h.ready.then(() => tell(++n, early.length)))); },
    // and now the others: rank(of) lower for sooner, asked afresh for each; busy() while the frame rate matters
    release(o) { ({ rank, busy } = o); open = true; pump(); },
    left: () => late.length + running, done: () => done,
  };
}
