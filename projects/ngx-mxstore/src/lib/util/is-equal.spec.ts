import { isEqual } from './is-equal';

describe( 'isEqual', () => {
  class Animal {
    constructor( public name: string ) {}
  }

  class Vehicle {
    constructor( public name: string ) {}
  }

  const expectEqual = ( pairs: Array<[ any, any ]>, expected: boolean ) =>
    pairs.forEach( ( [ value, other ], index ) => expect( isEqual( value, other ) ).withContext( `pair ${ index }` ).toBe( expected ) );

  it( 'treats identical references, NaN and signed zeros as equal', () => {
    const reference = { a: 1 };
    const callback = () => 1;

    expectEqual( [ [ reference, reference ], [ callback, callback ], [ NaN, NaN ], [ 0, -0 ] ], true );
  } );

  it( 'compares nested objects and arrays by value', () => {
    expectEqual( [
      [ { a: 1, b: { c: [ 1, [ 2 ] ] } }, { b: { c: [ 1, [ 2 ] ] }, a: 1 } ],
      [ new Animal( 'Rex' ), new Animal( 'Rex' ) ],
    ], true );
  } );

  it( 'compares Dates, RegExps and boxed primitives by value', () => {
    expectEqual( [
      [ new Date( 0 ), new Date( 0 ) ],
      [ /abc/g, /abc/g ],
      [ new Number( 1 ), new Number( 1 ) ],
      [ new String( 'a' ), new String( 'a' ) ],
      [ new Boolean( true ), new Boolean( true ) ],
    ], true );
  } );

  it( 'ignores the insertion order of Maps and Sets', () => {
    expectEqual( [
      [ new Map( [ [ 'a', 1 ], [ 'b', 2 ] ] ), new Map( [ [ 'b', 2 ], [ 'a', 1 ] ] ) ],
      [ new Set( [ 1, 2, 3 ] ), new Set( [ 3, 2, 1 ] ) ],
    ], true );
  } );

  it( 'compares circular structures', () => {
    const circular: any = { a: 1 };
    circular.self = circular;
    const sameShape: any = { a: 1 };
    sameShape.self = sameShape;
    const shortCycle: any = {};
    shortCycle.x = shortCycle;
    const longCycle: any = { x: {} };
    longCycle.x.x = longCycle;

    expectEqual( [ [ circular, sameShape ], [ shortCycle, longCycle ] ], true );
  } );

  it( 'compares symbol keys', () => {
    const symbolKey = Symbol( 'key' );

    expectEqual( [ [ { [ symbolKey ]: 1 }, { [ symbolKey ]: 1 } ] ], true );
  } );

  it( 'does not carry a failed comparison over into a later one', () => {
    const shared = { n: 1 };
    const other = { n: 2 };

    expectEqual( [ [
      new Set( [ { r: shared, id: 1 }, { r: shared, id: 2 } ] ),
      new Set( [ { r: other, id: 2 }, { r: shared, id: 1 } ] ),
    ] ], false );
  } );

  it( 'tells apart another length, key count, key name or nested value', () => {
    expectEqual( [
      [ [ 1, 2 ], [ 1, 2, 3 ] ],
      [ { a: 1 }, { a: 1, b: 2 } ],
      [ { a: undefined }, { b: undefined } ],
      [ { a: { inner: 1 } }, { a: { inner: 2 } } ],
    ], false );
  } );

  it( 'tells apart values of another prototype, content or size', () => {
    expectEqual( [
      [ new Animal( 'Rex' ), new Vehicle( 'Rex' ) ],
      [ new Date( 0 ), new Date( 1 ) ],
      [ /abc/g, /abc/i ],
      [ /abc/, /abd/ ],
      [ new Number( 1 ), new Number( 2 ) ],
      [ new Map( [ [ 'a', 1 ] ] ), new Map( [ [ 'a', 2 ] ] ) ],
      [ new Set( [ 1 ] ), new Set( [ 2 ] ) ],
      [ new Map( [ [ 'a', 1 ] ] ), new Map() ],
      [ new Set( [ 1 ] ), new Set() ],
      [ null, {} ],
      [ {}, null ],
      [ () => 1, () => 1 ],
    ], false );
  } );
} );
