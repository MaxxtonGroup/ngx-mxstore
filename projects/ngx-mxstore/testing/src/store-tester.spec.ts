import { StoreService } from 'ngx-mxstore';
import { config } from 'rxjs';
import { StoreTester } from './store-tester';

interface BasketState {
  count: number;
  label: string;
}

describe( 'StoreTester', () => {
  const previousErrorHandler = config.onUnhandledError;
  let store: StoreService<BasketState>;

  beforeEach( () => {
    store = new StoreService<BasketState>( 'store-tester-spec', { count: 0, label: 'empty' } );
  } );

  afterEach( () => {
    config.onUnhandledError = previousErrorHandler;
    store.ngOnDestroy();
  } );

  it( 'sets the state and runs actions and expectations in order, with and without a selector', ( done ) => {
    const wholeState = spyOn( StoreTester as any, 'stateSelector' ).and.callThrough();
    const selectCount = jasmine.createSpy( 'selectCount' ).and.callFake( ( state: BasketState ) => state.count );

    new StoreTester( store )
      .withState( { count: 1, label: 'one' } )
      .expectState( { count: 1, label: 'one' } )
      .action( () => store.setState( { count: 2, label: 'two' } ) )
      .expectState( { count: 2, label: 'another label' }, { selector: selectCount } )
      .run( () => {
        expect( wholeState ).toHaveBeenCalledTimes( 2 );
        expect( selectCount ).toHaveBeenCalledTimes( 2 );
        expect( store.snapshot.count ).toBe( 2 );
        done();
      } );
  } );

  it( 'reports the error of a failing action and does not finish', ( done ) => {
    const failure = new Error( 'action failure' );
    const testerDone = jasmine.createSpy( 'done' );
    spyOn( console, 'error' );
    config.onUnhandledError = error => {
      expect( error ).toBe( failure );
      expect( testerDone ).not.toHaveBeenCalled();
      done();
    };

    new StoreTester( store )
      .action( () => {
        throw failure;
      } )
      .run( testerDone );
  } );
} );
