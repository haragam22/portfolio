import type { Command } from './parse';
import { CONTACT } from '../../lib/site';

// Maps a parsed command to an effect. Navigation targets are fixed internal routes.

export type Effect =
  { kind: 'navigate'; href: string } | { kind: 'print'; lines: readonly string[] } | { kind: 'clear' };

export const HELP_LINES: readonly string[] = [
  'whoami            who I am, in two lines',
  'work              every project',
  'open <project>    a case study, e.g. open karigar',
  'resume [genai]    the résumé (ML security by default)',
  'contact           email, LinkedIn, GitHub',
  'hire              the Work with me form',
  'search <words>    find projects by text',
  'clear             clear this panel',
];

export function execute(cmd: Command): Effect {
  switch (cmd.name) {
    case 'help':
      return { kind: 'print', lines: HELP_LINES };
    case 'whoami':
      return {
        kind: 'print',
        lines: [
          'Har Agam Deep Singh. AI engineer, B.Tech CSE at MAIT, Delhi.',
          'I build AI agents, then attack and defend them.',
        ],
      };
    case 'work':
      return { kind: 'navigate', href: '/work' };
    case 'open':
      return { kind: 'navigate', href: `/work/${encodeURIComponent(cmd.id)}` };
    case 'resume':
      return { kind: 'navigate', href: cmd.version === 'mlsec' ? '/resume-mlsec.pdf' : '/resume-genai.pdf' };
    case 'contact':
      return {
        kind: 'print',
        lines: [
          `email     ${CONTACT.email}`,
          `linkedin  ${CONTACT.linkedinLabel}`,
          `github    ${CONTACT.githubLabel}`,
        ],
      };
    case 'hire':
      return { kind: 'navigate', href: '/work-with-me' };
    case 'search':
      return { kind: 'navigate', href: `/work?q=${encodeURIComponent(cmd.text)}` };
    case 'clear':
      return { kind: 'clear' };
  }
}
