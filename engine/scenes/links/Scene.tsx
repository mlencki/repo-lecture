import type { SceneProps } from '../index.ts';
import { Enlarged } from '../parts/Enlarged.tsx';
import { moment, rise } from '../parts/motion.ts';
import { roomFor } from '../parts/room.ts';
import type { Sizes } from '../parts/sizes.ts';
import { heightOfText, rowsOf, widthOf } from '../parts/text.ts';
import { siteOf } from './schema.ts';
import './links.css';

const SIZES = {
    title: { size: 32, line: 42, weight: 600 },
    site: { size: 24, line: 36, mono: true },
    why: { size: 24, line: 36 },
    between: 28,
} satisfies Sizes;
const HEAD = 44;

export function Scene({ scene, segment, time }: SceneProps<'links'>) {
    const room = roomFor(SIZES, (width) =>
        scene.links.reduce((sum, { title, url, why = '' }) => {
            const beside = width - widthOf(siteOf(url), SIZES.site) - SIZES.between;
            return sum + 39 + heightOfText(title, width, SIZES.title) + rowsOf(why, beside, SIZES.why) * SIZES.why.line;
        }, HEAD),
    );
    return (
        <Enlarged room={room} className="links">
            <div className="eyebrow">{scene.heading}</div>
            {scene.links.map((link, index) => (
                <a
                    key={index}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    style={rise(time, moment(segment, index / scene.links.length))}
                >
                    <b>{link.title}</b>
                    <code>{siteOf(link.url)}</code>
                    {link.why && <span>{link.why}</span>}
                </a>
            ))}
        </Enlarged>
    );
}
