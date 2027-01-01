import { SITE } from '../data/site.ts';
import logo from '../logo.svg';

/** The list of courses, also when there is only one. A site has no list: there it is the tool the site was made with. */
export const HOME = SITE ? 'https://github.com/mlencki/repo-lecture' : '/?all';

export const Logo = () => (
    <a
        className="flex items-center gap-2 font-semibold text-ink no-underline"
        href={HOME}
        title={SITE ? 'Made with repo-lecture' : 'All courses'}
    >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <use href={`${logo}#mark`} />
        </svg>
        <span className="max-sm:sr-only">repo-lecture</span>
    </a>
);
