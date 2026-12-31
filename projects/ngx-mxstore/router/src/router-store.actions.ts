import { Params } from '@angular/router';
import { Action } from 'ngx-mxstore';

export class RouterStoreActions {

  @Action()
  static queryParamsChanged( params: Params ) {
  }

  @Action()
  static dataChanged<T>( data: T ) {
  }

  @Action()
  static fragmentChanged<T>( data: string ) {
  }

  @Action()
  static navigationEnd<T>( data: string ) {
  }

}
