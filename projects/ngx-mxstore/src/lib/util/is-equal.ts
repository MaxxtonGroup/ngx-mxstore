/**
 * Deep structural equality matching lodash's `_.isEqual`.
 *
 * NaN equals NaN, +0 equals -0, Dates and RegExps compare by value, Maps and
 * Sets compare without regard to insertion order, and objects with different
 * prototypes are never equal. Circular references are handled.
 */
export function isEqual( value: any, other: any ): boolean {
  return baseIsEqual( value, other, new WeakMap<object, Set<object>>() );
}

function baseIsEqual( a: any, b: any, seen: WeakMap<object, Set<object>> ): boolean {
  // Covers identical references, and +0 / -0 which lodash treats as equal.
  if ( a === b ) {
    return true;
  }
  // lodash treats NaN as equal to NaN. Both operands being non-reflexive is the
  // cheapest NaN test that does not also catch anything else.
  if ( a !== a && b !== b ) {
    return true;
  }
  // Functions reach here only when they are different references, which lodash
  // reports as unequal, so anything non-object is done at this point.
  if ( a === null || b === null || typeof a !== 'object' || typeof b !== 'object' ) {
    return false;
  }

  // Cycle guard. The pair is assumed equal only while its own comparison is
  // still on the stack, which is exactly when a cycle would revisit it. The
  // entry must be removed again afterwards: a pair that compared unequal would
  // otherwise stay recorded as equal and be read back by a later comparison
  // that shares a sub-object, which is reachable through Set membership because
  // that keeps scanning candidates after a failed match.
  const inProgress = seen.get( a );
  if ( inProgress?.has( b ) ) {
    return true;
  }
  if ( inProgress ) {
    inProgress.add( b );
  } else {
    seen.set( a, new Set( [ b ] ) );
  }

  try {
    return compareStructures( a, b, seen );
  } finally {
    const entry = seen.get( a )!;
    entry.delete( b );
    if ( entry.size === 0 ) {
      seen.delete( a );
    }
  }
}

function compareStructures( a: any, b: any, seen: WeakMap<object, Set<object>> ): boolean {
  if ( Object.getPrototypeOf( a ) !== Object.getPrototypeOf( b ) ) {
    return false;
  }

  if ( a instanceof Date ) {
    return a.getTime() === ( b as Date ).getTime();
  }
  if ( a instanceof RegExp ) {
    return a.source === ( b as RegExp ).source && a.flags === ( b as RegExp ).flags;
  }
  if ( a instanceof String || a instanceof Number || a instanceof Boolean ) {
    return baseIsEqual( a.valueOf(), ( b as any ).valueOf(), seen );
  }
  if ( Array.isArray( a ) ) {
    return arraysEqual( a, b as Array<any>, seen );
  }
  if ( a instanceof Map ) {
    return mapsEqual( a, b as Map<any, any>, seen );
  }
  if ( a instanceof Set ) {
    return setsEqual( a, b as Set<any>, seen );
  }

  const aKeys = getEnumerableOwnKeys( a );
  const bKeys = getEnumerableOwnKeys( b );
  if ( aKeys.length !== bKeys.length ) {
    return false;
  }
  return aKeys.every( key =>
    Object.prototype.hasOwnProperty.call( b, key ) && baseIsEqual( a[ key ], b[ key ], seen )
  );
}

function getEnumerableOwnKeys( value: object ): Array<string | symbol> {
  const stringKeys = Object.keys( value );
  const symbolKeys = Object.getOwnPropertySymbols( value )
    .filter( symbol => Object.prototype.propertyIsEnumerable.call( value, symbol ) );
  return [ ...stringKeys, ...symbolKeys ];
}

function arraysEqual( a: Array<any>, b: Array<any>, seen: WeakMap<object, Set<object>> ): boolean {
  if ( a.length !== b.length ) {
    return false;
  }
  return a.every( ( item, index ) => baseIsEqual( item, b[ index ], seen ) );
}

function mapsEqual( a: Map<any, any>, b: Map<any, any>, seen: WeakMap<object, Set<object>> ): boolean {
  if ( a.size !== b.size ) {
    return false;
  }

  const remaining = [ ...b.entries() ];
  for ( const [ key, value ] of a ) {
    const matchIndex = remaining.findIndex( ( [ candidateKey, candidateValue ] ) =>
      baseIsEqual( key, candidateKey, seen ) && baseIsEqual( value, candidateValue, seen )
    );
    if ( matchIndex === -1 ) {
      return false;
    }
    remaining.splice( matchIndex, 1 );
  }
  return true;
}

/**
 * Sets have no positional correspondence, so each value from the first set is
 * matched against the remaining unmatched values of the second.
 */
function setsEqual( a: Set<any>, b: Set<any>, seen: WeakMap<object, Set<object>> ): boolean {
  if ( a.size !== b.size ) {
    return false;
  }
  const remaining = [ ...b ];
  for ( const value of a ) {
    const matchIndex = remaining.findIndex( candidate => baseIsEqual( value, candidate, seen ) );
    if ( matchIndex === -1 ) {
      return false;
    }
    remaining.splice( matchIndex, 1 );
  }
  return true;
}
