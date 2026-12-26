// The film score: the owner's Avyakt Adaptive Score V3 (public/audio/<scene>.flac). One loop per
// scene, crossfaded on scene changes with a short unpitched sweep, as the score's README asks: the
// new cue starts 0.18 s late, the old fades out over ~0.55 s, the new reaches full level at 0.85 s.
// Off until the visitor turns it on: no AudioContext and no request before that.

export const SCENES = ['opening', 'act1', 'act2', 'act3', 'closing'] as const;
export type Scene = (typeof SCENES)[number];

export interface ScoreDeps {
  context: () => AudioContext;
  fetch: (url: string, options?: RequestInit) => Promise<Response>;
}
export interface Score {
  readonly on: boolean;
  /** On and the audio context actually running (a browser may hold it suspended without a gesture). */
  readonly playing: boolean;
  setOn(on: boolean): Promise<void>;
  setScene(name: string): void;
  hush(quiet: boolean): void;
  /** Tab hidden: hush, then suspend the context after `afterMs` (saves CPU); visible: resume if on. */
  setHidden(hidden: boolean, afterMs?: number): void;
  /** Fetch and decode every cue (does nothing until the visitor has turned it on). */
  preload(): Promise<void>;
  dispose(): void;
}

const VOLUME = 0.55;
const FADE = 0.85; // new cue reaches full level
const OUT = FADE * 0.65; // old cue fades out
const OFFSET = 0.18; // new cue starts this much after a change
const SWEEP = 0.45;
const MASTER_FADE = 1.2;
const isScene = (n: string): n is Scene => (SCENES as readonly string[]).includes(n);

export function createScore(deps: ScoreDeps): Score {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let on = false;
  let quiet = false;
  let hidden = false;
  let scene: Scene = 'opening';
  let ticket = 0;
  let disposed = false;
  const requests = new AbortController();
  let transition: AudioBufferSourceNode | null = null;
  const cleanup = (src: AudioBufferSourceNode, gain: GainNode) => {
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      if (transition === src) transition = null;
    };
  };
  let playing: { name: Scene; src: AudioBufferSourceNode; gain: GainNode } | null = null;
  const buffers = new Map<string, Promise<AudioBuffer | null>>();

  const level = () => (on && !quiet && !hidden ? VOLUME : 0);
  const rampTo = (p: AudioParam, v: number, secs: number) => {
    const t = ctx?.currentTime ?? 0;
    if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(t);
    else {
      const current = p.value;
      p.cancelScheduledValues(t);
      p.setValueAtTime(current, t);
    }
    p.linearRampToValueAtTime(v, t + secs);
  };

  const load = (name: string) => {
    let b = buffers.get(name);
    if (!b && ctx) {
      const c = ctx;
      b = deps
        .fetch(`/audio/${name}.flac`, { signal: requests.signal })
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((bytes) => (disposed ? null : c.decodeAudioData(bytes)))
        .catch(() => {
          buffers.delete(name); // retried on the next turn-on or scene change
          return null;
        });
      buffers.set(name, b);
    }
    return b ?? Promise.resolve(null);
  };

  const sweep = async (mine: number) => {
    const buf = await load('transition');
    if (!buf || !ctx || !master || mine !== ticket) return;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    gain.gain.value = SWEEP;
    src.connect(gain);
    gain.connect(master);
    transition?.stop();
    transition = src;
    cleanup(src, gain);
    src.start();
  };

  const play = async (name: Scene) => {
    if (!on || !ctx || !master || playing?.name === name) return;
    const mine = ++ticket;
    const buf = await load(name);
    // The latest scene wins, even when files finish loading out of order.
    if (!buf || !on || mine !== ticket || scene !== name || !ctx || !master) return;
    const now = ctx.currentTime;
    const old = playing;
    const begin = old ? now + OFFSET : now;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    src.loop = true;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    src.connect(gain);
    gain.connect(master);
    cleanup(src, gain);
    src.start(begin);
    playing = { name, src, gain };
    if (old) {
      rampTo(old.gain.gain, 0, OUT);
      try {
        old.src.stop(now + OUT + 0.02);
      } catch {
        /* already stopped */
      }
      void sweep(mine);
    }
  };

  return {
    get on() {
      return on;
    },
    get playing() {
      return on && ctx?.state === 'running';
    },
    async setOn(next: boolean) {
      if (disposed || next === on) return;
      on = next;
      if (on) {
        if (!ctx) {
          ctx = deps.context();
          master = ctx.createGain();
          master.gain.setValueAtTime(0, ctx.currentTime);
          master.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
        if (master) rampTo(master.gain, level(), MASTER_FADE);
        await play(scene);
      } else if (ctx && master) {
        ++ticket;
        rampTo(master.gain, 0, MASTER_FADE);
        const c = ctx;
        setTimeout(() => {
          if (!disposed && !on) void c.suspend().catch(() => undefined);
        }, MASTER_FADE * 1000);
      }
    },
    setScene(name: string) {
      if (!isScene(name) || name === scene) return;
      scene = name;
      if (on) void play(name);
    },
    hush(q: boolean) {
      quiet = q;
      if (master) rampTo(master.gain, level(), MASTER_FADE);
    },
    setHidden(h: boolean, afterMs = MASTER_FADE * 1000) {
      hidden = h;
      if (!ctx || !master) return;
      const c = ctx;
      rampTo(master.gain, level(), MASTER_FADE);
      if (h)
        setTimeout(() => {
          if (!disposed && hidden) void c.suspend().catch(() => undefined);
        }, afterMs);
      else if (on) void c.resume().catch(() => undefined);
    },
    dispose() {
      disposed = true;
      on = false;
      ++ticket;
      requests.abort();
      buffers.clear();
      master?.disconnect();
      if (ctx) void ctx.close().catch(() => undefined);
      ctx = null;
      master = null;
      playing = null;
      transition = null;
    },
    async preload() {
      if (!ctx || !on) return;
      await Promise.all([...SCENES, 'transition'].map((n) => load(n)));
    },
  };
}
