import { QueryClientProvider } from '@tanstack/react-query';
import { CoursesPage } from '../courses/CoursesPage.tsx';
import { queryClient } from '../data/query-client.ts';
import { COURSE } from '../data/server.ts';
import { SITE } from '../data/site.ts';
import { StageOnly } from '../lesson/StageOnly.tsx';
import { CoursePage } from './CoursePage.tsx';

export const App = () => (
    <QueryClientProvider client={queryClient}>
        <Page />
    </QueryClientProvider>
);

function Page() {
    // Pictures and videos of a lesson are taken of the stage alone.
    if (new URLSearchParams(location.search).has('frame')) return <StageOnly />;
    return COURSE || SITE ? <CoursePage /> : <CoursesPage />;
}
