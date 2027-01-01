import type { Page } from 'playwright';

export const findCutElements = (page: Page): Promise<string[]> =>
    page.locator('[data-stage], [data-stage] *').evaluateAll((elements) =>
        elements
            .filter((element) => {
                // Tall letters reach a little outside a tight line; a cut is a line more than there is room for.
                // What has not come in yet stands up to 14 px lower than it will.
                const coming = element.querySelector('[style*="translateY("]:not([style*="translateY(0px)"])');
                const slack = 0.3 * Number.parseFloat(getComputedStyle(element).fontSize) + (coming ? 14 : 0);
                return (
                    element.clientWidth > 0 &&
                    (element.scrollWidth > element.clientWidth + 1 ||
                        element.scrollHeight > element.clientHeight + slack)
                );
            })
            .map((element) => `${element.className}: ${element.textContent?.slice(0, 40)}`),
    );
