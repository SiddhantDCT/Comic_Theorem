export function onRouterTransitionStart(url: string) {
  window.dispatchEvent(new CustomEvent('comic:navigate', { detail: new URL(url, location.href).pathname }))
}
