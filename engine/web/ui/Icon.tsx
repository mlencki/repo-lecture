const PATHS = {
    play: 'M7 4v16l13-8z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    whole: 'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z',
    cog: 'M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9-2.6-.5v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8zM12 9.1a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20c0-4 3.6-6.4 8-6.4s8 2.4 8 6.4z',
    list: 'M4 5h3v3H4zM10 5.5h10v2H10zM4 10.5h3v3H4zM10 11h10v2H10zM4 16h3v3H4zM10 16.5h10v2H10z',
    picture:
        'M3 5h18v14H3zM5 7v8.6l4.2-4.4 3.4 3.4 2.6-2.4 3.8 3.6V7zM15.5 8.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z',
    palette:
        'M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.8 0-1.4-1-1.7-1-2.8 0-.9.7-1.4 1.6-1.4H17a4 4 0 0 0 4-4c0-4.5-4-8-9-8zM7 10a1.4 1.4 0 1 1 0 2.8A1.4 1.4 0 0 1 7 10zM10 6a1.4 1.4 0 1 1 0 2.8A1.4 1.4 0 0 1 10 6zM15 6.4a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z',
};

export function Icon({ name }: { name: keyof typeof PATHS }) {
    return (
        <svg
            className="flex-none"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="currentColor"
            fillRule="evenodd"
            aria-hidden="true"
        >
            <path d={PATHS[name]} />
        </svg>
    );
}
