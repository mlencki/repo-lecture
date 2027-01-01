import { type RefObject, useLayoutEffect } from 'react';

const SPACE_UNDER_CONTROLS = 8;

/**
 * Tells the styles how much of the window the stage cannot have: what stands over it, be it a notice, a question of the
 * agent or a title of two lines, and what stands under it to the end of the controls.
 */
export function useRoomForStage(stage: RefObject<HTMLElement | null>, controls: RefObject<HTMLElement | null>): void {
    useLayoutEffect(() => {
        const { style } = document.documentElement;
        const measure = () => {
            if (!stage.current || !controls.current || document.fullscreenElement) return;
            const { top, bottom } = stage.current.getBoundingClientRect();
            const under = controls.current.getBoundingClientRect().bottom - bottom + SPACE_UNDER_CONTROLS;
            style.setProperty('--around-stage', `${top + scrollY + under}px`);
        };
        let frame = 0;
        // In the next frame: a size that changes while the sizes are being told is an error of the page in Safari.
        const observer = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
        });
        // What comes or grows over the stage makes one of those larger that hold it.
        for (let each = stage.current; each; each = each.parentElement) observer.observe(each);
        measure();
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            style.removeProperty('--around-stage');
        };
    }, [stage, controls]);
}
