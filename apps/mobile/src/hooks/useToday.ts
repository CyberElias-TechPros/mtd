import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { todayISO, type ISODate } from '../domain/occurrence';

/**
 * Today's date, as state.
 *
 * The app used to call `todayISO()` inside a `useMemo` with an empty dependency
 * list, which is correct exactly once: the value is computed on first render and
 * then kept for the lifetime of the screen. A phone left open overnight — or an
 * app resumed the next morning — still believed it was yesterday. "Ada's
 * birthday is today" stayed on screen a day late, the calendar highlighted the
 * wrong cell, and a reminder could be planned for a date that had gone.
 *
 * React Native does not re-render on a clock change, so the date has to be
 * pushed. Three triggers, cheap enough to be boring:
 *
 *  - a timeout that fires just after the next local midnight;
 *  - returning to the foreground, which is when a phone usually crosses a day;
 *  - a one-minute safety net, for a manual clock change or a timezone hop,
 *    where neither of the other two fires.
 *
 * The state only changes when the *date* changes, so nothing re-renders for the
 * sake of the timer.
 */
export function useToday(): ISODate {
  const [today, setToday] = useState<ISODate>(() => todayISO());

  useEffect(() => {
    let mounted = true;

    const sync = () => {
      if (!mounted) return;
      const next = todayISO();
      setToday((current) => (current === next ? current : next));
    };

    let midnight: ReturnType<typeof setTimeout> | null = null;

    const scheduleMidnight = () => {
      if (midnight) clearTimeout(midnight);
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0);
      midnight = setTimeout(
        () => {
          sync();
          scheduleMidnight();
        },
        Math.max(1000, next.getTime() - now.getTime()),
      );
    };

    scheduleMidnight();

    const interval = setInterval(sync, 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      sync();
      // The device may have crossed midnight while suspended; re-aim the timer.
      scheduleMidnight();
    });

    return () => {
      mounted = false;
      if (midnight) clearTimeout(midnight);
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return today;
}
