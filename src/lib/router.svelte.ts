/* Four places: the create page, a secret, the explainer and your own list. Nothing else.
 *
 * The create page is the home, as it should be. Cloudflare Access guards the whole host and lets
 * the reader's paths through by name (a bypass application over /s/*, /api/s/* and the static
 * files), rather than guarding a list of create-side paths: that way the owner meets the login on
 * the page they came for, and nothing else here can be opened without one. */

export type Route =
  | { page: 'create' }
  | { page: 'secret'; id: string }
  | { page: 'how' }
  | { page: 'mine' }
  | { page: 'lost' };

function parse(path: string): Route {
  if (path === '/') return { page: 'create' };
  if (path === '/how') return { page: 'how' };
  if (path === '/mine') return { page: 'mine' };
  const secret = path.match(/^\/s\/([a-f0-9]{16})$/);
  if (secret) return { page: 'secret', id: secret[1] };
  return { page: 'lost' };
}

class Router {
  route = $state<Route>(parse(location.pathname));
  /* Bumped on every move, so a page can be keyed on it and start over when you ask for it again —
     "New secret" on the create page itself has to give a blank form, not leave a sealed one up. */
  nonce = $state(0);

  /** Set by a page that would lose something: it's handed the way out and asks first. */
  guard: ((leave: () => void) => void) | null = null;
  #here = location.pathname;

  constructor() {
    addEventListener('popstate', () => {
      const path = location.pathname;
      if (this.guard && path !== this.#here) {
        // The browser has gone already: put the page's address back, and go on once the answer is yes.
        history.pushState(null, '', this.#here);
        return this.guard(() => this.go(path));
      }
      this.#here = path;
      this.route = parse(path);
    });
  }

  /** The fragment is dropped on every move: a key never follows you to another page. */
  go(path: string) {
    if (this.guard) return this.guard(() => this.go(path));
    this.#here = path;
    history.pushState(null, '', path);
    this.route = parse(path);
    this.nonce += 1;
    scrollTo(0, 0);
  }
}

export const router = new Router();
