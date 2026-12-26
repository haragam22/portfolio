// Technical writing, newest first. Add an entry here and About lists it.
export interface Article {
  title: string;
  summary: string;
  published: string;
  publication: string;
  href: string;
}

export const AVYAKT_ARTICLE: Article = {
  title: 'What If a Portfolio Was a Film?',
  summary:
    'The making of Avyakt: three worlds, an adaptive musical score, and an experiment in interactive storytelling.',
  published: 'December 2026',
  publication: 'Medium',
  href: 'https://medium.com/@haragam.22/what-if-a-portfolio-was-a-film-cd112717a403',
};
export const AVYAKT_SOURCE = 'https://github.com/haragam22/portfolio';

export const WRITING: readonly Article[] = [AVYAKT_ARTICLE];
