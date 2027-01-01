type Plans = { kept?: number; newest: number; canBeRead: boolean };

/**
 * The plan the viewer last agreed to; nothing when they see the first one. Fewer plans than they had seen are those of
 * a new course under an old name, unless some could not be read just now.
 */
export const agreedPlan = ({ kept = 0, newest, canBeRead }: Plans): number | undefined =>
    kept === 0 || (kept > newest && canBeRead) ? undefined : kept;
