import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Note, NoteInput } from '../../shared/course/notes.ts';
import { NOTE_ID } from '../../shared/course/words.ts';
import { parseFilm, segmentIndexAt } from '../../shared/lesson/film.ts';
import { Refused } from '../../shared/refused.ts';
import { createId } from '../files/ids.ts';
import { readJson, readJsonFolder } from '../files/read.ts';
import { writeJson } from '../files/write.ts';
import { requirePublishedVersion, versionDir } from '../lesson/versions.ts';
import { parseOrRefuse } from '../parse.ts';
import { refuseSecret } from '../target/secrets.ts';
import type { Course } from './course.ts';

const noteFile = (course: Course, id: string) => join(course.notesDir, `${id}.json`);

export const readNotes = (course: Course): Note[] => readJsonFolder(course.notesDir, Note).items;

export const brokenNoteFiles = (course: Course): string[] =>
    readJsonFolder(course.notesDir, Note).broken.map((name) => `notes/${name}`);

export function addNote(course: Course, input: NoteInput): Note {
    const written = parseOrRefuse(NoteInput, input);
    const note: Note = {
        ...written,
        id: createId(),
        created: new Date().toISOString(),
        ...describeMoment(course, written),
    };
    mkdirSync(course.notesDir, { recursive: true });
    writeJson(noteFile(course, note.id), note);
    return note;
}

function describeMoment(course: Course, { lesson, time, version }: NoteInput): Pick<Note, 'said' | 'scene'> {
    try {
        const dir = version ? versionDir(course, lesson, version) : requirePublishedVersion(course, lesson).dir;
        const film = parseFilm(JSON.parse(readFileSync(join(dir, 'film.json'), 'utf8')));
        const { scene, captions } = film.segments[segmentIndexAt(film, time)];
        return {
            said: captions.map(({ text }) => text).join(' '),
            scene: 'file' in scene ? `${scene.type} ${scene.file}` : scene.type,
        };
    } catch {
        return { said: '', scene: '' };
    }
}

export function answerNote(course: Course, id: string, answer: string): Note {
    const file = existingNoteFile(course, id);
    const stored = readJson(file, `the note ${id}`) as object;
    const note = parseOrRefuse(Note, { ...stored, answer: refuseSecret(answer, 'the answer') });
    writeJson(file, note);
    return note;
}

export const removeNote = (course: Course, id: string): void => rmSync(existingNoteFile(course, id));

export function existingNoteFile(course: Course, id: string): string {
    if (!NOTE_ID.test(id) || !existsSync(noteFile(course, id))) throw new Refused(`there is no note ${id}`);
    return noteFile(course, id);
}
