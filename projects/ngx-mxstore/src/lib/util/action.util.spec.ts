import { ActionService, ActionTypeWithPayload } from '../action.service';
import { ActionUtil } from './action.util';

describe( 'ActionUtil', () => {
  it( 'creates actions that are called and read without a payload or casts', () => {
    const single = ActionUtil.createAction<{ id: number }>( 'a' );
    const group = ActionUtil.createActionWithSuccessAndFailure<{ id: number }, number>( 'b' );
    const dispatched: Array<ActionTypeWithPayload> = [];
    const subscription = ActionService.onActions$().subscribe( action => dispatched.push( action ) );

    single();
    group.start();
    group.success();
    group.error();
    subscription.unsubscribe();

    expect( dispatched.map( action => action.payload ) ).toEqual( [ undefined, undefined, undefined, undefined ] );
    expect( dispatched.map( action => action.type ) )
      .toEqual( [ single.ACTION_TYPE, group.start.ACTION_TYPE, group.success.ACTION_TYPE, group.error.ACTION_TYPE ] );
  } );

  it( 'creates the four CRUD action groups with their own types', () => {
    const crud = ActionUtil.withCRUD<{ id: number }>( 'm' );
    const types: Array<string> = [];

    ( [ 'update', 'create', 'delete', 'read' ] as const ).forEach( operation => {
      ( [ 'start', 'success', 'error', 'setStatus' ] as const ).forEach( step => {
        const type: string = crud[ operation ][ step ].ACTION_TYPE;
        expect( type.endsWith( `/m/${ operation }/${ step }` ) ).withContext( type ).toBeTrue();
        types.push( type );
      } );
    } );

    expect( new Set( types ).size ).toBe( 16 );
  } );

  it( 'creates the pre, peri and post hook actions', () => {
    const hooks = ActionUtil.withPrePostHooks<{ id: number }>( 'm' );

    ( [ 'pre', 'peri', 'post' ] as const ).forEach( hook => {
      const type: string = hooks[ hook ].ACTION_TYPE;
      expect( type.endsWith( `/m/${ hook }` ) ).withContext( type ).toBeTrue();
    } );
  } );
} );
