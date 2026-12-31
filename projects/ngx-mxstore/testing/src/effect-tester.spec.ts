import { ActionUtil, StoreService } from 'ngx-mxstore';
import { of } from 'rxjs';
import { EffectTester } from './effect-tester';

describe( 'EffectTester', () => {
  const actions = ActionUtil.createActionWithSuccessAndFailure<number, number>( 'effect-tester-spec' );
  const runnerExpect = window.expect;
  let store: StoreService<{ count: number }>;

  beforeEach( () => {
    store = new StoreService<{ count: number }>( 'effect-tester-spec', { count: 0 } );
  } );

  afterEach( () => {
    ( window as any ).expect = runnerExpect;
    store.ngOnDestroy();
  } );

  it( 'gives the effect the state and puts it in the store', ( done ) => {
    const effect = jasmine.createSpy( 'effect' ).and.callFake( () => actions.success( 1 ) );

    new EffectTester( store )
      .withState( { count: 3 } )
      .expectEffect( effect, 1 )
      .toCallAction( actions.success )
      .run( () => {
        expect( effect ).toHaveBeenCalledOnceWith( 1, { count: 3 }, {} );
        expect( store.snapshot ).toEqual( { count: 3 } );
        done();
      } );
  } );

  it( 'finishes at once when no action is expected', () => {
    const done = jasmine.createSpy( 'done' );

    new EffectTester( store ).run( done );

    expect( done ).toHaveBeenCalledTimes( 1 );
  } );

  it( 'refuses a second effect', () => {
    const tester = new EffectTester( store ).expectEffect( () => false );

    expect( () => tester.expectEffect( () => false ) ).toThrowError();
  } );

  it( 'checks the state of the store with a callback', () => {
    const callback = jasmine.createSpy( 'callback' ).and.returnValue( true );

    new EffectTester( store ).toHaveState( callback );

    expect( callback ).toHaveBeenCalledOnceWith( { count: 0 } );
  } );

  it( 'passes when an action that should not be called is not called', ( done ) => {
    const effect = jasmine.createSpy( 'effect' ).and.returnValue( of( null ) );

    new EffectTester( store )
      .expectEffect( effect )
      .notHaveBeenCalledAction( actions.error )
      .run( () => {
        expect( effect ).toHaveBeenCalledTimes( 1 );
        done();
      } );
  } );

  it( 'finishes without an effect', ( done ) => {
    new EffectTester( store )
      .notHaveBeenCalledAction( actions.error )
      .run( () => {
        expect( store.snapshot ).toEqual( { count: 0 } );
        done();
      } );
  } );

  it( 'fails when an action that should not be called is called', ( done ) => {
    const toBe = jasmine.createSpy( 'toBe' );
    const testerExpect = jasmine.createSpy( 'expect' ).and.returnValue( { toBe } );
    ( window as any ).expect = testerExpect;

    new EffectTester( store )
      .expectEffect( () => actions.error() )
      .notHaveBeenCalledAction( actions.error )
      .run( () => {
        // the global expect is still the fake here, afterEach restores it
        runnerExpect( testerExpect ).toHaveBeenCalledTimes( 1 );
        runnerExpect( toBe ).toHaveBeenCalledOnceWith( false );
        done();
      } );
  } );
} );
