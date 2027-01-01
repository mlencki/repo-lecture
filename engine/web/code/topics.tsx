// The pages of the code view that are about one topic through all of the code. No module has an id like theirs.
import type { ReactNode } from 'react';
import type { CodeMap } from '../../shared/course/modules.ts';
import { Journeys } from './Journeys.tsx';
import { Section, Statements, Terms } from './statements.tsx';

type Topic = {
    title: string;
    /** How many things there are to say; without any the topic has no page. */
    count(map: CodeMap): number;
    /** `number` counts from 1 and names the one of them that the address leads to. */
    show(map: CodeMap, number: number): ReactNode;
};

export const TOPICS = {
    '~journeys': {
        title: 'Journeys',
        count: (map) => map.flows.length,
        show: (map, number) => (
            <Section title="Step by step through the code">
                <Journeys map={map} opened={map.flows[number - 1]?.name} />
            </Section>
        ),
    },
    '~starts': {
        title: 'Where it starts',
        count: (map) => map.entries.length,
        show: (map) => <Statements title="Every way in" statements={map.entries} />,
    },
    '~care': {
        title: 'Where care is needed',
        count: (map) => map.risks.length,
        show: (map) => <Statements title="What to know before a change" statements={map.risks} />,
    },
    '~words': {
        title: 'Its words',
        count: (map) => map.terms.length,
        show: (map) => <Terms title="What they mean here" terms={map.terms} />,
    },
} satisfies Record<string, Topic>;

export type TopicId = keyof typeof TOPICS;

export const isTopic = (page: string): page is TopicId => Object.hasOwn(TOPICS, page);
