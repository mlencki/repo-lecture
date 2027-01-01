export const LESSON_ID = /^[a-z0-9]{2}-[a-z0-9-]+$/;
export const MODULE_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
export const NOTE_ID = /^[a-z0-9-]+$/;
export const RATINGS = ['clear', 'partly', 'unclear'] as const;
export const DEPTHS = ['skip', 'overview', 'normal', 'deep'] as const;
export const LONGEST_PROFILE = 4000;
