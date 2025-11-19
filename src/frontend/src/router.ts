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
        div.innerHTML = '<h1>404 - Page Not Found</h1>';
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
   */
  private extractParams(pattern: string, path: string): RouteParams | null {
    const paramNames = pattern.match(/:\w+/g)?.map((p) => p.slice(1)) || [];
    const regexPattern = '^' + pattern.replace(/:\w+/g, '([^/]+)') + '$';
    const values = path.match(new RegExp(regexPattern));

    if (!values) return null;

    const params: RouteParams = {};
    paramNames.forEach((name, index) => {
      const value = values[index + 1];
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
    this.appContainer.innerHTML = '';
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
   * Main route handler
   */
  private handleRoute(): void {
    this.currentPath = window.location.pathname;

    const matched = this.matchRoute(this.currentPath);

    if (matched) {
      const content = matched.route.handler(matched.params);
      this.render(content);
    } else {
      const content = this.notFoundHandler({});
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
