export const printJson = (value: unknown): void => console.log(JSON.stringify(value, null, 2));

export async function printEach(ids: string[], make: (id: string) => Promise<string>): Promise<void> {
    for (const id of ids)
        try {
            console.log(await make(id));
        } catch (error) {
            console.error(`${id}: ${(error as Error).message}`);
            process.exitCode = 1;
        }
}
