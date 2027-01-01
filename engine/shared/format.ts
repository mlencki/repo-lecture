export const many = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`;
export function ago(time: string | number, now = Date.now()): string {
    const minutes = Math.floor((now - new Date(time).getTime()) / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${many(minutes, 'minute')} ago`;
    const hours = Math.floor(minutes / 60);
    return hours < 24 ? `${many(hours, 'hour')} ago` : `${many(Math.floor(hours / 24), 'day')} ago`;
}
