// Side-effect CSS imports have no TypeScript source. Give them the same
// shape Next uses for CSS modules so `import "./globals.css"` type-checks
// without replacing `*.module.css` class maps.
declare module "*.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

declare module "swiper/css" {}
declare module "swiper/css/*" {}
