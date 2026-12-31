import { ActionService, StoreService } from 'ngx-mxstore';
import { from as observableFrom, Observable } from 'rxjs';
import { concatMap, debounceTime, take } from 'rxjs/operators';

interface StoreTesterAction {
  type: 'action';
  action: () => void;
}

interface StoreTesterExpect<S> {
  type: 'expect';
  action: ( done: () => void ) => void;
}

export interface StoreTesterExpectOptions<S> {
  selector?: ( state: S ) => any;
}

export class StoreTester<S extends object> {

  private actions: Array<StoreTesterAction | StoreTesterExpect<S>> = [];

  private static stateSelector( state: any ) {
    return state;
  }

  constructor( private service: StoreService<S> ) {
  }

  public withState( state: S ) {
    this.service.setState( state );
    return this;
  }

  public action( action: () => void ) {
    this.actions.push( { type: 'action', action } );
    return this;
  }

  public run( done: () => void ) {
    observableFrom( this.actions ).pipe(
      concatMap( ( action: StoreTesterAction | StoreTesterExpect<S> ) => {
        if ( action.type === 'expect' ) {
          return new Observable( subscriber => {
            action.action( () => subscriber.complete() );
          } );
        } else {
          return new Observable( subscriber => {
            action.action();
            subscriber.complete();
          } );
        }
      } ) )
      .subscribe( () => {},
        ( error ) => {
          console.error( error );
          throw error;
        }, () => {
          ActionService.__UNSAFE__resetActionDispatcher();
          done();
        } );

  }

  public expectState( state: S, options: StoreTesterExpectOptions<S> = {} ) {
    const runExpect = ( done: () => void ) => {
      this.whenStoreIsStable( ( storeState ) => {
        const selector = options.selector || StoreTester.stateSelector;
        const selectedStoreState = selector( storeState );
        const selectedState = selector( state );
        expect( selectedStoreState )
          .toEqual( selectedState );

        done();
      } );
    };

    this.actions.push( { type: 'expect', action: runExpect } );
    return this;
  }

  private whenStoreIsStable( fn: ( state: Readonly<S> ) => void ) {
    this.service.state$().pipe( debounceTime( 100 ), take( 1 ), ).subscribe( ( state ) => {
      fn( state );
    } );
  }
}
