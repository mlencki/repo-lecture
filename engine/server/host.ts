// The container cannot see where the tool lies on the computer of the viewer: the script `lecture` says it.
const folder = process.env.LECTURE_FOLDER || '~/.repo-lecture';

export function onHost(path: string): string {
    const whole = `${folder}/${path}`;
    return /^[\w~./-]+$/.test(whole) ? whole : `'${whole.replaceAll("'", "'\\''")}'`;
}
