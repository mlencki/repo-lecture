import type { SceneProps } from '../index.ts';
import { Legend } from '../parts/Legend.tsx';
import { emphasis, pointing } from '../parts/pointing.ts';
import { ROOM } from '../parts/room.ts';
import './picture.css';

export function Scene({ scene, segment, before, film, time }: SceneProps<'picture'>) {
    const { file, shows, spots, others } = scene;
    const picture = film.pictures?.[file];
    const { width, height } = picture ?? { width: 1, height: 1 };
    // As large as the room lets it be: a drawing of lines stays sharp, one of points is made at most twice as large.
    const scale = Math.min(
        (spots.length ? 1190 : 1700) / width,
        570 / height,
        /\.svg$/i.test(file) ? Number.POSITIVE_INFINITY : 2,
    );
    const { drawn } = pointing({ scene, segment, before, time }, others.length ? others.length + 1 : spots.length);
    if (others.length) {
        const all = [{ file, label: scene.label }, ...others];
        const across = all.length <= 5 ? all.length : Math.ceil(all.length / 2);
        const cell = { width: (ROOM.width - 24 * (across - 1)) / across, height: all.length > across ? 310 : 480 };
        return (
            <div className="pictures">
                <div className="row-of-pictures" style={{ gridTemplateColumns: `repeat(${across}, ${cell.width}px)` }}>
                    {all.map((each, index) => {
                        const one = film.pictures?.[each.file] ?? { data: undefined, width: 1, height: 1 };
                        const fit = Math.min((cell.width - 32) / one.width, (cell.height - 90) / one.height, 3);
                        const pointed = drawn(index);
                        return (
                            <figure
                                key={index}
                                data-lit={pointed.lit}
                                style={{
                                    height: cell.height,
                                    transform: pointed.come.transform,
                                    opacity: emphasis(pointed),
                                }}
                            >
                                <img
                                    src={one.data}
                                    alt={each.label}
                                    width={one.width * fit}
                                    height={one.height * fit}
                                />
                                <figcaption>
                                    {each.label}
                                    <code>{each.file.slice(each.file.lastIndexOf('/') + 1)}</code>
                                </figcaption>
                            </figure>
                        );
                    })}
                </div>
                <p>{shows}</p>
            </div>
        );
    }
    return (
        <div className="picture" data-alone={spots.length === 0}>
            <figure>
                <div className="sheet">
                    <div>
                        <img src={picture?.data} alt={shows} width={width * scale} height={height * scale} />
                        {spots.map((spot, index) => (
                            <span
                                key={index}
                                className="badge"
                                style={{ left: `${spot.x}%`, top: `${spot.y}%`, opacity: emphasis(drawn(index)) }}
                            >
                                {index + 1}
                            </span>
                        ))}
                    </div>
                </div>
                <figcaption>
                    {shows} <code>{file}</code>
                </figcaption>
            </figure>
            {spots.length > 0 && <Legend items={spots} drawn={drawn} />}
        </div>
    );
}
