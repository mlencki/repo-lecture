import { Component, type ReactNode } from 'react';
import { Button } from '../ui/Button.tsx';
import { Hint } from '../ui/Hint.tsx';

type Props = { place: string; children: ReactNode };

/** A view that cannot be drawn does not take the page with it. Another place in the address is tried afresh. */
export class ErrorBoundary extends Component<Props, { hasFailed: boolean }> {
    state = { hasFailed: false };

    static getDerivedStateFromError = () => ({ hasFailed: true });

    componentDidUpdate({ place }: Props) {
        if (this.state.hasFailed && place !== this.props.place) this.setState({ hasFailed: false });
    }

    render() {
        if (!this.state.hasFailed) return this.props.children;
        return (
            <Hint role="alert">
                This could not be shown. <Button onClick={() => location.reload()}>Try again</Button>
            </Hint>
        );
    }
}
