// What the browser keeps for the page. One that refuses, as when the viewer blocks the data of sites, throws at every
// touch of its storage: what is kept is then forgotten with the page.
const unstored = new Map<string, string>();

function whereAllowed<Answer>(use: (storage: Storage) => Answer): Answer | undefined {
    try {
        return use(localStorage);
    } catch {
        return undefined;
    }
}

export const readStored = (key: string): string | null =>
    unstored.get(key) ?? whereAllowed((storage) => storage.getItem(key)) ?? null;

export function store(key: string, value: string): void {
    unstored.set(key, value);
    whereAllowed((storage) => {
        storage.setItem(key, value);
        unstored.delete(key);
    });
}

export function removeStored(key: string): void {
    unstored.delete(key);
    whereAllowed((storage) => storage.removeItem(key));
}
