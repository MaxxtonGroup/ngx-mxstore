import { SerializationUtil } from './serialization.util';

describe( 'SerializationUtil', () => {
  it( 'decodes an empty parameter to an empty object', () => {
    expect( SerializationUtil.decode( '' ) ).toEqual( {} );
  } );
} );
