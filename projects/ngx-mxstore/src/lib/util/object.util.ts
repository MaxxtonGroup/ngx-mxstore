/**
 * @license
 * Copyright Maxxton Group. All Rights Reserved.
 */

// The remaining object types ObjectUtil.cloneDeep copies property by property.
const CLONEABLE_TAGS = new Set( [ '[object Object]', '[object Array]', '[object Arguments]', '[object Map]', '[object Set]' ] );

/**
 * Util class with useful object related functions.
 */
export class ObjectUtil {

  /**
   * Creates a deep clone of an object.
   *
   * Unlike the native structuredClone(), this preserves prototypes, so class
   * instances keep their methods and still satisfy `instanceof`. Dates, RegExps,
   * Maps, Sets, typed arrays, boxed primitives and circular references are all
   * handled. Map keys, functions and every type lodash cannot clone (Errors,
   * Promises, WeakMaps, WeakSets, Files, Blobs, DOM nodes and other host objects)
   * are carried across by reference rather than being cloned.
   *
   * Deliberate differences from lodash `cloneDeep`: a function or Error passed in
   * directly is returned as is (lodash returns `{}`), objects without a prototype
   * keep a null prototype, and arrays keep their holes and extra own properties.
   */
  static cloneDeep<T>( obj: T ): T {
    return ObjectUtil.cloneDeepInternal( obj, new WeakMap<object, any>() );
  }

  private static cloneDeepInternal<T>( value: T, seen: WeakMap<object, any> ): T {
    // Primitives and functions are carried across as-is.
    if ( value === null || typeof value !== 'object' ) {
      return value;
    }

    const source = value as unknown as object;
    if ( seen.has( source ) ) {
      return seen.get( source );
    }

    if ( value instanceof Date ) {
      return new Date( value.getTime() ) as unknown as T;
    }
    if ( value instanceof RegExp ) {
      const pattern = new RegExp( value.source, value.flags );
      pattern.lastIndex = value.lastIndex;
      return pattern as unknown as T;
    }
    // Boxed primitives keep their value in an internal slot, so they are rebuilt from it.
    if ( value instanceof Number || value instanceof String || value instanceof Boolean ) {
      return Object( value.valueOf() );
    }
    if ( value instanceof ArrayBuffer ) {
      return value.slice( 0 ) as unknown as T;
    }
    if ( value instanceof DataView ) {
      return new DataView( value.buffer.slice( 0 ), value.byteOffset, value.byteLength ) as unknown as T;
    }
    if ( ArrayBuffer.isView( value ) ) {
      return new ( value.constructor as any )( value );
    }
    // As in lodash, any other type is carried across by reference, the same as functions.
    // Errors, Promises, WeakMaps, Files, Blobs and DOM nodes keep their state in internal
    // slots, so a copy would pass `instanceof` but lose that state or throw on use.
    if ( !CLONEABLE_TAGS.has( Object.prototype.toString.call( value ) ) ) {
      return value;
    }

    const prototype = Object.getPrototypeOf( source );
    let clone: any;

    if ( Array.isArray( value ) ) {
      clone = new Array( value.length );
      if ( prototype !== Array.prototype ) {
        Object.setPrototypeOf( clone, prototype );
      }
      seen.set( source, clone );
    } else if ( value instanceof Map ) {
      clone = new Map();
      if ( prototype !== Map.prototype ) {
        Object.setPrototypeOf( clone, prototype );
      }
      seen.set( source, clone );
      value.forEach( ( entryValue, entryKey ) => clone.set(
        entryKey,
        ObjectUtil.cloneDeepInternal( entryValue, seen )
      ) );
    } else if ( value instanceof Set ) {
      clone = new Set();
      if ( prototype !== Set.prototype ) {
        Object.setPrototypeOf( clone, prototype );
      }
      seen.set( source, clone );
      value.forEach( entryValue => clone.add( ObjectUtil.cloneDeepInternal( entryValue, seen ) ) );
    } else {
      // Object.create keeps the prototype, which is what keeps class methods alive.
      clone = Object.create( prototype );
      seen.set( source, clone );
    }

    // Object.keys already yields only own enumerable string keys, which avoids a
    // per-property descriptor lookup on the hot path.
    const keys = Object.keys( source );
    for ( let i = 0; i < keys.length; i++ ) {
      const key = keys[ i ];
      clone[ key ] = ObjectUtil.cloneDeepInternal( ( source as any )[ key ], seen );
    }

    const symbols = Object.getOwnPropertySymbols( source );
    for ( let i = 0; i < symbols.length; i++ ) {
      const symbol = symbols[ i ];
      if ( Object.prototype.propertyIsEnumerable.call( source, symbol ) ) {
        clone[ symbol ] = ObjectUtil.cloneDeepInternal( ( source as any )[ symbol ], seen );
      }
    }

    return clone;
  }

  static deepFreeze<T>( object: T ): Readonly<T> {
    Object.freeze( object );

    const oIsFunction = typeof object === "function";
    const hasOwnProp = Object.prototype.hasOwnProperty;

    Object.getOwnPropertyNames( object ).forEach( ( prop ) => {
      if ( hasOwnProp.call( object, prop )
        && ( oIsFunction ? prop !== 'caller' && prop !== 'callee' && prop !== 'arguments' : true )
        && ( object as any )[ prop ] !== null
        && ( typeof ( object as any )[ prop ] === "object" || typeof ( object as any )[ prop ] === "function" )
        && !Object.isFrozen( ( object as any )[ prop ] ) ) {
        ObjectUtil.deepFreeze( ( object as any )[ prop ] );
      }
    } );

    return object;
  }
}
