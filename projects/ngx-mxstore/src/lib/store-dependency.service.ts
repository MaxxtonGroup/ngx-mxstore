import { Injectable, NgZone } from "@angular/core";

@Injectable()
export class StoreDependencyService {
  constructor( public ngZone: NgZone ) { }
}
