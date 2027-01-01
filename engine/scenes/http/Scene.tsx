import type { CSSProperties, ReactNode } from 'react';
import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { widest } from '../parts/text.ts';
import './http.css';

function Message({
    kind,
    line,
    headers,
    body,
    style,
}: {
    kind: string;
    line: ReactNode;
    headers?: string[];
    body?: string;
    style: CSSProperties;
}) {
    return (
        <div className={`box ${kind}`} style={style}>
            <div className="eyebrow">{kind}</div>
            <div className="line">{line}</div>
            {headers?.map((header, index) => (
                <div className="header" key={index}>
                    {header}
                </div>
            ))}
            {body && <pre>{body}</pre>}
        </div>
    );
}

const SIZES = { line: { size: 24, line: 32, mono: true }, between: 40 } satisfies Sizes;
const [SIDES, HEAD] = [74, 146];

/** A request, and half through the voice the response to it. */
export function Scene({ scene, segment, time }: SceneProps<'http'>) {
    const { request, response } = scene;
    const linesOf = ({ headers = [], body = '' }: { headers?: string[]; body?: string }) => [
        ...headers,
        ...body.split('\n'),
    ];
    const lines = [linesOf(request), linesOf(response)];
    const widestLine = widest([`${request.method} ${request.path}`, ...lines.flat()], SIZES.line);
    const height = HEAD + Math.max(...lines.map((each) => each.length)) * SIZES.line.line + 28;
    const room = roomFor(SIZES, (width) => ((width - SIZES.between) / 2 < widestLine + SIDES ? Infinity : height));
    return (
        <Enlarged room={room} className="http">
            <Message
                kind="request"
                style={rise(time, segment.start)}
                line={
                    <>
                        <b>{request.method}</b> {request.path}
                    </>
                }
                headers={request.headers}
                body={request.body}
            />
            <Message
                kind="response"
                style={rise(time, moment(segment, 0.5))}
                line={<b>{response.status}</b>}
                headers={response.headers}
                body={response.body}
            />
        </Enlarged>
    );
}
