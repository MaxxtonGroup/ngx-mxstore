import { RouterStoreSelectors } from './router-store.selectors';
import { RouterStoreState } from './router-store.service';

const stateOf = ( activeRoute: object ) => ( { activeRoute } ) as unknown as RouterStoreState;
const stateWithQueryParams = ( queryParams: object ) => stateOf( { queryParams } );
const stateWithFilter = ( filter: string ) => stateWithQueryParams( { filter } );

class DeepestComponent {}

describe( 'RouterStoreSelectors', () => {
  it( 'selects the active route and its query parameters', () => {
    const activeRoute = { queryParams: { page: '1' } };

    expect( RouterStoreSelectors.getActiveRoute( stateOf( activeRoute ) ) ).toBe( activeRoute as never );
    expect( RouterStoreSelectors.getActiveQueryParams( stateOf( activeRoute ) ) ).toBe( activeRoute.queryParams );
  } );

  it( 'tells whether a query parameter is present', () => {
    const state = stateWithQueryParams( { page: '1' } );

    expect( RouterStoreSelectors.hasQueryParam( state, 'page' ) ).toBeTrue();
    expect( RouterStoreSelectors.hasQueryParam( state, 'size' ) ).toBeFalse();
    expect( RouterStoreSelectors.getQueryParam( state, 'page' ) ).toBe( '1' );
  } );

  it( 'decodes an encoded JSON query parameter', () => {
    const value = { ids: [ 1, 2 ], name: 'a & b' };

    const state = stateWithFilter( encodeURIComponent( JSON.stringify( value ) ) );

    expect( RouterStoreSelectors.getDecodedQueryParam( state, 'filter' ) ).toEqual( value );
  } );

  it( 'returns a missing query parameter and a list unchanged', () => {
    const ids = [ '1', '2' ];
    const state = stateWithQueryParams( { ids } );

    expect( RouterStoreSelectors.getDecodedQueryParam( state, 'filter' ) ).toBeUndefined();
    expect( RouterStoreSelectors.getDecodedQueryParam( state, 'ids' ) ).toBe( ids );
  } );

  it( 'returns an empty object and logs an error for a query parameter that is not valid JSON', () => {
    const logError = spyOn( console, 'error' );

    const decoded = RouterStoreSelectors.getDecodedQueryParam( stateWithFilter( 'not-valid-json' ), 'filter' );

    expect( decoded ).toEqual( {} );
    expect( logError ).toHaveBeenCalledTimes( 1 );
  } );

  it( 'removes dangerous keys from a decoded query parameter', () => {
    const state = stateWithFilter( encodeURIComponent( '{"a":1,"__proto__":{"b":2},"constructor":3,"prototype":4}' ) );

    const decoded = RouterStoreSelectors.getDecodedQueryParam( state, 'filter' );

    expect( Object.keys( decoded ) ).toEqual( [ 'a' ] );
    expect( Object.getPrototypeOf( decoded ) ).toBe( Object.prototype );
  } );

  it( 'selects the parameters of the deepest child route', () => {
    const oneLevel = { params: {}, firstChild: { params: { id: '1' } } };
    const threeLevels = { params: {}, firstChild: { params: {}, firstChild: { params: {}, firstChild: { params: { id: '3' } } } } };

    expect( RouterStoreSelectors.getDeepestParams( stateOf( { params: { id: '0' } } ) ) ).toBeNull();
    expect( RouterStoreSelectors.getDeepestParams( stateOf( oneLevel ) ) ).toEqual( { id: '1' } );
    expect( RouterStoreSelectors.getDeepestParams( stateOf( threeLevels ) ) ).toEqual( { id: '3' } );
  } );

  it( 'selects the component name of the deepest child route', () => {
    const withComponent = stateOf( { firstChild: { component: DeepestComponent } } );
    const withoutComponent = stateOf( { firstChild: { component: null } } );

    expect( RouterStoreSelectors.getComponentNameFromURL( withComponent ) ).toBe( 'DeepestComponent' );
    expect( RouterStoreSelectors.getComponentNameFromURL( withoutComponent ) ).toBeUndefined();
  } );
} );
