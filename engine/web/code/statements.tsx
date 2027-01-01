import type { ReactNode } from 'react';
import type { Source } from '../../shared/course/documents.ts';
import type { CodeMap } from '../../shared/course/modules.ts';

export const placeOf = ({ file, lines }: Source) => (lines ? `${file} ${lines[0]}-${lines[1]}` : file);

export const Path = ({ children }: { children: string }) => (
    <p className="font-code text-xs wrap-anywhere whitespace-pre-wrap text-ink-muted">{children}</p>
);

export const SourcePlace = ({ source }: { source: Source }) => <Path>{placeOf(source)}</Path>;

export function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="mb-2 text-sm tracking-normal text-ink-muted">{title}</h2>
            {children}
        </section>
    );
}

type Statement = { name?: string; about: string; source: Source };

export function Statements({ title, statements }: { title: string; statements: Statement[] }) {
    if (statements.length === 0) return null;
    return (
        <Section title={title}>
            {statements.map(({ name, about, source }) => (
                <div key={(name ?? '') + about} className="border-t border-rule py-3">
                    <p>
                        {name && <b>{name}</b>} {about}
                    </p>
                    <SourcePlace source={source} />
                </div>
            ))}
        </Section>
    );
}

export function Terms({ title, terms }: { title: string; terms: CodeMap['terms'] }) {
    if (terms.length === 0) return null;
    return (
        <Section title={title}>
            <dl>
                {terms.map(({ word, means }) => (
                    <div
                        key={word}
                        className="d-grid gap-x-6 border-t border-rule py-3 sm:grid-cols-[10rem_minmax(0,1fr)]"
                    >
                        <dt className="font-code text-sm wrap-anywhere">{word}</dt>
                        <dd>{means}</dd>
                    </div>
                ))}
            </dl>
        </Section>
    );
}

export function NotWorkedOut({ unknown }: { unknown: string[] }) {
    if (unknown.length === 0) return null;
    return (
        <Section title="Not worked out">
            {unknown.map((each) => (
                <p key={each} className="border-t border-rule py-3">
                    {each}
                </p>
            ))}
        </Section>
    );
}
