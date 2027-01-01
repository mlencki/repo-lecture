import type { ComponentProps } from 'react';

/** What is said by the way. */
export const Hint = (props: Omit<ComponentProps<'p'>, 'className'>) => <p className="text-ink-muted" {...props} />;
