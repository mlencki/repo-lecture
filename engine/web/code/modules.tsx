import type { CodeMap } from '../../shared/course/modules.ts';
import { NamedLink } from '../ui/NamedLink.tsx';
import { Path } from './statements.tsx';

type Module = CodeMap['modules'][number];

export function LinkedModules({ modules, sizes }: { modules: Module[]; sizes: Record<string, number> }) {
    const largest = Math.max(1, ...Object.values(sizes));
    return modules.map(({ id, name, about }) => (
        <div
            key={id}
            className="d-grid items-baseline gap-x-6 gap-y-1 border-t border-rule py-4 sm:grid-cols-[minmax(0,1fr)_auto]"
        >
            <h3 className="text-lg">
                <NamedLink href={`#code/${id}`}>{name}</NamedLink>
            </h3>
            {sizes[id] !== undefined && <Size lines={sizes[id]} largest={largest} />}
            <p className="sm:col-span-full">{about}</p>
        </div>
    ));
}

/** The modules inside one that was studied closer. They have no pages, so each says where it lies. */
export function InnerModules({ modules }: { modules: Module[] }) {
    return modules.map(({ id, name, about, paths }) => (
        <div key={id} className="flex flex-col gap-1 border-t border-rule py-4">
            <h3 className="text-lg">{name}</h3>
            <p>{about}</p>
            <Path>{paths.join('  ')}</Path>
        </div>
    ));
}

function Size({ lines, largest }: { lines: number; largest: number }) {
    return (
        <span className="d-grid grid-cols-[5.5rem_7.5rem] items-center gap-3 text-xs text-ink-muted">
            <i>
                <b
                    className="flex h-2 min-w-[2px] rounded-sm bg-accent"
                    style={{ width: `${(100 * lines) / largest}%` }}
                />
            </i>
            {roundedCount(lines)} {lines === 1 ? 'line' : 'lines'}
        </span>
    );
}

/** As one says it: 412, 3,400, 128 thousand. */
const roundedCount = (count: number) =>
    count < 10_000 ? count.toLocaleString('en') : `${Math.round(count / 1000)} thousand`;
