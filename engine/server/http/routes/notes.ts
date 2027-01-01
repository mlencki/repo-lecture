import { Hono } from 'hono';
import { NoteInput } from '../../../shared/course/notes.ts';
import { deleteNote, writeNote } from '../../course/viewer.ts';
import type { CourseContext } from '../provide-course.ts';
import { idAddress, validateJson } from '../validate.ts';

export const noteRoutes = new Hono<CourseContext>()
    .post('/', validateJson(NoteInput), (c) => c.json(writeNote(c.var.course, c.req.valid('json'))))
    .delete('/:id', idAddress, (c) => {
        deleteNote(c.var.course, c.req.valid('param').id);
        return c.json({});
    });
