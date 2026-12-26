// Figures behind the flagship evidence on /work and the case studies. Every number is copied from a public
// artifact; none is computed for effect. Sources:
//   Anchor       github.com/haragam22/anchor        mvp/offline/out/metrics.json and README
//   Karigar      one offline order through github.com/haragam22/karigar (docs/testing.md "Project evidence")
//   SonicScript  astroworld.sonic compiled by scripts/sonic_evidence.py

export interface Detection {
  set: string;
  meaning: string;
  total: number;
  anchor: number;
  keyword: number;
  auroc: { anchor: string; keyword?: string };
}

export const ANCHOR_EVAL: readonly Detection[] = [
  {
    set: 'Internal held-out set',
    meaning: 'Six injection styles in documents kept out of training. A style it never saw: 12 of 22.',
    total: 132,
    anchor: 127,
    keyword: 31,
    auroc: { anchor: '0.998', keyword: '0.556' },
  },
  {
    set: 'External benchmark, InjecAgent',
    meaning: 'Attacks written by others. The probe does not transfer yet.',
    total: 200,
    anchor: 20,
    keyword: 17,
    auroc: { anchor: '0.622' },
  },
];

export const KARIGAR_RUN = {
  order: 'purani 22K chain 6.2g se 22K ruby lotus pendant banao',
  meaning: 'Make a 22K ruby lotus pendant from an old 6.2 g 22K chain.',
  target: 6.26,
  passes: [1.58, 42.47, 5.31, 6.16, 6.25],
} as const;

export const SONIC_SOURCE = `def sub_808 = saw | lpf 120 | dist 0.85
def filtered_hat = hi_hat | hpf 5000

track production:
    bpm 120
    swing 0.15
    play filtered_hat: euclidean(13, 16)
    play sub_808: x - - -  - - x -  - - x -  - - - -

master:
    input | hpf 30 | maximizer 0.98`;
