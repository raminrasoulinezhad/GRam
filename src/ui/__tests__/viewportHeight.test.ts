import { installedHeight, isKeyboardCovering } from '@/ui/useViewportHeight';

/**
 * The threshold is the whole judgement, and it is wrong in both directions.
 *
 * Too low and a scrollbar or a browser toolbar collapses the layout for no reason. Too high and
 * a short keyboard - a numeric pad on a large phone - is missed, which is exactly the case the
 * set fields run into.
 */
describe('isKeyboardCovering', () => {
  it('says no when the two viewports agree', () => {
    expect(isKeyboardCovering(844, 844)).toBe(false);
  });

  it('says no to a browser toolbar sliding in', () => {
    expect(isKeyboardCovering(844, 800)).toBe(false);
  });

  it('says yes to a keyboard taking a third of the screen', () => {
    expect(isKeyboardCovering(844, 508)).toBe(true);
  });

  it('says yes to the shallow numeric pad the set fields open', () => {
    // An iPhone decimal pad is around 220pt - well above the threshold, well below a full
    // keyboard with a suggestion bar.
    expect(isKeyboardCovering(844, 624)).toBe(true);
  });

  it('does not mistake a taller visual viewport for a keyboard', () => {
    // visualViewport can exceed innerHeight while a page is rubber-banding on iOS.
    expect(isKeyboardCovering(800, 844)).toBe(false);
  });
});

describe('installedHeight', () => {
  const phone = { width: 393, height: 852 }; // iPhone 15/16 Pro

  it('fills the glass when an installed app comes up a strip short', () => {
    expect(installedHeight(true, { width: 393, height: 793 }, phone)).toBe(852); // status bar missing
    expect(installedHeight(true, { width: 393, height: 818 }, phone)).toBe(852); // home indicator
  });

  it('leaves it to CSS when the height is already right, or in a browser tab', () => {
    expect(installedHeight(true, phone, phone)).toBeNull();
    expect(installedHeight(false, { width: 393, height: 700 }, phone)).toBeNull();
  });

  it('does not stretch a window that is genuinely smaller, like iPad split view', () => {
    expect(installedHeight(true, { width: 500, height: 600 }, { width: 1024, height: 1366 })).toBeNull();
  });

  it('uses the long side in portrait, whichever way the screen reports it', () => {
    expect(installedHeight(true, { width: 393, height: 793 }, { width: 852, height: 393 })).toBe(852);
  });
});
