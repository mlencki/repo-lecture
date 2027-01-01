import { AgentPanel } from '../agent/AgentPanel.tsx';
import { useCourse } from '../data/course.ts';
import { SITE } from '../data/site.ts';
import { Icon } from '../ui/Icon.tsx';
import { Popover } from '../ui/Popover.tsx';
import { StatusMark } from '../ui/Status.tsx';
import { agentStatus } from '../ui/status.ts';
import { Logo } from './Logo.tsx';
import { type Place, useHash } from './place.ts';
import { ThemeChoice } from './ThemeChoice.tsx';

export const Header = ({ place }: { place?: Place }) => (
    <header className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <Logo />
        <span className="min-w-0 truncate font-semibold before:mr-3 before:font-normal before:text-ink-muted before:content-['/']">
            {useCourse().name}
        </span>
        <Tabs view={place?.view} />
        <div className="ml-auto flex min-w-0 items-center gap-2">
            {!SITE && <AgentButton />}
            <Settings />
        </div>
    </header>
);

function Tabs({ view }: { view?: Place['view'] }) {
    const { step, documents, notes } = useCourse();
    const hash = useHash();
    const hasPlan = !step || step === 'plan';
    const isInCourse = view === 'lesson' || (step === 'plan' && view === 'plan');
    return (
        <nav className="flex min-w-0 flex-wrap gap-1" aria-label="Parts of the course">
            {hasPlan ? (
                // Until there is something to watch the course is its plan, which then needs no tab of its own.
                // Pressed there it leads to where the viewer is: another place would take what they have begun on this one.
                <Tab to={isInCourse ? hash : 'course'} isCurrent={isInCourse}>
                    Course
                </Tab>
            ) : (
                <Tab to="start" isCurrent={view === 'start'}>
                    Start
                </Tab>
            )}
            {!SITE && !step && (
                <Tab to="plan" isCurrent={view === 'plan'}>
                    Plan
                </Tab>
            )}
            {documents.map && (
                <Tab to="code" isCurrent={view === 'code'}>
                    Code
                </Tab>
            )}
            {!SITE && notes.length > 0 && (
                <Tab to="notes" isCurrent={view === 'notes'}>
                    Notes
                </Tab>
            )}
        </nav>
    );
}

const Tab = ({ to, isCurrent, children }: { to: string; isCurrent: boolean; children: string }) => (
    <a
        className="rounded-md px-3 py-2 text-ink-muted no-underline hover:text-ink aria-[current]:bg-lit aria-[current]:text-ink"
        href={`#${to}`}
        aria-current={isCurrent ? 'page' : undefined}
    >
        {children}
    </a>
);

function AgentButton() {
    const { mark, text } = agentStatus(useCourse());
    return (
        <Popover
            id="agent"
            button={
                <>
                    <StatusMark mark={mark} />
                    <span className="truncate">
                        <span className="sr-only">Your agent: </span>
                        {text}
                    </span>
                </>
            }
        >
            <AgentPanel />
        </Popover>
    );
}

const Settings = () => (
    <Popover id="settings" label="Settings" button={<Icon name="cog" />}>
        {!SITE && (
            <>
                <SettingsLink to="profile" icon="person">
                    About you
                </SettingsLink>
                <SettingsLink to="scenes" icon="picture">
                    Scenes
                </SettingsLink>
            </>
        )}
        <ThemeChoice />
    </Popover>
);

const SettingsLink = ({ to, icon, children }: { to: string; icon: 'person' | 'picture'; children: string }) => (
    <a className="flex items-center gap-3 rounded-md px-3 py-2 text-ink no-underline hover:bg-lit" href={`#${to}`}>
        <span className="flex text-ink-muted">
            <Icon name={icon} />
        </span>
        {children}
    </a>
);
