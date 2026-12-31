import { SimpleChange } from '@angular/core';
import { config, firstValueFrom, Observable, of } from 'rxjs';
import { filter } from 'rxjs/operators';
import {
  Action, ActionService, ActionUtil, Effect, EffectStatus, EffectUtil, GlobalStateService, Reducer, StateNotChangedError,
  StoreAware, StoreAwareComponent, StoreService,
} from 'ngx-mxstore';
import { EffectTester } from 'ngx-mxstore/testing';
import { LogType, StoreLoggingUtil } from './util/store-logging.util';

interface CounterState {
  count: number;
  status: EffectStatus;
}

class CounterActions {
  @Action()
  static increment( _payload: number ): void {}

  static load = ActionUtil.createActionWithSuccessAndFailure<number, number>( 'CounterActions/load' );
}

class CounterStore extends StoreService<CounterState> {
  @Reducer( CounterActions.increment )
  onIncrement( payload: number, state: CounterState ) {
    return { ...state, count: state.count + payload };
  }

  @Reducer( CounterActions.load.success )
  onLoadSuccess( payload: number, state: CounterState ) {
    return { ...state, count: payload };
  }

  @Reducer( CounterActions.load.setStatus )
  onLoadStatus( status: EffectStatus, state: CounterState ) {
    return { ...state, status };
  }

  @Effect( CounterActions.load.start )
  load( payload: number ): Observable<number> {
    return EffectUtil.withActionHandlers( () => of( payload * 10 ), CounterActions.load );
  }
}

@StoreAware()
class CounterHost extends StoreAwareComponent {
  changes: SimpleChange[] = [];

  constructor( public store: CounterStore ) {
    super();
  }

  ngOnChanges( changes: { [ key: string ]: SimpleChange } ) {
    this.changes.push( changes[ 'state' ] );
  }
}

let storeSeq = 0;
const newStore = () =>
  new CounterStore( `counter-spec-${ ++storeSeq }`, { count: 0, status: EffectStatus.IDLE } );

describe( 'ngx-mxstore smoke', () => {
  let store: CounterStore;

  beforeEach( () => {
    store = newStore();
  } );

  afterEach( () => {
    store.ngOnDestroy();
  } );

  it( 'applies a @Reducer when its @Action is dispatched', () => {
    CounterActions.increment( 2 );
    CounterActions.increment( 3 );

    expect( store.snapshot.count ).toBe( 5 );
  } );

  it( 'runs an @Effect via withActionHandlers: success reducer + status DONE', () => {
    CounterActions.load.start( 4 );

    expect( store.snapshot.count ).toBe( 40 );
    expect( store.snapshot.status ).toBe( EffectStatus.DONE );
  } );

  it( 'warns when the new state equals the current state', () => {
    const rangeStore = new StoreService<{ range: { from: number } }>( `range-spec-${ ++storeSeq }`, { range: { from: 1 } } );
    const warn = spyOn( console, 'warn' );

    rangeStore.setState( { range: { from: 1 } }, 'same-range' );

    expect( warn ).toHaveBeenCalledOnceWith( `State is not changed by ${ rangeStore.storeId } - same-range!` );
    rangeStore.ngOnDestroy();
  } );

  it( 'emits the updated state on state$()', async () => {
    const updated = firstValueFrom( store.state$().pipe( filter( s => s.count === 7 ) ) );

    CounterActions.increment( 7 );

    expect( ( await updated ).count ).toBe( 7 );
  } );

  it( 'routes context-aware actions only to their own store', () => {
    const other = newStore();
    try {
      ActionUtil.getContextAwareActions( CounterActions, store ).increment( 5 );

      expect( store.snapshot.count ).toBe( 5 );
      expect( other.snapshot.count ).toBe( 0 );
    } finally {
      other.ngOnDestroy();
    }
  } );

  it( 'EffectTester: the effect calls the success action with the mapped payload', ( done ) => {
    new EffectTester( store )
      .expectEffect( store.load, 4 )
      .toCallAction( CounterActions.load.success, 40 )
      .run( done );
  } );

  it( '@StoreAware forwards state changes to ngOnChanges and onDestroy$ fires', async () => {
    const host = new CounterHost( store );
    let destroyed: unknown;
    host.onDestroy$.subscribe( value => destroyed = value );

    host.ngOnInit();
    expect( host.changes.length ).toBe( 1 );
    expect( host.changes[ 0 ].firstChange ).toBeTrue();
    expect( host.changes[ 0 ].currentValue.count ).toBe( 0 );

    const updated = firstValueFrom( store.state$().pipe( filter( s => s.count === 3 ) ) );
    CounterActions.increment( 3 );
    await updated;

    const last = host.changes[ host.changes.length - 1 ];
    expect( last.firstChange ).toBeFalse();
    expect( last.currentValue.count ).toBe( 3 );
    expect( ( host as unknown as { state: CounterState } ).state.count ).toBe( 3 );

    host.ngOnDestroy();
    expect( destroyed ).toBe( 'ngOnDestroy' );
  } );
} );

interface DraftState {
  total: number;
  note?: string;
}

class DraftActions {
  @Action()
  static reset( _payload: null ): void {}

  @Action()
  static ordered( _payload: null ): void {}

  @Action()
  static partial( _payload: null ): void {}

  @Action()
  static skipped( _payload: null | undefined ): void {}

  @Action()
  static unchanged( _payload: null ): void {}

  @Action()
  static failing( _payload: null ): void {}

  @Action()
  static rename( _payload: string ): void {}
}

const initialDraft: DraftState = { total: 0 };

class DraftStore extends StoreService<DraftState> {
  calls: Array<{ priority: number, received: DraftState, returned?: DraftState }> = [];
  failure = new Error( 'reducer failure' );

  @Reducer( DraftActions.reset )
  onReset() {
    return initialDraft;
  }

  @Reducer( DraftActions.ordered, 20 )
  onOrderedLast( _payload: null, state: DraftState ) {
    return this.record( 20, state, { ...state, total: state.total * 10 } );
  }

  @Reducer( DraftActions.ordered, 10 )
  onOrderedFirst( _payload: null, state: DraftState ) {
    return this.record( 10, state, { ...state, total: state.total + 1 } );
  }

  @Reducer( DraftActions.partial )
  onPartial() {
    return { total: 5 };
  }

  @Reducer( DraftActions.skipped, 1 )
  onSkippedFirst( _payload: null, state: DraftState ) {
    return this.record( 1, state, { ...state, total: state.total + 1 } );
  }

  @Reducer( DraftActions.skipped, 2 )
  onSkippedWithoutResult( payload: null | undefined ) {
    return payload;
  }

  @Reducer( DraftActions.skipped, 3 )
  onSkippedLast( _payload: null, state: DraftState ) {
    return this.record( 3, state, { ...state, note: 'last' } );
  }

  @Reducer( DraftActions.unchanged, 1 )
  onUnchangedFirst( _payload: null, state: DraftState ) {
    return this.record( 1, state, { ...state, total: state.total + 1 } );
  }

  @Reducer( DraftActions.unchanged, 2 )
  onUnchanged(): DraftState {
    throw new StateNotChangedError( 'nothing to change' );
  }

  @Reducer( DraftActions.unchanged, 3 )
  onUnchangedLast( _payload: null, state: DraftState ) {
    return this.record( 3, state, { ...state, note: 'last' } );
  }

  @Reducer( DraftActions.failing )
  onFailing(): DraftState {
    throw this.failure;
  }

  private record( priority: number, received: DraftState, returned: DraftState ): DraftState {
    this.calls.push( { priority, received, returned } );
    return returned;
  }
}

class NamedStore extends StoreService<{ name: string }> {
  @Reducer( DraftActions.rename )
  onRename( name: string, state: { name: string } ) {
    return { ...state, name };
  }
}

describe( 'StoreService state', () => {
  const previousErrorHandler = config.onUnhandledError;
  const stores: Array<StoreService<any>> = [];
  const track = <T extends StoreService<any>>( store: T ): T => {
    stores.push( store );
    return store;
  };
  const destroy = ( store: StoreService<any> ) => {
    stores.splice( stores.indexOf( store ), 1 );
    store.ngOnDestroy();
  };
  const newDraftStore = () => track( new DraftStore( `draft-spec-${ ++storeSeq }`, initialDraft ) );
  const newNamedStore = ( id: string | undefined, name: string ) => track( new NamedStore( id, { name } ) );

  afterEach( () => {
    config.onUnhandledError = previousErrorHandler;
    stores.splice( 0 ).forEach( store => store.ngOnDestroy() );
    GlobalStateService.deleteSlice( 'preset' );
    ActionService.disableDebugInfo();
  } );

  it( 'removes an optional key that the reducer result does not have', () => {
    const store = newDraftStore();
    store.setState( { total: 0, note: 'x' } );

    DraftActions.reset( null );

    expect( 'note' in store.snapshot ).toBeFalse();
  } );

  it( 'runs two reducers in priority order and stores the result of the second', () => {
    const store = newDraftStore();

    DraftActions.ordered( null );

    expect( store.calls.map( call => call.priority ) ).toEqual( [ 10, 20 ] );
    expect( store.calls[ 1 ].received ).toBe( store.calls[ 0 ].returned! );
    expect( store.snapshot ).toBe( store.calls[ 1 ].returned! );
  } );

  it( 'drops the keys that a partial result does not have', () => {
    const store = newDraftStore();
    store.setState( { total: 1, note: 'x' } );

    DraftActions.partial( null );

    expect( store.snapshot ).toEqual( { total: 5 } );
  } );

  it( 'skips a reducer that returns undefined or null', () => {
    [ undefined, null ].forEach( result => {
      const store = newDraftStore();

      DraftActions.skipped( result );

      expect( store.calls[ 1 ].received ).toBe( store.calls[ 0 ].returned! );
      expect( store.snapshot ).toBe( store.calls[ 1 ].returned! );
      destroy( store );
    } );
  } );

  it( 'keeps the earlier result and runs the later reducers after a StateNotChangedError', () => {
    const store = newDraftStore();

    expect( () => DraftActions.unchanged( null ) ).not.toThrow();

    expect( store.calls[ 1 ].received ).toBe( store.calls[ 0 ].returned! );
    expect( store.snapshot ).toBe( store.calls[ 1 ].returned! );
  } );

  it( 'does not swallow another error of a reducer', ( done ) => {
    const store = newDraftStore();
    config.onUnhandledError = error => {
      expect( error ).toBe( store.failure );
      done();
    };

    DraftActions.failing( null );
  } );

  it( 'gives two live stores with the same id their own state', () => {
    spyOn( console, 'info' );
    const first = newNamedStore( 'shared', 'first' );
    const second = newNamedStore( 'shared', 'second' );

    expect( first.storeId ).toBe( 'shared' );
    expect( second.storeId ).toMatch( /^shared-instance-\d+$/ );

    ActionUtil.getContextAwareActions( DraftActions, first ).rename( 'renamed' );

    expect( first.snapshot.name ).toBe( 'renamed' );
    expect( second.snapshot.name ).toBe( 'second' );

    destroy( first );

    expect( second.snapshot.name ).toBe( 'second' );

    const third = newNamedStore( 'shared', 'third' );
    destroy( second );

    expect( third.snapshot.name ).toBe( 'third' );
  } );

  it( 'gives three stores created in the same millisecond their own id', () => {
    spyOn( console, 'info' );
    spyOn( Date, 'now' ).and.returnValue( 1000 );

    const ids = [ 'first', 'second', 'third' ].map( name => newNamedStore( 'shared', name ).storeId );

    expect( ids ).toEqual( [ 'shared', 'shared-instance-1000', 'shared-instance-1000-2' ] );
  } );

  it( 'gives a store after a destroyed one the plain id and its own initial state', () => {
    destroy( newNamedStore( 'shared', 'first' ) );

    const successor = newNamedStore( 'shared', 'successor' );

    expect( successor.storeId ).toBe( 'shared' );
    expect( successor.snapshot ).toEqual( { name: 'successor' } );
  } );

  it( 'uses the class name without an id', () => {
    [ undefined, null as unknown as string, '' ].forEach( id => {
      const store = newNamedStore( id, 'unnamed' );

      expect( store.storeId ).toBe( 'NamedStore' );
      destroy( store );
    } );
  } );

  it( 'keeps its own initial state when the global state already holds its id', () => {
    spyOn( console, 'info' );
    GlobalStateService.setState( { preset: { name: 'preset' } } );

    const store = newNamedStore( 'preset', 'own' );

    expect( store.storeId ).toMatch( /^preset-instance-\d+$/ );
    expect( store.snapshot ).toEqual( { name: 'own' } );
  } );

  it( 'logs a skipped reducer as ignored and the next one as run', () => {
    const store = newDraftStore();
    const log = spyOn( StoreLoggingUtil, 'log' );
    ActionService.enableDebugInfo();

    DraftActions.unchanged( null );

    const reducerLogs = log.calls.allArgs()
      .filter( ( [ type ] ) => type === LogType.REDUCER )
      .map( ( [ , subject, details ] ) => ( {
        subject,
        method: details.find( detail => detail.subject === 'method' )!.log,
        result: details.find( detail => detail.subject === 'result' )!.log,
      } ) );
    const actionType = ( DraftActions.unchanged as unknown as { ACTION_TYPE: string } ).ACTION_TYPE;
    expect( reducerLogs[ 1 ] ).toEqual( {
      subject: `REDUCER IGNORED FOR ACTION ${ actionType }`,
      method: 'DraftStore.onUnchanged',
      result: store.calls[ 0 ].returned,
    } );
    expect( reducerLogs[ 2 ] ).toEqual( {
      subject: `REDUCER RAN FOR ACTION ${ actionType }`,
      method: 'DraftStore.onUnchangedLast',
      result: store.calls[ 1 ].returned,
    } );
  } );
} );

class SelfInitialisingStore extends StoreService<DraftState> {
  @Reducer( DraftActions.reset )
  setInitialState() {
    return { total: 99 };
  }
}

describe( 'StoreService with an own setInitialState reducer', () => {
  it( 'does not run that reducer when it is created', () => {
    const reducer = spyOn( SelfInitialisingStore.prototype, 'setInitialState' ).and.callThrough();

    const store = new SelfInitialisingStore( `self-initialising-spec-${ ++storeSeq }`, initialDraft );

    expect( reducer ).not.toHaveBeenCalled();
    expect( store.snapshot ).toEqual( initialDraft );
    store.ngOnDestroy();
  } );
} );
