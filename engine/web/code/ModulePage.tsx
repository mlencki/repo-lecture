// One module: what the map of the whole says of it, and what its own map adds once the agent studied it closer.

import type { Source } from '../../shared/course/documents.ts';
import { type CodeMap, moduleOf } from '../../shared/course/modules.ts';
import { useCourse } from '../data/course.ts';
import { useRequestWork } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { NamedLink } from '../ui/NamedLink.tsx';
import { ViewHeader } from '../ui/ViewHeader.tsx';
import { Journeys } from './Journeys.tsx';
import { InnerModules } from './modules.tsx';
import { NotWorkedOut, Path, Section, Statements, Terms } from './statements.tsx';

type Props = { map: CodeMap; module: CodeMap['modules'][number] };

export function ModulePage({ map, module }: Props) {
    const moduleMap = useCourse().moduleMaps[module.id] as CodeMap | undefined;
    const request = useRequestWork();
    const inModule = <Item extends { source: Source }>(items: Item[]) =>
        items.filter(({ source }) => moduleOf(map, source.file)?.id === module.id);
    return (
        <>
            <ViewHeader
                title={module.name}
                lead={moduleMap?.summary ?? module.about}
                actions={
                    <ActionButton
                        action={request}
                        onPress={() => request.mutate({ kind: 'refresh-map', module: module.id })}
                    >
                        {moduleMap ? 'Study it again' : 'Study this part closer'}
                    </ActionButton>
                }
            />
            {moduleMap && moduleMap.modules.length > 0 && (
                <Section title="What it is made of">
                    <InnerModules modules={moduleMap.modules} />
                </Section>
            )}
            <Statements
                title="Where it starts"
                statements={[...inModule(map.entries), ...(moduleMap?.entries ?? [])]}
            />
            {moduleMap && moduleMap.flows.length > 0 && (
                <Section title="Journeys inside it">
                    <Journeys map={moduleMap} linked={false} />
                </Section>
            )}
            <JourneysThrough map={map} passes={(flow) => inModule(flow.steps).length > 0} />
            <Statements
                title="Where care is needed"
                statements={[...inModule(map.risks), ...(moduleMap?.risks ?? [])]}
            />
            <Terms title="Its words" terms={moduleMap?.terms ?? []} />
            <NotWorkedOut unknown={moduleMap?.unknown ?? []} />
            <Section title="Where it lies">
                {module.paths.map((path) => (
                    <Path key={path}>{path}</Path>
                ))}
            </Section>
        </>
    );
}

function JourneysThrough({ map, passes }: { map: CodeMap; passes(flow: CodeMap['flows'][number]): boolean }) {
    if (!map.flows.some(passes)) return null;
    return (
        <Section title="Journeys that pass through it">
            {map.flows.map(
                (flow, index) =>
                    passes(flow) && (
                        <p key={flow.name} className="border-t border-rule py-3">
                            <NamedLink href={`#code/~journeys/${index + 1}`}>{flow.name}</NamedLink>
                        </p>
                    ),
            )}
        </Section>
    );
}
