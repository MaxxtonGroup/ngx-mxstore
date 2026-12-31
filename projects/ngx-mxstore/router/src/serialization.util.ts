/**
 * Utility class for deserialisation of URL parameters.
 */
export class SerializationUtil {

  static decode( urlParam: string ): any {
    if ( !urlParam ) {
      return {};
    }
    try {
      return JSON.parse( decodeURIComponent( urlParam ), ( key, value ) => {
        if ( key === '__proto__' || key === 'constructor' || key === 'prototype' ) {
          return undefined; // strip dangerous keys
        }
        return value;
      } );
    } catch ( e ) {
      console.error( 'Error decoding parameter:', e );
      return {};
    }
  }
}
