// Journeys through the code, step by step: what the map calls flows.
import './numbered-steps.css';
import { type CodeMap, moduleOf } from '../../shared/course/modules.ts';
import { many } from '../../shared/format.ts';
import { placeOf, SourcePlace } from './statements.tsx';

type Flow = CodeMap['flows'][number];

type Props = {
    map: CodeMap;
    /** The name of the journey that is open; the first when none is given. */
    opened?: string;
    /** The modules of `map` have pages to link to. */
    linked?: boolean;
};

export function Journeys({ map, opened = map.flows[0]?.name, linked = true }: Props) {
    return map.flows.map((flow) => (
        <details key={flow.name} className="border-t border-rule" open={flow.name === opened}>
            <summary className="flex items-baseline justify-between gap-4 py-4 hover:text-accent">
                <h3 className="text-lg">{flow.name}</h3>
                <span className="flex-none text-xs text-ink-muted">{many(flow.steps.length, 'step')}</span>
            </summary>
            <ol className="numbered-steps">
                {flow.steps.map((step, index) => (
                    <li key={placeOf(step.source) + step.about} className="numbered-step">
                        <EnteredModule map={map} flow={flow} index={index} linked={linked} />
                        <p>{step.about}</p>
                        <SourcePlace source={step.source} />
                    </li>
                ))}
            </ol>
        </details>
    ));
}

/** The module a step is in, said only where the journey comes into it. */
function EnteredModule({ map, flow, index, linked }: { map: CodeMap; flow: Flow; index: number; linked: boolean }) {
    const moduleAt = (step?: Flow['steps'][number]) => step && moduleOf(map, step.source.file);
    const module = moduleAt(flow.steps[index]);
    if (!module || module.id === moduleAt(flow.steps[index - 1])?.id) return null;
    if (!linked) return <span className="text-xs">{module.name}</span>;
    return (
        <a className="text-xs no-underline" href={`#code/${module.id}`}>
            {module.name}
        </a>
    );
}
