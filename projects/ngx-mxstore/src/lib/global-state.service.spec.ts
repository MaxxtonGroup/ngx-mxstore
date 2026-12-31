import { GlobalStateService } from './global-state.service';
import { StoreLoggingUtil } from './util/store-logging.util';

describe( 'GlobalStateService', () => {
  afterEach( () => {
    GlobalStateService.disableDebugInfo();
    GlobalStateService.deleteSlice( 'logged' );
  } );

  it( 'logs copies of the old and the new state when debug info is enabled', () => {
    const previousSlice = { nested: { value: 1 } };
    const nextSlice = { nested: { value: 2 } };
    GlobalStateService.setState( { logged: previousSlice } );
    const log = spyOn( StoreLoggingUtil, 'log' );
    GlobalStateService.enableDebugInfo();

    GlobalStateService.setState( { logged: nextSlice } );

    const [ oldState, newState ] = log.calls.mostRecent().args[ 2 ].map( detail => detail.log );
    expect( oldState.logged ).toEqual( previousSlice );
    expect( oldState.logged.nested ).not.toBe( previousSlice.nested );
    expect( newState.logged ).toEqual( nextSlice );
    expect( newState.logged.nested ).not.toBe( nextSlice.nested );
  } );
} );
