import { AbstractEffectFactory, ActionUtil, StoreService } from 'ngx-mxstore';
import { Observable } from 'rxjs';
import { EffectFactoryTestBedFactory } from './effect-factory-test-bed.factory';

export class EffectTestBed<G extends object> extends StoreService<G> {
  effectToTest!: ( payload: any, state: { [ index: string]: any } ) => Observable<any>;

  public static create( factory: AbstractEffectFactory, actionToTriggerEffect: ReturnType<typeof ActionUtil.createActionWithSuccessAndFailure> ): EffectTestBed<{}> {
    return EffectFactoryTestBedFactory.createTestBedFor( factory, actionToTriggerEffect );
  }
}
