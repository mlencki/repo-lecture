export type CheckResult = { errors: string[]; warnings: string[] };

export const mergeResults = (results: Partial<CheckResult>[]): CheckResult => ({
    errors: results.flatMap(({ errors = [] }) => errors),
    warnings: results.flatMap(({ warnings = [] }) => warnings),
});
