import { NgZone } from '@angular/core';
import { StoreDependencyService } from 'ngx-mxstore';

export const mockStoreDependencyService = new StoreDependencyService(
  new NgZone( { enableLongStackTrace: false } )
);
