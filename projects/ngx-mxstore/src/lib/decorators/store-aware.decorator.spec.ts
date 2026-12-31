import { Subject } from 'rxjs';
import { StoreAwareComponent } from './store-aware.decorator';

function LazyOnDestroy(): PropertyDecorator {
  return ( target: object, propertyKey: string | symbol ) => {
    Object.defineProperty( target, propertyKey, {
      get() {
        this.mxtNgOnDestroyHookSubject = this.mxtNgOnDestroyHookSubject || new Subject();
        return this.mxtNgOnDestroyHookSubject.asObservable();
      },
    } );
  };
}

class RedeclaringComponent extends StoreAwareComponent {
  @LazyOnDestroy()
  override onDestroy$!: Subject<any>;
}

class PlainComponent extends StoreAwareComponent {}

const expectDestroyNotification = ( component: StoreAwareComponent ) => {
  const received: Array<unknown> = [];
  let completed = false;
  component.onDestroy$.subscribe( { next: value => received.push( value ), complete: () => completed = true } );

  component.ngOnDestroy();

  expect( received ).toEqual( [ 'ngOnDestroy' ] );
  expect( completed ).toBeTrue();
};

describe( 'StoreAwareComponent', () => {
  it( 'lets a subclass redeclare onDestroy$', () => {
    expectDestroyNotification( new RedeclaringComponent() );
  } );

  it( 'notifies onDestroy$ without redeclaring it', () => {
    expectDestroyNotification( new PlainComponent() );
  } );
} );
