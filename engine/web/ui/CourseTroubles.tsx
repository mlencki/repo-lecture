import type { CourseState } from '../../shared/course/state.ts';
import { canWatch } from '../data/lesson-rules.ts';
import { Hint } from './Hint.tsx';
import { describeTrouble } from './status.ts';

export function CourseTroubles({ course: { troubles, lessons } }: { course: CourseState }) {
    return troubles.map((trouble) => (
        <Hint key={trouble} role="status">
            {describeTrouble(trouble, { hasLessons: lessons.some(canWatch) })}
        </Hint>
    ));
}
