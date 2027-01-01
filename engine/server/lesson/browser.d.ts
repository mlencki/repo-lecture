// The server is compiled without the names of a browser: these are for the functions that stills and videos hand to
// a page.
declare const window: {
    __setTime(time: number): Promise<void>;
    __film?: unknown;
};
declare function getComputedStyle(element: unknown): { fontSize: string };
