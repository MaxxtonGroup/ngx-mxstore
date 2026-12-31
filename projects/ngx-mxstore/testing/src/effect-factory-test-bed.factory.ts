import { AbstractEffectFactory, ActionUtil, Effect, StoreDependencyService } from 'ngx-mxstore';
import { EffectTestBed } from './effect-test-bed';
import { mockStoreDependencyService } from './mock-store-dependency.service';

export class EffectFactoryTestBedFactory {

  public static createTestBedFor( factory: AbstractEffectFactory, actionToTriggerEffect: ReturnType<typeof ActionUtil.createActionWithSuccessAndFailure> ): EffectTestBed<{}> {

    // tslint:disable-next-line:max-classes-per-file
    class EffectBedStoreService extends EffectTestBed<{}> {

      @Effect( actionToTriggerEffect )
      override effectToTest = this.factoryToTest.createEffect( actionToTriggerEffect );

      constructor( storeDependencyService: StoreDependencyService, private factoryToTest: AbstractEffectFactory ) {
        super( 'test', {}, storeDependencyService.ngZone );
      }
    }

    return new EffectBedStoreService(
      mockStoreDependencyService,
      factory
    );
  }
}
