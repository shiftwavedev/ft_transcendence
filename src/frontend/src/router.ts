export type RouteHandler = (params: RouteParams) => HTMLElement;
export type RouteParams = Record<string, string>;

export interface RouteConfig {
  path: string;
  handler: RouteHandler;
}

interface MatchedRoute {
  route: RouteConfig;
  params: RouteParams;
}

// Constants for route parameter matching
const ROUTE_PARAM_PATTERN = /:\w+/g; // Pattern to find :param in routes (e.g., ":id", ":userId")
const ROUTE_PARAM_REPLACEMENT = '([^/]+)'; // Regex pattern to capture parameter values (anything except '/')

export class Router {
  private routes: RouteConfig[] = [];
  private currentPath: string = '/';
  private notFoundHandler: RouteHandler;

  constructor(
    private appContainer: HTMLElement,
    notFoundHandler?: RouteHandler
  ) {
    this.notFoundHandler =
      notFoundHandler ||
      (() => {
        const div = document.createElement('div');
        const h1 = document.createElement('h1');
        h1.textContent = '404 - Page Not Found';
        div.appendChild(h1);
        return div;
      });

    // @ref : https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event
    window.addEventListener('popstate', () => this.handleRoute());

    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target.tagName === 'A' && target.hasAttribute('data-link')) {
        event.preventDefault();
        const href = target.getAttribute('href');
        if (href) this.navigate(href);
      }
    });
  }

  /**
   * Extract route parameters from path
   *
   * @example
   * extractParams('/post/:id/:slug', '/post/42/hello-world')
   * // Returns: { id: '42', slug: 'hello-world' }
   */
  private extractParams(pattern: string, path: string): RouteParams | null {
    // Extract parameter names from pattern (ex: ":id" → "id")
    // Ex: "/user/:id" → ["id"]
    const paramNames = pattern.match(ROUTE_PARAM_PATTERN)?.map((p) => p.slice(1)) || [];

    // Transform pattern into regex (ex: "/user/:id" → "^/user/([^/]+)$")
    // Replace ":id" with "([^/]+)" to capture the value
    const regexPattern = '^' + pattern.replace(ROUTE_PARAM_PATTERN, ROUTE_PARAM_REPLACEMENT) + '$';

    // Test if path matches the pattern
    // matchResult[0] = full match, matchResult[1+] = captured groups
    const matchResult = path.match(new RegExp(regexPattern));
    if (!matchResult) return null; // No match

    // Build params object from captured values
    // Ex: paramNames=["id"], matchResult=["/user/123", "123"] → { id: "123" }
    const params: RouteParams = {};
    paramNames.forEach((name, index) => {
      const value = matchResult[index + 1]; // index + 1 because matchResult[0] is the full match
      if (value !== undefined) {
        params[name] = value;
      }
    });

    return params;
  }

  /**
   * Render content to app container
   */
  private render(content: HTMLElement): void {
    this.appContainer.replaceChildren();
    this.appContainer.appendChild(content);
  }

  /**
   * Match current path to a route
   */
  private matchRoute(path: string): MatchedRoute | null {
    for (const route of this.routes) {
      const params = this.extractParams(route.path, path);
      if (params !== null) {
        return { route, params };
      }
    }
    return null;
  }

  /**
   * Extract query parameters from URL
   */
  private extractQueryParams(): RouteParams {
    const params: RouteParams = {};
    const urlParams = new URLSearchParams(window.location.search);
    urlParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  }

  /**
   * Main route handler
   */
  private handleRoute(): void {
    this.currentPath = window.location.pathname;

    const matched = this.matchRoute(this.currentPath);
    const queryParams = this.extractQueryParams();

    if (matched) {
      const allParams = { ...matched.params, ...queryParams };
      const content = matched.route.handler(allParams);
      this.render(content);
    } else {
      const content = this.notFoundHandler(queryParams);
      this.render(content);
    }
  }

  /**
   * Add a route to the router
   */
  addRoute(config: RouteConfig): Router {
    this.routes.push(config);
    return this;
  }

  /**
   * Navigate to a path programmatically
   */
  navigate(path: string): void {
    window.history.pushState(null, '', path);
    this.handleRoute();
  }

  /**
   * Start the router
   */
  start(): void {
    this.handleRoute();
  }
}
