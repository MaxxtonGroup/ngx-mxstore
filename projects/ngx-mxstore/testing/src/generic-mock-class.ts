import { mockFn, mockSpyOn } from './mock-api';

export class GenericMockClass<T> {

  public proxies: { [ index: string ]: any } = {};
  public spies: { [ index: string ]: any } = {};
  public overrides: { [ index: string ]: any } = {};

  static create<T>( overrides: { [ index: string ]: any } = {} ): GenericMockClass<T> & T {
    return new GenericMockClass( overrides ) as GenericMockClass<T> & T;
  }

  asProxy (): any {
    const handler: ProxyHandler<GenericMockClass<T>> = {

      get( target: any, prop: string ) {
        if (typeof target[ prop ] !== 'undefined') {
          return target[ prop ];
        } else {

          if ( target.overrides.hasOwnProperty( prop ) ) {
            target.proxies[ prop ] = target.overrides[ prop ];
          } else {
            target.proxies[ prop ] = mockFn();
          }

          target.spies[ prop ] = mockSpyOn( target.proxies, prop );
          return target.proxies[ prop ];
        }
      }
    };

    return new Proxy( this, handler );
  }

  getSpyFor( spyFor: string ) {
    if ( this.spies.hasOwnProperty( spyFor ) ) {
      return this.spies[ spyFor ];
    }

    const noopObj = { noop: mockFn() };
    return mockSpyOn( noopObj, 'noop' );
  }

  override( overrides: { [ index: string ]: any } ) {
    this.proxies = { ...this.proxies, ...overrides };
    this.overrides = { ...this.overrides, ...overrides };
  }

  private constructor ( overrides: { [ index: string ]: any } ) {
    this.overrides = overrides;
    return this.asProxy();
  }
}
