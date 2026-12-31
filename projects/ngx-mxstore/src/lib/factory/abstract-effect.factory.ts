import { Observable } from 'rxjs';
import { ActionUtil } from '../util/action.util';

export abstract class AbstractEffectFactory {

  public abstract createEffect( actionHandlers: ReturnType<typeof ActionUtil.createActionWithSuccessAndFailure> ): ( payload: any, state: { [ index: string]: any } ) => Observable<any>;

  public createSuccessReducer( payload: any, state: { [ index: string ]: any } ): { [ index: string ]: any } {
    return state;
  }
}
