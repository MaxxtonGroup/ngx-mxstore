import { Injectable } from '@angular/core';
import { ActivatedRoute, ActivatedRouteSnapshot, Data, NavigationEnd, Params, Router } from '@angular/router';
import { StoreDependencyService, StoreService } from 'ngx-mxstore';
import { Subject } from 'rxjs';
import { filter, map, startWith } from 'rxjs/operators';
import { RouterStoreActions } from './router-store.actions';

export interface RouterStoreState {
  activeRoute: ActivatedRouteSnapshot;
}

/*
* Special Store used to make use of the state of the router in a component or in a different service.
* */
@Injectable()
export class RouterStoreService extends StoreService<RouterStoreState> {

  private routeUpdated: Subject<void> = new Subject();

  constructor( storeDependencyService: StoreDependencyService, public router: Router, private route: ActivatedRoute ) {
    super( undefined, undefined, storeDependencyService.ngZone );
    this.listenToNavigationEvents();
  }

  override state$ = () => {
    return this.routeUpdated.asObservable().pipe(
      startWith( () => this.snapshot ),
      map( () => this.snapshot ),
      filter( a => a != null ),
    );
  }

  override get snapshot(): Readonly<RouterStoreState> {
    return { activeRoute: this.route.snapshot };
  }

  private listenToNavigationEvents() {
    this.route.queryParams.subscribe( ( queryParams: Params ) => {
      this.routeUpdated.next();
      RouterStoreActions.queryParamsChanged( queryParams );
    } );

    this.route.data.subscribe( ( data: Data ) => {
      this.routeUpdated.next();
      RouterStoreActions.dataChanged( data );
    } );

    this.route.fragment.subscribe( data => {
      this.routeUpdated.next();
      RouterStoreActions.fragmentChanged( data as string );
    } );

    this.router.events.subscribe( ( event: NavigationEnd | any ) => {
      if ( event instanceof NavigationEnd ) {
        this.routeUpdated.next();
        RouterStoreActions.navigationEnd( event.urlAfterRedirects );
      }
    } );
  }

}
