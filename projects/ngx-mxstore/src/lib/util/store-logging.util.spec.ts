import { StoreLoggingUtil } from './store-logging.util';

describe( 'StoreLoggingUtil', () => {
  it( 'should deep clone object payloads', () => {
    const payload = { a: 1, nested: { b: 2 } };
    const clone = StoreLoggingUtil.clonePayload( payload );
    expect( clone ).toEqual( payload );
    expect( clone ).not.toBe( payload );
    expect( clone.nested ).not.toBe( payload.nested );
  } );

  it( 'should deep clone array payloads', () => {
    const payload = [ 1, [ 2, 3 ] ];
    const clone = StoreLoggingUtil.clonePayload( payload );
    expect( clone ).toEqual( payload );
    expect( clone ).not.toBe( payload );
    expect( Array.isArray( clone ) ).toEqual( true );
    expect( clone[ 1 ] ).not.toBe( payload[ 1 ] );
  } );

  it( 'should return null and undefined payloads untouched', () => {
    expect( StoreLoggingUtil.clonePayload( null ) ).toBeNull();
    expect( StoreLoggingUtil.clonePayload( undefined ) ).toBeUndefined();
  } );

  it( 'should return primitive payloads untouched, including falsy ones', () => {
    expect( StoreLoggingUtil.clonePayload( 'a string' ) ).toEqual( 'a string' );
    expect( StoreLoggingUtil.clonePayload( '' ) ).toEqual( '' );
    expect( StoreLoggingUtil.clonePayload( 42 ) ).toEqual( 42 );
    expect( StoreLoggingUtil.clonePayload( 0 ) ).toEqual( 0 );
    expect( StoreLoggingUtil.clonePayload( false ) ).toEqual( false );
  } );

  it( 'should clone Date payloads into an equal but separate Date', () => {
    const payload = new Date( 0 );
    const clone = StoreLoggingUtil.clonePayload( payload );
    expect( clone ).toBeInstanceOf( Date );
    expect( clone ).not.toBe( payload );
    expect( clone.getTime() ).toEqual( payload.getTime() );
  } );

  it( 'should return function payloads untouched', () => {
    const named = function named() { };
    const arrow = () => { };
    expect( StoreLoggingUtil.clonePayload( named ) ).toBe( named );
    expect( StoreLoggingUtil.clonePayload( arrow ) ).toBe( arrow );
  } );
} );
