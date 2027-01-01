// A course as files for a web host, watched where there is no server of the tool behind it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { envOf, lecture, voiced } from '../installation.ts';
import { buttonOf, expect, leave, positionOf, rowOf, test, WRITTEN } from './test.ts';

test('the site of a course is watched from any folder of a host, and asks for nothing a site cannot do', async ({
    page,
    demo,
}) => {
    voiced(demo.dir, WRITTEN, 1);
    await demo.publish();
    const file = `lessons/${WRITTEN}.json`;
    demo.write(file, { ...demo.read(file), title: 'Made again' });
    await demo.publish();
    const made = lecture(envOf(process.env.SERVED_ROOT ?? ''), 'site', '--yes', '--course', demo.c.id);
    expect(made.stderr).toBe('');
    // The files are all there is: what is asked for and is not one of them is an error.
    const missing: string[] = [];
    await page.route('**/*', (route) => {
        const path = new URL(route.request().url()).pathname;
        const file = join(
            demo.dir,
            'site/public',
            path === '/a/course/' ? 'index.html' : path.replace('/a/course/', ''),
        );
        if (path.startsWith('/a/course/') && existsSync(file)) return route.fulfill({ path: file });
        missing.push(path);
        return route.fulfill({ status: 404 });
    });
    await page.goto('http://site.test/a/course/');
    await expect(rowOf(page, WRITTEN)).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Parts of the course' }).getByRole('link')).toHaveText([
        'Course',
        'Code',
    ]);
    // It has the newest version of a lesson alone.
    await expect(page.getByRole('combobox', { name: 'Version' })).toHaveCount(0);
    const buttons = page.getByRole('main').getByRole('button');
    await expect(buttons).toHaveCount(3);
    for (const name of ['Hide the plan', 'Play', 'Full screen']) await expect(buttonOf(page, name)).toBeVisible();
    // Six seconds of silence: watched to its end, the lesson is marked, and stays so.
    await buttonOf(page, 'Play').click();
    await expect(rowOf(page, WRITTEN)).toContainText('Watched');
    await page.reload();
    await expect(rowOf(page, WRITTEN)).toContainText('Watched');
    // An address somebody was sent leads to its place.
    await leave(page);
    await page.goto('http://site.test/a/course/#code');
    await expect(page.getByRole('heading', { name: 'The code' })).toBeVisible();
    await expect(buttons).toHaveCount(0);
    await leave(page);
    await page.goto(`http://site.test/a/course/#${WRITTEN}@3`);
    await expect(positionOf(page)).toHaveValue('3');
    expect(missing).toEqual([]);
});
