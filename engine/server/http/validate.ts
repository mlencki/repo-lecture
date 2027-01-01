import { zValidator } from '@hono/zod-validator';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { Refused } from '../../shared/refused.ts';

/**
 * Hono reads a body of another content type as `{}`: every schema must ask for a field, which keeps out forms of
 * other sites.
 */
export const validateJson = <Shape extends z.ZodType>(schema: Shape) =>
    zValidator('json', schema, (result, c) => {
        if (result.success) return;
        if (!c.req.header('content-type')?.startsWith('application/json'))
            throw new Refused('the body must be application/json');
        throw new Refused(z.prettifyError(result.error).replace(/^✖ /, '').replaceAll('\n', ' '));
    });

export const validateAddress = <Shape extends z.ZodType>(schema: Shape) =>
    zValidator('param', schema, (result) => {
        if (!result.success) throw new HTTPException(404, { message: 'not found' });
    });

export const idAddress = validateAddress(z.object({ id: z.string().regex(/^[a-z0-9-]+$/) }));

export const VersionInput = z.strictObject({ version: z.int().positive() });
