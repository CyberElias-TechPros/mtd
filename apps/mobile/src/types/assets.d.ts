/**
 * Metro resolves image imports to an opaque asset id (a number on native, an
 * object on web), so each extension is declared once here rather than every
 * call site casting `require(...)` to `any`.
 */
declare module '*.jpg' {
  const asset: number;
  export default asset;
}

declare module '*.png' {
  const asset: number;
  export default asset;
}
