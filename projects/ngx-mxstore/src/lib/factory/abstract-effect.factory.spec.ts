import { of } from 'rxjs';
import { AbstractEffectFactory } from './abstract-effect.factory';

class EmptyEffectFactory extends AbstractEffectFactory {
  createEffect() {
    return () => of( null );
  }
}

describe( 'AbstractEffectFactory', () => {
  it( 'returns the state it was given from its success reducer', () => {
    const state = { count: 1 };

    expect( new EmptyEffectFactory().createSuccessReducer( 2, state ) ).toBe( state );
  } );
} );
