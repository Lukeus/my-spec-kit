declare module 'lodash.merge' {
  function merge<TObject, TSource>(object: TObject, ...sources: TSource[]): TObject & TSource;
  export = merge;
}
