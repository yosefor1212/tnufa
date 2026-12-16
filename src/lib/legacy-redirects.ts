/**
 * 17ט: addresses that used to exist (or that people guess) and the screen they now belong to.
 * Used by next.config.ts and checked in tests/unit/links.test.ts (every target is a real route)
 * and tests/e2e/links.spec.ts (every one really arrives).
 */
export const LEGACY_REDIRECTS: readonly (readonly [string, string])[] = [
  ["/settings/subscription", "/subscription"],
  ["/settings/billing", "/subscription"],
  ["/settings/pricing", "/pricing"],
  ["/billing", "/subscription"],
  ["/plans", "/pricing"],
  ["/account", "/settings"],
  ["/profile", "/settings"],
  ["/settings/accessibility", "/settings?section=accessibility"],
  ["/settings/help", "/help"],
  ["/ideas", "/items"],
  ["/projects", "/items"],
  ["/businesses", "/items"],
  ["/timer", "/focus"],
  ["/accessibility", "/legal/accessibility"],
  ["/privacy", "/legal/privacy"],
  ["/terms", "/legal/terms"],
  ["/board", "/items/board"],
  ["/plan", "/today/plan"],
];
