import { ObjectUtil } from './object.util';

describe( 'ObjectUtil.cloneDeep', () => {
  class Permissions {
    list: Array<string> = [ 'read' ];

    hasPermission( permission: string ): boolean {
      return this.list.includes( permission );
    }
  }

  it( 'keeps the prototype and methods of a class instance and leaves the original unchanged', () => {
    const permissions = new Permissions();

    const clone = ObjectUtil.cloneDeep( permissions );
    clone.list.push( 'write' );

    expect( clone ).toBeInstanceOf( Permissions );
    expect( clone.hasPermission( 'write' ) ).toBeTrue();
    expect( permissions.list ).toEqual( [ 'read' ] );
  } );

  it( 'returns equal but separate built-in values', () => {
    const pattern = /ab+c/g;
    pattern.lastIndex = 2;
    const source = {
      date: new Date( 0 ),
      pattern,
      number: new Number( 1 ),
      text: new String( 'a' ),
      flag: new Boolean( false ),
      buffer: new Uint8Array( [ 1, 2 ] ).buffer,
      view: new DataView( new Uint8Array( [ 1, 2, 3 ] ).buffer, 1, 2 ),
      bytes: new Uint8Array( [ 1, 2, 3 ] ),
    };

    const clone = ObjectUtil.cloneDeep( source );

    ( Object.keys( source ) as Array<keyof typeof source> ).forEach( key => {
      expect( clone[ key ] ).withContext( key ).not.toBe( source[ key ] );
      expect( Object.getPrototypeOf( clone[ key ] ) ).withContext( key ).toBe( Object.getPrototypeOf( source[ key ] ) );
    } );
    expect( clone.date.getTime() ).toBe( 0 );
    expect( [ clone.pattern.source, clone.pattern.flags, clone.pattern.lastIndex ] ).toEqual( [ 'ab+c', 'g', 2 ] );
    expect( [ clone.number.valueOf(), clone.text.valueOf(), clone.flag.valueOf() ] ).toEqual( [ 1, 'a', false ] );
    expect( Array.from( new Uint8Array( clone.buffer ) ) ).toEqual( [ 1, 2 ] );
    expect( [ clone.view.byteOffset, clone.view.byteLength, clone.view.getUint8( 0 ) ] ).toEqual( [ 1, 2, 2 ] );
    expect( Array.from( clone.bytes ) ).toEqual( [ 1, 2, 3 ] );
  } );

  it( 'clones the values of Maps and Sets', () => {
    const value = { a: 1 };

    const clone = ObjectUtil.cloneDeep( { lookup: new Map( [ [ 'key', value ] ] ), values: new Set( [ value ] ) } );

    expect( clone.lookup.get( 'key' ) ).toEqual( value );
    expect( clone.lookup.get( 'key' ) ).not.toBe( value );
    expect( [ ...clone.values ] ).toEqual( [ value ] );
    expect( [ ...clone.values ][ 0 ] ).not.toBe( value );
  } );

  it( 'keeps the prototype of Array, Map and Set subclasses', () => {
    class Stack extends Array<number> {}
    class Registry extends Map<string, number> {}
    class Tags extends Set<string> {}
    const stack = new Stack();
    stack.push( 1 );

    const clones = ObjectUtil.cloneDeep( [ stack, new Registry( [ [ 'a', 1 ] ] ), new Tags( [ 'b' ] ) ] );

    expect( clones[ 0 ] ).toBeInstanceOf( Stack );
    expect( clones[ 1 ] ).toBeInstanceOf( Registry );
    expect( clones[ 2 ] ).toBeInstanceOf( Tags );
    expect( ( clones[ 1 ] as Registry ).get( 'a' ) ).toBe( 1 );
    expect( ( clones[ 2 ] as Tags ).has( 'b' ) ).toBeTrue();
  } );

  it( 'points a circular reference to the clone', () => {
    const source: any = { name: 'cyclic' };
    source.self = source;

    const clone = ObjectUtil.cloneDeep( source );

    expect( clone ).not.toBe( source );
    expect( clone.self ).toBe( clone );
  } );

  it( 'copies enumerable symbol keys only', () => {
    const enumerableKey = Symbol( 'enumerable' );
    const hiddenKey = Symbol( 'hidden' );
    const source: any = { [ enumerableKey ]: 'value' };
    Object.defineProperty( source, hiddenKey, { value: 'hidden', enumerable: false } );

    const clone = ObjectUtil.cloneDeep( source );

    expect( clone[ enumerableKey ] ).toBe( 'value' );
    expect( Object.getOwnPropertySymbols( clone ) ).toEqual( [ enumerableKey ] );
  } );

  it( 'returns functions, Errors and Promises as the same reference', () => {
    const source = { callback: () => 1, failure: new Error( 'boom' ), pending: Promise.resolve( 1 ) };

    const clone = ObjectUtil.cloneDeep( source );

    expect( clone.callback ).toBe( source.callback );
    expect( clone.failure ).toBe( source.failure );
    expect( clone.pending ).toBe( source.pending );
  } );

  it( 'keeps array holes', () => {
    const clone = ObjectUtil.cloneDeep( [ 1, , 3 ] );

    expect( clone.length ).toBe( 3 );
    expect( 1 in clone ).toBeFalse();
  } );
} );
