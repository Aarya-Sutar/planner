/* The few checks the app uses, picked one by one. Importing the whole library, even its small build, puts all of it in the first download. */
import { array, boolean, catch as orElse, discriminatedUnion, enum as oneOf, int, literal, maximum, minimum, minLength, nullable, number, object, record, regex, string, tuple, unknown } from "zod/mini";
export type { core, infer as Infer, ZodMiniType } from "zod/mini";
export const z = { array, boolean, catch: orElse, discriminatedUnion, enum: oneOf, int, literal, maximum, minimum, minLength, nullable, number, object, record, regex, string, tuple, unknown };
