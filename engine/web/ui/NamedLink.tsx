/** It looks like a name until it is pointed at. */
export const NamedLink = ({ href, children }: { href: string; children: string }) => (
    <a className="text-inherit no-underline hover:text-accent" href={href}>
        {children}
    </a>
);
