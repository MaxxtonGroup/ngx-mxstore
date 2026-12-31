// `vi` (Vitest) and `jest` (Jest) are ambient in their own runners only, and
// `jest` is a module-scope binding rather than a property of globalThis -- so
// this must use `typeof` guards, not a globalThis lookup, to see either one.
// Declaring them locally is what lets that happen without a `@ts-ignore`.
declare const vi: any;
declare const jest: any;

/**
 * Resolved on CALL, never at module scope.
 *
 * GenericMockClass is exported from `ngx-mxstore/testing`, so a module-scope throw
 * would run as soon as that entry point is imported, also where neither runner
 * global exists. Keeping the lookup inside the functions means a runner is only
 * needed once a mock is actually used.
 */
function runner () {
  // Don't replace this with an import of a test runner: the `typeof` guards
  // let the published bundle serve both Vitest and Jest.
  const resolved = typeof vi !== 'undefined' ? vi
    : typeof jest !== 'undefined' ? jest
    : undefined;

  if ( !resolved ) {
    throw new Error(
      'mock-api: neither the Vitest (`vi`) nor the Jest (`jest`) global is present. '
      + 'GenericMockClass is test-only support code and must be imported from a spec.'
    );
  }

  return resolved;
}

export function mockFn () {
  return runner().fn();
}

export function mockSpyOn ( obj: any, prop: string ) {
  return runner().spyOn( obj, prop );
}
