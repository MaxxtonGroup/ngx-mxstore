import { Injectable, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StoreDependencyService } from './store-dependency.service';
import { StoreService } from './store.service';

@Injectable()
class InjectedStore extends StoreService<{ a: number }> {
  constructor( storeDependencyService: StoreDependencyService ) {
    super( 'di', { a: 1 }, storeDependencyService.ngZone );
  }
}

describe( 'StoreDependencyService', () => {
  it( 'lets Angular create a store that runs in the injected zone', () => {
    TestBed.configureTestingModule( { providers: [ StoreDependencyService, InjectedStore ] } );

    const store = TestBed.inject( InjectedStore );

    expect( store.snapshot ).toEqual( { a: 1 } );
    expect( ( store as unknown as { storeNgZone: NgZone } ).storeNgZone ).toBe( TestBed.inject( NgZone ) );
    store.ngOnDestroy();
  } );
} );
