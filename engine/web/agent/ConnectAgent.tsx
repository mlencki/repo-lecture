import { useState } from 'react';
import { Button } from '../ui/Button.tsx';

const LINE = 'Use https://github.com/mlencki/repo-lecture on this project.';

export function ConnectAgent() {
    const [isCopied, setIsCopied] = useState(false);
    const copy = () =>
        navigator.clipboard.writeText(LINE).then(
            () => setIsCopied(true),
            // Where the page may not copy, the line is there to be selected with one press.
            () => {},
        );
    return (
        <div className="flex flex-col items-start gap-3">
            <pre className="w-full rounded-md border border-rule bg-ground px-4 py-3 font-code text-sm wrap-anywhere whitespace-pre-wrap select-all">
                {LINE}
            </pre>
            <Button look="main" onClick={copy}>
                {isCopied ? 'Copied' : 'Copy the line'}
            </Button>
        </div>
    );
}
