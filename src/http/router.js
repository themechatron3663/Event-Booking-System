export function createRouter() {
  const routes = [];

  function add(method, path, handler) {
    routes.push({
      method: method.toUpperCase(),
      path,
      handler,
    });
  }

  function match(method, pathname) {
    const requestMethod = method.toUpperCase();

    for (const route of routes) {
      if (route.method !== requestMethod) {
        continue;
      }

      const routeParts = route.path.split('/').filter(Boolean);
      const requestParts = pathname.split('/').filter(Boolean);

      if (routeParts.length !== requestParts.length) {
        continue;
      }

      const params = {};
      let matched = true;

      for (let i = 0; i < routeParts.length; i++) {
        const routePart = routeParts[i];
        const requestPart = requestParts[i];

        if (routePart.startsWith(':')) {
          try {
            params[routePart.slice(1)] = decodeURIComponent(requestPart);
          } catch {
            matched = false;
            break;
          }
        } else if (routePart !== requestPart) {
          matched = false;
          break;
        }
      }

      if (matched) {
        return { handler: route.handler, params };
      }
    }

    return null;
  }

  return { add, match };
}