import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Data, NavigationEnd, NavigationStart, Params, Router } from '@angular/router';
import { ActionService, StoreDependencyService } from 'ngx-mxstore';
import { Subject, Subscription } from 'rxjs';
import { RouterStoreActions } from './router-store.actions';
import { RouterStoreService } from './router-store.service';

describe( 'RouterStoreService', () => {
  let queryParams: Subject<Params>;
  let data: Subject<Data>;
  let fragment: Subject<string | null>;
  let events: Subject<unknown>;
  const routeSnapshot = { queryParams: {} };
  let store: RouterStoreService;
  let dispatched: Array<{ type: string, payload?: unknown }>;
  let subscription: Subscription;

  const actionType = ( action: unknown ) => ( action as { ACTION_TYPE: string } ).ACTION_TYPE;
  const dispatchedActions = () => dispatched.map( ( { type, payload } ) => ( { type, payload } ) );

  beforeEach( () => {
    queryParams = new Subject();
    data = new Subject();
    fragment = new Subject();
    events = new Subject();
    TestBed.configureTestingModule( {
      providers: [
        RouterStoreService,
        StoreDependencyService,
        { provide: Router, useValue: { events } },
        { provide: ActivatedRoute, useValue: { queryParams, data, fragment, snapshot: routeSnapshot } },
      ],
    } );
    store = TestBed.inject( RouterStoreService );
    dispatched = [];
    subscription = ActionService.onActions$().subscribe( action => dispatched.push( action ) );
  } );

  afterEach( () => {
    subscription.unsubscribe();
    store.ngOnDestroy();
  } );

  it( 'is created by Angular and exposes the snapshot of the active route', () => {
    expect( store.snapshot.activeRoute ).toBe( routeSnapshot as never );
  } );

  it( 'dispatches the query parameters, data and fragment of the route', () => {
    queryParams.next( { page: '1' } );
    data.next( { title: 'home' } );
    fragment.next( 'top' );
    fragment.next( null );

    expect( dispatchedActions() ).toEqual( [
      { type: actionType( RouterStoreActions.queryParamsChanged ), payload: { page: '1' } },
      { type: actionType( RouterStoreActions.dataChanged ), payload: { title: 'home' } },
      { type: actionType( RouterStoreActions.fragmentChanged ), payload: 'top' },
      { type: actionType( RouterStoreActions.fragmentChanged ), payload: null },
    ] );
  } );

  it( 'dispatches navigationEnd with the URL after redirects and nothing on a navigation start', () => {
    events.next( new NavigationStart( 1, '/requested' ) );
    events.next( new NavigationEnd( 1, '/requested', '/redirected' ) );

    expect( dispatchedActions() ).toEqual( [
      { type: actionType( RouterStoreActions.navigationEnd ), payload: '/redirected' },
    ] );
  } );

  it( 'emits the state at once and again after each route event', () => {
    const states: Array<unknown> = [];
    const stateSubscription = store.state$().subscribe( state => states.push( state.activeRoute ) );

    expect( states.length ).toBe( 1 );

    queryParams.next( {} );
    data.next( {} );
    fragment.next( null );
    events.next( new NavigationEnd( 1, '/a', '/a' ) );
    stateSubscription.unsubscribe();

    expect( states ).toEqual( [ routeSnapshot, routeSnapshot, routeSnapshot, routeSnapshot, routeSnapshot ] );
  } );
} );
