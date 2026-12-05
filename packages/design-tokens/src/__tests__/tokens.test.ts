import { describe, expect, it } from 'vitest';
import { brandTokens, lightTheme, darkTheme } from '../index';

describe('@bnus/design-tokens official brand palette', () => {
  it('matches official BNUS approved brand colors from README.txt', () => {
    expect(brandTokens.colors.bnCyan).toBe('#08C9E8');
    expect(brandTokens.colors.bnBlue).toBe('#075BEE');
    expect(brandTokens.colors.softRose).toBe('#FF7FA3');
    expect(brandTokens.colors.inkNavy).toBe('#152C49');
    expect(brandTokens.colors.cloud).toBe('#F5F7FC');
    expect(brandTokens.colors.darkSurface).toBe('#0B2E50');
  });

  it('provides distinct light and dark surface tokens', () => {
    expect(lightTheme.bgApp).toBe('#F5F7FC');
    expect(darkTheme.bgSurface).toBe('#0B2E50');
  });
});
