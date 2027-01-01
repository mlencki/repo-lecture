import { Button } from '../ui/Button.tsx';
import { Notice } from '../ui/Notice.tsx';

export const ChangedElsewhere = ({ saved, onTake }: { saved: string; onTake(): void }) => (
    <Notice>
        <span role="status" className="flex-[1_1_16rem] whitespace-pre-wrap">
            This was changed meanwhile. It now says: “{saved}”
        </span>
        <Button onClick={onTake}>Take that text</Button>
    </Notice>
);
