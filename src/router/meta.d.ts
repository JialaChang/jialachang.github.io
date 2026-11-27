import 'vue-router';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    // Printed to the console whenever the page is entered.
    quote?: string;
  }
}
