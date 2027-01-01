/** 72.4 seconds as 1:12. */
export function clockTime(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The length of a lesson; the shortest is said as a minute. */
export const lengthInMinutes = (minutes: number): string => `${Math.max(1, Math.round(minutes))} min`;
