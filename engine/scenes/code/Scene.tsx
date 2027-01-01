import type { SceneProps } from '../index.ts';
import { sameBut } from '../parts/before.ts';
import { CodeBlock } from '../parts/CodeBlock.tsx';
import { arrive } from '../parts/motion.ts';
import { Steps } from '../parts/Steps.tsx';
import { widthOf } from './schema.ts';

/** A file with the lines being spoken about lit; beside it, when given, the path of what is happening. */
export function Scene({ scene, segment, before, film, time }: SceneProps<'code'>) {
    // The light travels within a file, and the mark within a path, whatever file its step was in.
    const code = before?.scene.type === 'code' ? before.scene : undefined;
    const was = code?.file === scene.file ? code : undefined;
    const path = sameBut(scene.path, code?.path, 'at');
    const move = arrive(segment, time);
    return (
        <>
            {/* Under a path that goes on into another file the stage does not fade, so the code comes up by itself. */}
            <div style={{ opacity: path && !was ? move : 1 }}>
                <CodeBlock
                    excerpt={scene}
                    was={was}
                    move={move}
                    lines={film.code[scene.file].lines}
                    width={widthOf(scene)}
                />
            </div>
            {scene.path && <Steps path={scene.path} was={path} move={move} />}
        </>
    );
}
