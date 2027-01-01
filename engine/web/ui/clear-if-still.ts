/** Empties a field once its text is sent, but for one that was typed in meanwhile. */
export const clearIfStill = (sent: string) => (text: string) => (text === sent ? '' : text);
