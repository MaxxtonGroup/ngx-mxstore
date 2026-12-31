import { RouterStoreState } from './router-store.service';
import { RouterUtil } from './router.util';
import { SerializationUtil } from './serialization.util';

export class RouterStoreSelectors {
  static getActiveRoute( state: RouterStoreState ) {
    return state.activeRoute;
  }

  static getActiveQueryParams( state: RouterStoreState ) {
    return RouterStoreSelectors.getActiveRoute( state ).queryParams;
  }

  static hasQueryParam( state: RouterStoreState, paramKey: string ) {
    const params = RouterStoreSelectors.getActiveQueryParams( state );
    return params && params.hasOwnProperty( paramKey );
  }

  static getQueryParam( state: RouterStoreState, paramKey: string ) {
    const params = RouterStoreSelectors.getActiveQueryParams( state );
    return params[ paramKey ];
  }

  static getDecodedQueryParam( state: RouterStoreState, paramKey: string ) {
    const value = RouterStoreSelectors.getQueryParam( state, paramKey );
    return value && typeof value === 'string' ? SerializationUtil.decode( value ) : value;
  }

  static getDeepestParams( state: RouterStoreState ): any {
    return RouterUtil.getDeepestUrlValues( RouterStoreSelectors.getActiveRoute( state ), 'params' );
  }

  static getComponentNameFromURL( state: RouterStoreState ): string {
    return RouterUtil.getDeepestUrlValues( RouterStoreSelectors.getActiveRoute( state ), 'component' )?.name;
  }

}
