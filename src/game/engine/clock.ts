/** Asks the graphics card how long it really worked on a stretch of commands. For measuring only. */
export class CardClock {
  private readonly gl: WebGL2RenderingContext;
  private readonly ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private readonly open: { name: string; q: WebGLQuery }[] = [];
  readonly spent: Record<string, number> = {};
  private busy = false;

  constructor(gl: WebGLRenderingContext | WebGL2RenderingContext) {
    this.gl = gl as WebGL2RenderingContext;
    this.ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  }

  start(name: string) {
    if (!this.ext || this.busy) return;
    const q = this.gl.createQuery()!;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q);
    this.open.push({ name, q });
    this.busy = true;
  }

  stop() {
    if (!this.ext || !this.busy) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.busy = false;
  }

  read() {
    if (!this.ext) return;
    while (this.open.length) {
      const { name, q } = this.open[0];
      if (!this.gl.getQueryParameter(q, this.gl.QUERY_RESULT_AVAILABLE)) return;
      const ms = this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) / 1e6;
      this.gl.deleteQuery(q);
      this.open.shift();
      if (!this.gl.getParameter(this.ext.GPU_DISJOINT_EXT)) this.spent[name] = (this.spent[name] ?? ms) * 0.95 + ms * 0.05;
    }
  }
}
