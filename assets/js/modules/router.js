export function getRouteFromHash() {
  const route = window.location.hash.replace("#", "");
  return route === "week2" || route === "week4" ? route : "landing";
}

export function setRoute(route) {
  window.location.hash = route === "landing" ? "" : route;
}
