// Zod makes code out of a schema where it may. The policy of the page forbids that, and only trying would be told as an
// offence against it: so it is not tried. This comes before every other import, for a schema asks when it is made.
import { z } from 'zod';

z.config({ jitless: true });
