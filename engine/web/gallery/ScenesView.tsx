import { type Film, stillTime } from '../../shared/lesson/film.ts';
import { useCourse } from '../data/course.ts';
import { useKindsOff, useSwitchKinds } from '../data/course-actions.ts';
import { useSceneExamples } from '../data/scenes.ts';
import { Still } from '../lesson/Still.tsx';
import { ActionError } from '../ui/ActionError.tsx';
import { Hint } from '../ui/Hint.tsx';
import { ViewHeader } from '../ui/ViewHeader.tsx';

type Kind = { type: string; group: string; question: string };

export function ScenesView() {
    const { documents } = useCourse();
    const examples = useSceneExamples();
    const switchKinds = useSwitchKinds();
    const off = useKindsOff(documents.course?.without ?? []);
    const turn = (kinds: string[], on: boolean) => switchKinds.mutate({ kinds, on });
    return (
        <div className="mx-auto flex max-w-[80rem] flex-col gap-8 pt-6">
            <ViewHeader
                title="Scenes"
                lead="Every kind of picture a lesson can put on the stage, each with an example. Turn off the ones you do not want, one by one or a group at once: your agent will not use them in new lessons."
            />
            <ActionError error={switchKinds.error} />
            {examples.isError && <Hint role="alert">The examples could not be read.</Hint>}
            {examples.data &&
                Object.entries(Object.groupBy(examples.data.kinds, ({ group }) => group)).map(([group, kinds = []]) => (
                    <Group key={group} name={group} kinds={kinds} film={examples.data.film} off={off} turn={turn} />
                ))}
        </div>
    );
}

type GroupProps = {
    name: string;
    kinds: Kind[];
    film: Film;
    off: string[];
    turn(kinds: string[], on: boolean): void;
};

function Group({ name, kinds, film, off, turn }: GroupProps) {
    const types = kinds.map(({ type }) => type);
    const onCount = types.filter((type) => !off.includes(type)).length;
    const isMixed = onCount > 0 && onCount < types.length;
    return (
        <section aria-label={name}>
            <div className="flex items-center gap-3 border-b border-rule pb-3">
                <input
                    type="checkbox"
                    aria-label={`All of ${name}`}
                    ref={(box) => {
                        if (box) box.indeterminate = isMixed;
                    }}
                    checked={onCount === types.length}
                    onChange={(event) => turn(types, event.target.checked)}
                />
                <h2>{name}</h2>
                <span className="text-sm text-ink-muted">
                    {onCount} of {types.length} on
                </span>
            </div>
            <div className="mt-6 d-grid grid-cols-[repeat(auto-fill,minmax(min(100%,30rem),1fr))] gap-x-6 gap-y-8">
                {kinds.map(({ type, question }) => (
                    <section key={type} className="group/kind" data-off={off.includes(type) || undefined}>
                        <div className="group-data-off/kind:opacity-35 group-data-off/kind:grayscale">
                            <Example film={film} kind={type} />
                        </div>
                        <label className="mt-3 flex cursor-pointer items-center gap-3">
                            <input
                                type="checkbox"
                                checked={!off.includes(type)}
                                onChange={(event) => turn([type], event.target.checked)}
                            />
                            <span className="font-code text-lg font-bold group-data-off/kind:text-ink-muted group-data-off/kind:line-through">
                                {type}
                            </span>
                        </label>
                        <p className="mt-1 text-sm">{question}</p>
                    </section>
                ))}
            </div>
        </section>
    );
}

/** All of the picture has arrived; of an exercise it is the last segment, the one with the answer. */
function Example({ film, kind }: { film: Film; kind: string }) {
    const segment = film.segments.findLast(({ scene }) => scene.type === kind);
    return segment && <Still film={film} time={stillTime(segment)} />;
}
