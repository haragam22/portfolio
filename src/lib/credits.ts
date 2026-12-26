// End credits, verbatim from the approved film (drawn from resume/). Never add a claim here
// that is not in resume/ or confirmed by the owner. No phone or email (spec §3).

export interface Entry {
  label: string;
  title: string;
  note: string;
}

export const CREDITS: {
  name: string;
  tagline: string;
  experience: Entry[];
  featured: { act: string; titles: string[] }[];
  /** The owner's thanks (owner's words, 2026-12-12), set large in the credits. */
  thanks: { line: string; names: string[]; teams: string };
  /** The owner's photos (photos/, 2026-12-12), metadata stripped; alt text says only what is visible. */
  photos: { src: string; alt: string; w: number; h: number }[];
  awards: Entry[];
  certifications: Entry[];
  education: { degree: string; school: string };
  /** One item per line, no commas (owner, 2026-12-13). */
  madeWith: string[];
} = {
  name: 'Har Agam Deep Singh',
  tagline: 'AI engineer, ML security',
  experience: [
    { label: 'Applied AI Intern', title: 'SSPL, DRDO', note: 'Jun – Jul 2026, thermal image enhancement' },
  ],
  featured: [
    { act: 'Builds', titles: ['DEEPSIGHT', 'Jal Drishti', 'MarketTrace'] },
    { act: 'Agents', titles: ['Karigar', 'SonicScript', 'GallaSaathi'] },
    { act: 'Security', titles: ['Anchor', 'Crescendo Defence', 'HORIZON'] },
  ],
  thanks: {
    line: 'A huge thanks to my family, my wonderful team, seniors and everyone who supported my tech journey',
    names: [
      'Garv Nanda',
      'Harasis Singh Lamba',
      'Chitvan Sharma',
      'Sagar Jain',
      'Yogesh Kumar',
      'Karan Bhargava',
      'Piyush Verma',
      'Absar Ansari',
    ],
    teams: 'Byte Society and Team Research Nexus',
  },
  photos: [
    {
      src: '/credits/journey-01.webp',
      w: 720,
      h: 540,
      alt: 'The team on stage at the InnoVortex grand finale',
    },
    {
      src: '/credits/journey-02.webp',
      w: 720,
      h: 404,
      alt: 'The team holding certificates in a seminar room',
    },
    { src: '/credits/journey-03.webp', w: 540, h: 720, alt: 'A trophy and Root2Rise prize bags in hand' },
    {
      src: '/credits/journey-04.webp',
      w: 500,
      h: 720,
      alt: 'Standing before a wall of national flags at a 2026 event',
    },
    { src: '/credits/journey-05.webp', w: 540, h: 720, alt: 'The team on stage with a trophy' },
    { src: '/credits/journey-06.webp', w: 720, h: 540, alt: 'A selfie with the team and a trophy' },
    { src: '/credits/journey-07.webp', w: 720, h: 540, alt: 'The team outdoors, holding certificates' },
    { src: '/credits/journey-08.webp', w: 720, h: 290, alt: 'Receiving certificates at a ceremony' },
    { src: '/credits/journey-09.webp', w: 720, h: 406, alt: 'The team outside an office building' },
    {
      src: '/credits/journey-10.webp',
      w: 406,
      h: 720,
      alt: 'The team at night outside the James Thomason Building',
    },
    { src: '/credits/journey-11.webp', w: 720, h: 332, alt: "On stage receiving a winner's cheque" },
    { src: '/credits/journey-12.webp', w: 720, h: 540, alt: 'The team outside a training venue' },
  ],
  awards: [
    { label: 'Winner', title: 'INNOVORTEX 4.0, Nonilion Track, IGDTUW', note: 'Nov 2026, Karigar' },
    {
      label: '1st runner-up',
      title: 'The Corporate Glitch, Delhi edition, Paytm, Noida',
      note: 'Nov 2026, Anchor',
    },
    { label: 'Winner', title: 'Hacktoberfest Hackathon, MLH, USICT', note: 'Oct 2026, Anchor' },
    { label: 'Winner', title: 'Smartohack 3.0, R&D Department MAIT', note: 'Mar 2026, Jal Drishti' },
    {
      label: '1st runner-up',
      title: 'VisionX Hackathon, GeeksforGeeks / HackBriven',
      note: 'Mar 2026, Devlens',
    },
    {
      label: 'Winner',
      title: 'SmoothSwipe Track, Ctrl Alt Vibe, Microsoft Student Chapter MSIT',
      note: 'Nov 2025, a blockchain project',
    },
    {
      label: '1st runner-up',
      title: 'Research Quest, Research Nexus, MAIT',
      note: "May 2025, PTSD and Alzheimer's wearable",
    },
    { label: 'Winner', title: 'Verdict, debating competition, IIT Roorkee', note: 'Mar 2025' },
    { label: 'Winner', title: "Founder's Gambit, E-Summit, IIT BHU", note: 'Feb 2024' },
  ],
  certifications: [
    { label: 'DeepLearning.AI', title: 'Machine Learning Specialization', note: 'Feb 2026' },
    { label: 'DeepLearning.AI', title: 'Generative AI with LLMs', note: 'Dec 2025' },
    { label: 'AWS', title: 'Application Security with Bedrock Guardrails and GenAI', note: 'Aug 2026' },
  ],
  education: {
    degree: 'B.Tech, Computer Science & Engineering',
    school: 'Maharaja Agrasen Institute of Technology (GGSIPU), 2024 – 2028',
  },
  madeWith: [
    'Blender',
    'Free CC0 models and skies from Poly Haven',
    "Earth imagery from NASA's Blue Marble",
    'Original adaptive score in five movements',
  ],
};
