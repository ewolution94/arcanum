/* Four places: a secret, the create page, the explainer and your own list. Nothing else.
 *
 * The home is the explainer, and the create page sits at /new. That is not a taste: Cloudflare
 * Access guards the create side, and an Access app matches by path, so the page that seals has to
 * live under a path of its own — loading it is what performs the handshake that gives the owner the
 * cookie the API then needs. It also means a stranger who lands on the bare host is told what this
 * is, instead of being shown a form that would refuse them. */

export type Route =
  | { page: 'create' }
  | { page: 'secret'; id: string }
  | { page: 'how' }
  | { page: 'mine' }
  | { page: 'lost' };

function parse(path: string): Route {
  if (path === '/' || path === '/how') return { page: 'how' };
  if (path === '/new') return { page: 'create' };
  if (path === '/mine') return { page: 'mine' };
  const secret = path.match(/^\/s\/([a-f0-9]{16})$/);
  if (secret) return { page: 'secret', id: secret[1] };
  return { page: 'lost' };
}

class Router {
  route = $state<Route>(parse(location.pathname));

  constructor() {
    addEventListener('popstate', () => (this.route = parse(location.pathname)));
  }

  /** The fragment is dropped on every move: a key never follows you to another page. */
  go(path: string) {
    history.pushState(null, '', path);
    this.route = parse(path);
    scrollTo(0, 0);
  }
}

export const router = new Router();
