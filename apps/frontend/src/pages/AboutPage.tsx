import { Card } from '../components/ui/Card';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useTranslation } from '../hooks/useTranslation';

const CONTRIBUTORS = [
  { login: 'Bedelo', github: 'https://github.com/bedelo' },
  { login: 'elz42', github: 'https://github.com/elz42' },
  { login: 'shiftwavedev', github: 'https://github.com/shiftwavedev' },
  { login: 'Yassop9', github: 'https://github.com/Yassop9' },
  { login: 'yavpar', github: 'https://github.com/yavpar' },
];

function getInitials(login: string) {
  return login.slice(0, 2).toUpperCase();
}

/**
 * About page with project information and team
 */
export function AboutPage() {
  const { t } = useTranslation();
  useDocumentTitle(t('pages.about.title') as string);

  return (
    <div className="flex-1 bg-game-base">
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        {/* Page heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold font-display text-game-primary tracking-tight">
            {t('pages.about.title')}
          </h1>
        </div>

        {/* Project description */}
        <Card variant="bordered" className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-game-accent font-mono border border-game-accent/30 bg-game-accent/10 rounded px-2 py-0.5">
              42 School
            </span>
            <h2 className="text-xl font-bold font-display text-game-primary">
              {t('pages.about.project.title')}
            </h2>
          </div>
          <p className="text-game-secondary leading-relaxed">{t('pages.about.project.body')}</p>
        </Card>

        {/* Team */}
        <Card variant="bordered" className="p-6">
          <h2 className="text-lg font-bold font-display text-game-primary mb-1">
            {t('pages.about.team.title')}
          </h2>
          <p className="text-sm text-game-muted mb-5">{t('pages.about.team.subtitle')}</p>

          <div className="flex flex-wrap gap-3">
            {CONTRIBUTORS.map((c) => (
              <a
                key={c.login}
                href={c.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-game-border bg-game-elevated hover:border-game-accent/50 hover:bg-game-accent/5 transition-colors group"
              >
                <span className="w-7 h-7 rounded-full bg-game-accent/20 text-game-accent text-xs font-bold font-mono flex items-center justify-center shrink-0 group-hover:bg-game-accent/30 transition-colors">
                  {getInitials(c.login)}
                </span>
                <span className="text-sm font-medium text-game-primary font-mono">{c.login}</span>
              </a>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
