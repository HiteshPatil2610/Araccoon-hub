import { PRIVACY_INTRO, PRIVACY_META, PRIVACY_SECTIONS, PRIVACY_UPDATED } from '../../shared/privacy';
import { PublicPage } from '../components/PublicPage';
import { Title } from '../components/Title';
import { usePageMeta } from '../lib/pageMeta';
import { useSiteText } from '../lib/siteText';

const updated = new Date(`${PRIVACY_UPDATED}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function PrivacyPage() {
  usePageMeta(PRIVACY_META.title, PRIVACY_META.description);
  const { privacyEmail } = useSiteText();
  return (
    <PublicPage>
      <h1 className="text-[clamp(56px,7vw,110px)]"><Title>Privacy</Title></h1>
      <p className="mt-4 max-w-[65ch] text-lg">{PRIVACY_INTRO}</p>
      <p className="mt-2 text-sm text-muted-fg">Updated {updated}</p>
      <div className="article-body max-w-[65ch] mt-6">
        {PRIVACY_SECTIONS.map(({ title, text, list }) => (
          <section key={title}>
            <h2>{title}</h2>
            {text.map(t => <p key={t} className="mt-3">{t}</p>)}
            {list && <ul className="mt-3">{list.map(i => <li key={i}>{i}</li>)}</ul>}
          </section>
        ))}
        {privacyEmail && <section><h2>Questions</h2><p className="mt-3">Write to <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>.</p></section>}
      </div>
    </PublicPage>
  );
}
