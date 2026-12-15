/**
 * The breakpoints the design tokens declared from the beginning and nothing
 * used: a phone is `compact`, a tablet is `medium`, a browser window is
 * `expanded` and up.
 *
 * `useWindowDimensions` rather than `Dimensions` on purpose — it re-renders on
 * resize, so a browser window dragged narrower becomes the phone layout live
 * instead of on the next mount. That is the difference between a web app and a
 * phone app in a wide frame.
 */
import { useWindowDimensions } from 'react-native';
import { layout } from '../theme/tokens';

export type Breakpoint = {
  width: number;
  height: number;
  /** A phone. The floating dock, one column, edge-to-edge. */
  compact: boolean;
  /** A tablet or a narrow window: still one column, more air. */
  medium: boolean;
  /** A browser window worth using: a rail, two columns, the full measure. */
  wide: boolean;
};

export function useBreakpoint(): Breakpoint {
  const { width, height } = useWindowDimensions();
  const { medium: mediumEnd, expanded } = layout.breakpoints;

  return {
    width,
    height,
    compact: width < mediumEnd,
    medium: width >= mediumEnd,
    wide: width >= expanded,
  };
}
