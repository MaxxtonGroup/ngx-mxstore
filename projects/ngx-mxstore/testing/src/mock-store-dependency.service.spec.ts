import { NgZone } from '@angular/core';
import { StoreDependencyService } from 'ngx-mxstore';
import { mockStoreDependencyService } from './mock-store-dependency.service';

describe( 'mockStoreDependencyService', () => {
  it( 'is a StoreDependencyService with an NgZone', () => {
    expect( mockStoreDependencyService ).toBeInstanceOf( StoreDependencyService );
    expect( mockStoreDependencyService.ngZone ).toBeInstanceOf( NgZone );
  } );
} );
