/** A pooled one-shot's clock: restarts whenever its trigger changes to a new non-null value. */
export interface TriggerClock {
  /** Seconds since the trigger last changed, minus `delay`; Infinity while the trigger is null (the effect is over). */
  age(trigger: unknown, now: number, delay?: number): number;
}

export function triggerClock(): TriggerClock {
  let last: unknown = null;
  let startedAt: number | null = null;
  return {
    age(trigger, now, delay = 0) {
      if (trigger !== last) {
        last = trigger;
        startedAt = trigger === null || trigger === undefined || trigger === false ? null : now;
      }
      return startedAt === null ? Infinity : now - startedAt - delay;
    },
  };
}
