import type { CodeMap } from '../../shared/course/modules.ts';
import { isOpen } from '../../shared/course/requests.ts';
import type { CourseState } from '../../shared/course/state.ts';
import { useCourse } from '../data/course.ts';
import { TOPICS, type TopicId } from './topics.tsx';

type Props = {
    map: CodeMap;
    /** The page that is open: a topic, a module, or the overview when empty. */
    page: string;
};

export function Contents({ map, page }: Props) {
    const course = useCourse();
    return (
        <nav
            className="flex flex-none gap-1 overflow-auto max-lg:pb-2 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:flex-col lg:pt-6"
            aria-label="The code"
        >
            <ContentsLink to="" current={page === ''} name="Overview" />
            {(Object.keys(TOPICS) as TopicId[]).map((id) => {
                const count = TOPICS[id].count(map);
                return (
                    count > 0 && (
                        <ContentsLink key={id} to={id} current={page === id} name={TOPICS[id].title} note={count} />
                    )
                );
            })}
            <h2 className="mx-3 mt-4 mb-2 text-sm tracking-normal text-ink-muted max-lg:hidden">Its parts</h2>
            {map.modules.map(({ id, name }) => (
                <ContentsLink key={id} to={id} current={page === id} name={name} note={depthOf(course, id)} />
            ))}
        </nav>
    );
}

/** How closely a module was studied, when that is more than the map of the whole did. */
function depthOf({ queue, moduleMaps }: CourseState, module: string): string | undefined {
    const isStudied = queue.some(
        (request) => isOpen(request) && request.kind === 'refresh-map' && request.module === module,
    );
    if (isStudied) return 'in line';
    return moduleMaps[module] ? 'in depth' : undefined;
}

type LinkProps = { to: string; current: boolean; name: string; note?: string | number };

function ContentsLink({ to, current, name, note }: LinkProps) {
    return (
        <a
            className="flex flex-none items-baseline justify-between gap-3 rounded-md px-3 py-1 text-ink-muted no-underline hover:text-ink aria-[current]:bg-lit aria-[current]:text-ink"
            href={to ? `#code/${to}` : '#code'}
            aria-current={current ? 'page' : undefined}
        >
            {name}
            {note !== undefined && <span className="flex-none text-xs text-ink-muted">{note}</span>}
        </a>
    );
}
