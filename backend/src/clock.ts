/** Source of "now". Injected so business rules about time can be tested deterministically. */
export type Clock = () => Date;
export const systemClock: Clock = () => new Date();
