import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { ARTICLES } from '../../shared/generated/articles';
import { useSiteText } from '../lib/siteText';
import { Title } from './Title';
import { articlePath, formatArticleDate } from '../../shared/articles';

/** The latest articles, below the finds. Loaded separately because the articles carry their full text. */
export function HomeJournal() {
  const text = useSiteText();
  const latest = ARTICLES.filter(a => !a.draft).slice(0, 3);
  if (!latest.length) return null;
  return (
    <section className="home-section" aria-labelledby="journal-title">
      <div className="section-head">
        <h2 id="journal-title"><Title>{text.homeJournalTitle}</Title></h2>
        <Link to="/articles" className="text-link">All articles <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <ul className={`reads reads--${latest.length}`}>
        {latest.map(a => (
          <li key={a.slug} className="read">
            {a.image && <img src={a.image} alt="" loading="lazy" decoding="async" />}
            <div>
              <p className="card-eyebrow">{formatArticleDate(a.date)} · {a.readingMinutes} min read</p>
              <h3><Link to={articlePath(a.slug)}>{a.title}</Link></h3>
              <p>{a.description}</p>
              <span className="text-link" aria-hidden="true">Read <ArrowRight size={16} /></span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
