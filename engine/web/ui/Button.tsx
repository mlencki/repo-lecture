import type { ComponentProps } from 'react';

const SHAPE =
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md whitespace-nowrap disabled:cursor-default';

const LOOKS = {
    plain: 'min-h-control border border-rule bg-panel px-4 text-ink no-underline hover:not-disabled:bg-lit disabled:text-ink-dim',
    /** What a view is there to be pressed for: one at a time. */
    main: 'min-h-control border border-accent bg-accent px-4 font-bold text-ground no-underline disabled:border-rule disabled:bg-lit disabled:text-ink-dim',
    /** A word in the text: for what is done often and needs no weight. */
    quiet: 'min-h-8 border-0 bg-transparent px-0 text-sm text-ink-muted underline underline-offset-4 hover:not-disabled:text-ink disabled:text-ink-dim',
    icon: 'size-control flex-none border border-rule bg-panel p-0 text-ink hover:not-disabled:bg-lit disabled:text-ink-dim',
};

export type Look = keyof typeof LOOKS;

export const buttonClasses = (look: Look = 'plain') => `${SHAPE} ${LOOKS[look]}`;

type Props = Omit<ComponentProps<'button'>, 'className'> & { look?: Look };

export const Button = ({ look, type = 'button', ...rest }: Props) => (
    <button type={type} className={buttonClasses(look)} {...rest} />
);
