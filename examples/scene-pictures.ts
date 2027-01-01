// Takes the pictures of docs/scenes.md anew, from the demo course as AGENTS.md sets it up:
// docker compose run --rm -T -v ./docs/pictures/scenes:/app/docs/pictures/scenes app node examples/scene-pictures.ts
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';

const LESSON = '01-02-every-scene';
const STILLS = `courses/demo/drafts/${LESSON}/stills`;
const PICTURES = 'docs/pictures/scenes';

type Lesson = { segments: { scene?: { type: string } }[] };

execFileSync('lecture', ['stills', '--course', 'demo', LESSON], { stdio: 'inherit' });
const { segments }: Lesson = JSON.parse(readFileSync(`courses/demo/lessons/${LESSON}.json`, 'utf8'));
for (const picture of readdirSync(PICTURES)) rmSync(`${PICTURES}/${picture}`);
for (const kind of new Set(segments.flatMap(({ scene }) => scene?.type ?? []))) {
    const segmentNumber = segments.findIndex(({ scene }) => scene?.type === kind) + 1;
    const still = `${STILLS}/${String(segmentNumber).padStart(2, '0')}.png`;
    execFileSync('ffmpeg', ['-v', 'error', '-i', still, '-quality', '85', `${PICTURES}/${kind}.webp`]);
}
