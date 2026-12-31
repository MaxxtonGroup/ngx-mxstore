import { AbstractEffectFactory, ActionUtil, EffectUtil } from 'ngx-mxstore';
import { of } from 'rxjs';
import { EffectTestBed } from './effect-test-bed';
import { EffectTester } from './effect-tester';

class DoublingEffectFactory extends AbstractEffectFactory {
  createEffect( actionHandlers: ReturnType<typeof ActionUtil.createActionWithSuccessAndFailure> ) {
    return ( payload: number ) => EffectUtil.withActionHandlers( () => of( payload * 2 ), actionHandlers );
  }
}

describe( 'EffectTestBed', () => {
  it( 'runs the effect of the factory, which calls the success action', ( done ) => {
    const actions = ActionUtil.createActionWithSuccessAndFailure<number, number>( 'effect-test-bed-spec' );
    const testBed = EffectTestBed.create( new DoublingEffectFactory(), actions );

    new EffectTester( testBed )
      .expectEffect( testBed.effectToTest, 4 )
      .toCallAction( actions.success, 8 )
      .run( () => {
        testBed.ngOnDestroy();
        done();
      } );
  } );
} );
