import { mockFn, mockSpyOn } from './mock-api';

describe( 'mock-api', () => {
  const testGlobals = window as unknown as { vi?: unknown, jest?: unknown };
  const fakeRunner = () => ( { fn: jasmine.createSpy( 'fn' ), spyOn: jasmine.createSpy( 'spyOn' ) } );

  afterEach( () => {
    delete testGlobals.vi;
    delete testGlobals.jest;
  } );

  describe( 'vitest branch', () => {

    it( 'mockFn should resolve to vi.fn() in the normal Vitest environment', () => {
      const vitest = fakeRunner();
      const jestRunner = fakeRunner();
      vitest.fn.and.returnValue( 'vitest-mock' );
      testGlobals.vi = vitest;
      testGlobals.jest = jestRunner;

      expect( mockFn() ).toBe( 'vitest-mock' );
      expect( jestRunner.fn ).not.toHaveBeenCalled();
    } );

    it( 'mockSpyOn should resolve to vi.spyOn() in the normal Vitest environment', () => {
      const vitest = fakeRunner();
      const jestRunner = fakeRunner();
      vitest.spyOn.and.returnValue( 'vitest-spy' );
      testGlobals.vi = vitest;
      testGlobals.jest = jestRunner;
      const obj = { method: () => 'original' };

      expect( mockSpyOn( obj, 'method' ) ).toBe( 'vitest-spy' );
      expect( vitest.spyOn ).toHaveBeenCalledWith( obj, 'method' );
      expect( jestRunner.spyOn ).not.toHaveBeenCalled();
    } );

  } );

  describe( 'jest branch', () => {

    it( 'mockFn should resolve to the jest global when vi is absent', () => {
      const jestRunner = fakeRunner();
      jestRunner.fn.and.returnValue( 'fake-fn-result' );
      testGlobals.jest = jestRunner;

      const result = mockFn();

      expect( jestRunner.fn ).toHaveBeenCalled();
      expect( result ).toBe( 'fake-fn-result' );
    } );

    it( 'mockSpyOn should resolve to the jest global when vi is absent', () => {
      const jestRunner = fakeRunner();
      jestRunner.spyOn.and.returnValue( 'fake-spy-result' );
      testGlobals.jest = jestRunner;
      const obj = { method: () => 'original' };

      const result = mockSpyOn( obj, 'method' );

      expect( jestRunner.spyOn ).toHaveBeenCalledWith( obj, 'method' );
      expect( result ).toBe( 'fake-spy-result' );
    } );

  } );

  describe( 'neither runner present', () => {

    it( 'mockFn should throw an error naming both runners', () => {
      expect( () => mockFn() ).toThrowError( /Vitest/ );
      expect( () => mockFn() ).toThrowError( /Jest/ );
    } );

  } );

} );
