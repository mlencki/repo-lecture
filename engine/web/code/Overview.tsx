import type { CodeMap } from '../../shared/course/modules.ts';
import { useCourse } from '../data/course.ts';
import { useRequestWork } from '../data/course-actions.ts';
import { ActionButton } from '../ui/ActionButton.tsx';
import { TellAgent } from '../ui/TellAgent.tsx';
import { ViewHeader } from '../ui/ViewHeader.tsx';
import { LinkedModules } from './modules.tsx';
import { NotWorkedOut, Section } from './statements.tsx';

export function Overview({ map }: { map: CodeMap }) {
    const { documents, sizes } = useCourse();
    const request = useRequestWork();
    return (
        <>
            <ViewHeader
                title="The code"
                lead={map.summary ?? 'As your agent understood it.'}
                actions={
                    documents.programme ? (
                        <ActionButton action={request} onPress={() => request.mutate({ kind: 'refresh-map' })}>
                            Study the code again
                        </ActionButton>
                    ) : (
                        <ActionButton action={request} onPress={() => request.mutate({ kind: 'revise-programme' })}>
                            Looks right, make a plan
                        </ActionButton>
                    )
                }
            />
            <Section title="Its parts">
                <LinkedModules modules={map.modules} sizes={sizes} />
            </Section>
            <NotWorkedOut unknown={map.unknown} />
            <TellAgent
                kind="refresh-map"
                label="Something wrong or missing?"
                hint="Tell your agent what it got wrong about the code"
                placeholder="Carts are filled by the mobile app, not here…"
            />
        </>
    );
}
