import { OWNER, CAREER, SPECIALISATION, CONTACT } from './site';
import type { Project } from './projectSchema';
export const education =
  'B.Tech in Computer Science and Engineering, Maharaja Agrasen Institute of Technology (GGSIPU)';
export const profile = (site: URL) => ({
  name: OWNER,
  focus: SPECIALISATION,
  career: CAREER,
  education,
  website: site.href,
  github: CONTACT.github,
  linkedin: CONTACT.linkedin,
  resume: new URL('/resume', site).href,
  contact: new URL('/work-with-me', site).href,
});
export const recordFor = (p: Project, site: URL) => ({
  id: p.id,
  title: p.title,
  summary: p.oneLiner,
  role: p.role,
  contribution: p.contribution,
  topics: p.tags,
  url: new URL('/work/' + p.id, site).href,
  repository: p.links.github,
  demo: p.links.demo,
});
export function graph(
  url: URL,
  name: string,
  description: string,
  projects: Project[],
  article?: { published: string; updated?: string | undefined },
) {
  const root = url.origin + '/',
    person = { '@id': root + '#person' },
    site = { '@id': root + '#website' };
  const about = url.pathname === '/about',
    list = url.pathname === '/work';
  const project = projects.find((p) => url.pathname === '/work/' + p.id);
  const work = { '@id': url.href + '#work' };
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...person,
        '@type': 'Person',
        name: OWNER,
        url: root,
        sameAs: [CONTACT.github, CONTACT.linkedin],
        knowsAbout: SPECIALISATION.split(' · '),
      },
      { ...site, '@type': 'WebSite', name: 'Avyakt', url: root, author: person },
      {
        '@id': url.href + '#page',
        '@type': about ? 'ProfilePage' : article ? 'TechArticle' : 'WebPage',
        name,
        description,
        url: url.href,
        isPartOf: site,
        author: person,
        mainEntity: about ? person : project || list ? work : undefined,
        headline: article ? name : undefined,
        datePublished: article?.published,
        dateModified: article?.updated,
      },
      ...(list
        ? [
            {
              ...work,
              '@type': 'ItemList',
              itemListElement: projects.map((p, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: p.title,
                url: recordFor(p, url).url,
              })),
            },
          ]
        : []),
      ...(project
        ? [
            {
              ...work,
              '@type': project.links.github ? 'SoftwareSourceCode' : 'CreativeWork',
              name: project.title,
              url: url.href,
              description: project.oneLiner,
              contributor: person,
              codeRepository: project.links.github,
              keywords: project.tags,
            },
          ]
        : []),
    ],
  }).replaceAll('<', '\\u003c');
}
