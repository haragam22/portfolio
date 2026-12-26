// The film score (owner's Avyakt Adaptive Score V3, docs/last-lap.md A0): off by default, nothing fetched
// until the visitor turns it on; one loop per scene (opening, act1-3, closing) crossfaded with a short
// transition sweep on scene changes; silent while a write-up is open or the tab is hidden.
import { describe, expect, it } from 'vitest';
import { createScore, type ScoreDeps } from '../../src/features/film/sound';

class FakeParam {
  value = 0;
  ramps: { v: number; t: number }[] = [];
  setValueAtTime(v: number) {
    this.value = v;
  }
  cancelScheduledValues() {}
  linearRampToValueAtTime(v: number, t: number) {
    this.ramps.push({ v, t });
    this.value = v;
  }
}
class FakeGain {
  gain = new FakeParam();
  connect() {}
  disconnect() {}
}
class FakeSource {
  buffer: unknown = null;
  loop = false;
  started = false;
  stopped = false;
  at = -1;
  connect() {}
  disconnect() {}
  onended: (() => void) | null = null;
  start(t = 0) {
    this.started = true;
    this.at = t;
  }
  stop() {
    this.stopped = true;
  }
}
function fakes() {
  const fetched: string[] = [];
  const sources: FakeSource[] = [];
  const gains: FakeGain[] = [];
  const ctx = {
    currentTime: 0,
    state: 'running' as AudioContextState,
    destination: {},
    createGain: () => {
      const g = new FakeGain();
      gains.push(g);
      return g;
    },
    createBufferSource: () => {
      const s = new FakeSource();
      sources.push(s);
      return s;
    },
    decodeAudioData: async (b: ArrayBuffer) => ({ bytes: b.byteLength }),
    resume: async () => {
      ctx.state = 'running';
    },
    suspend: async () => {
      ctx.state = 'suspended';
    },
  };
  let made = 0;
  const deps: ScoreDeps = {
    context: () => {
      made++;
      return ctx as unknown as AudioContext;
    },
    fetch: async (url: string) => {
      fetched.push(url);
      return new Response(new ArrayBuffer(8));
    },
  };
  return { deps, fetched, sources, gains, ctx, made: () => made };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('film score', () => {
  it('makes no audio context and fetches nothing until turned on', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act2');
    await flush();
    expect(f.made()).toBe(0);
    expect(f.fetched).toEqual([]);
    expect(s.on).toBe(false);
  });

  it('turned on, it loads and loops only the current act', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    expect(f.fetched).toEqual(['/audio/act1.flac']);
    expect(f.sources).toHaveLength(1);
    expect(f.sources[0]?.loop).toBe(true);
    expect(f.sources[0]?.started).toBe(true);
  });

  it('an act change crossfades: the new loop fades in, the old fades out', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    s.setScene('act2');
    await flush();
    await flush();
    expect(f.fetched.slice(0, 2)).toEqual(['/audio/act1.flac', '/audio/act2.flac']);
    const [g1, g2] = f.gains.slice(1); // gains[0] is the master
    expect(g1?.gain.ramps.at(-1)?.v).toBe(0);
    expect(g2?.gain.ramps.at(-1)?.v).toBeGreaterThan(0);
  });

  it('setting the same act again changes nothing', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act3');
    await s.setOn(true);
    await flush();
    s.setScene('act3');
    await flush();
    expect(f.fetched).toEqual(['/audio/act3.flac']);
  });

  it('hush (drawer open, tab hidden) silences the master, and un-hush restores it', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    const master = f.gains[0];
    s.hush(true);
    expect(master?.gain.ramps.at(-1)?.v).toBe(0);
    s.hush(false);
    expect(master?.gain.ramps.at(-1)?.v).toBeGreaterThan(0);
  });

  it('turning it off fades out and suspends; nothing more is fetched', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    await s.setOn(false);
    expect(s.on).toBe(false);
    expect(f.gains[0]?.gain.ramps.at(-1)?.v).toBe(0);
    s.setScene('act2');
    await flush();
    expect(f.fetched).toEqual(['/audio/act1.flac']);
  });

  it('only the five scenes are ever requested', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act7');
    s.setScene('');
    s.setScene('../secret');
    await s.setOn(true);
    await flush();
    expect(f.fetched).toEqual(['/audio/opening.flac']);
  });

  it('a file that fails to load leaves the score silent, without throwing', async () => {
    const f = fakes();
    f.deps.fetch = async () => new Response('', { status: 404 });
    const s = createScore(f.deps);
    s.setScene('act1');
    await expect(s.setOn(true)).resolves.toBeUndefined();
    await flush();
    expect(f.sources).toHaveLength(0);
  });

  it('a failed load is retried on the next turn-on (one network hiccup does not mute the act)', async () => {
    const f = fakes();
    let n = 0;
    f.deps.fetch = async (url: string) => {
      f.fetched.push(url);
      return ++n === 1 ? new Response('', { status: 503 }) : new Response(new ArrayBuffer(8));
    };
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    expect(f.sources).toHaveLength(0);
    await s.setOn(false);
    await s.setOn(true);
    await flush();
    expect(f.fetched).toEqual(['/audio/act1.flac', '/audio/act1.flac']);
    expect(f.sources).toHaveLength(1);
  });

  it('a hidden tab suspends the audio after the fade, and a visible one resumes it', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    await s.setOn(true);
    await flush();
    s.setHidden(true, 0);
    await new Promise((r) => setTimeout(r, 5));
    expect(f.ctx.state).toBe('suspended');
    s.setHidden(false, 0);
    await flush();
    expect(f.ctx.state).toBe('running');
  });

  it('reports playing only while the context actually runs', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    expect(s.playing).toBe(false);
    await s.setOn(true);
    expect(s.playing).toBe(true);
    f.ctx.state = 'suspended';
    expect(s.playing).toBe(false);
  });

  it('starts on the opening cue by default (the title screen before Act I)', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    await s.setOn(true);
    await flush();
    expect(f.fetched).toEqual(['/audio/opening.flac']);
  });

  it('a scene change starts the new cue 0.18 s later, under a quiet one-shot transition sweep', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    s.setScene('act2');
    await flush();
    await flush();
    await flush();
    expect(f.fetched).toEqual(['/audio/act1.flac', '/audio/act2.flac', '/audio/transition.flac']);
    const [first, second, sweep] = f.sources;
    expect(first?.at).toBe(0);
    expect(second?.at).toBeCloseTo(0.18);
    expect(second?.loop).toBe(true);
    expect(sweep?.loop).toBe(false);
    expect(f.gains.at(-1)?.gain.value).toBeCloseTo(0.45);
  });

  it('the latest scene wins when changes come faster than files load', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    s.setScene('act1');
    await s.setOn(true);
    await flush();
    s.setScene('act2');
    s.setScene('act3');
    await flush();
    await flush();
    await flush();
    const looped = f.sources.filter((x) => x.loop);
    expect(looped).toHaveLength(2); // act1, then act3; act2 was overtaken before it started
  });

  it('preload fetches every cue once, and nothing before the visitor turns it on', async () => {
    const f = fakes();
    const s = createScore(f.deps);
    await s.preload();
    expect(f.fetched).toEqual([]);
    await s.setOn(true);
    await s.preload();
    expect([...f.fetched].sort()).toEqual(
      ['act1', 'act2', 'act3', 'closing', 'opening', 'transition'].map((n) => `/audio/${n}.flac`).sort(),
    );
  });
});

it('muting before resume resolves never fetches a cue', async () => {
  const f = fakes();
  f.ctx.state = 'suspended';
  let resume = () => {};
  f.ctx.resume = () =>
    new Promise<void>((resolve) => {
      resume = resolve;
    });
  const score = createScore(f.deps);
  const starting = score.setOn(true);
  await score.setOn(false);
  resume();
  await starting;
  expect(f.fetched).toEqual([]);
});
it('retires an overlapping sweep and the fading loop on rapid reverse navigation', async () => {
  const f = fakes();
  const score = createScore(f.deps);
  await score.setOn(true);
  await score.preload();
  score.setScene('act3');
  await flush();
  score.setScene('opening');
  await flush();
  const sweeps = f.sources.filter((source) => !source.loop);
  expect(sweeps.map((source) => source.stopped)).toEqual([true, false]);
  expect(f.sources.filter((source) => source.loop && !source.stopped)).toHaveLength(1);
});
