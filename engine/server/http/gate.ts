import type { IncomingMessage } from 'node:http';

const OWN_HOST_NAMES = ['localhost', '127.0.0.1'];

/** A link to the page itself may be followed from any site: the page then opens in a window of its own. */
function isFollowedLink({ method, url, headers }: IncomingMessage): boolean {
    const page = /^\/(\?|$)/.test(url ?? '');
    return (
        page && method === 'GET' && headers['sec-fetch-mode'] === 'navigate' && headers['sec-fetch-dest'] === 'document'
    );
}

/** Refuses what the page of another site, or of another program of this computer, asks for. */
export function isFromThisComputer(request: IncomingMessage): boolean {
    const { host = '', origin } = request.headers;
    if (!OWN_HOST_NAMES.includes(host.replace(/:\d+$/, ''))) return false;
    // The Origin must be the address that is asked, port and all. A proxy may name it otherwise, if it does so in
    // both.
    if (origin !== undefined && !(URL.canParse(origin) && new URL(origin).host === host)) return false;
    // A sound or a picture on another page is asked for without an Origin. `same-site` is another port of this
    // computer.
    const site = request.headers['sec-fetch-site'];
    // Every browser sends one of the two with a write: a read without them is from a program or an old browser.
    if (site === undefined && origin !== undefined) return true;
    if (site === undefined) return request.method === 'GET' || request.method === 'HEAD';
    return site === 'same-origin' || site === 'none' || isFollowedLink(request);
}
