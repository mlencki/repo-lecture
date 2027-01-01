export const daysSince1970 = (day: string): number => Date.parse(day) / 86_400_000;

const DAY_FORMAT = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
});
export const formatDay = (day: string): string => DAY_FORMAT.format(daysSince1970(day) * 86_400_000);
