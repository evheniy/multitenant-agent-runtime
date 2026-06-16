// Browser mount point: wires the `@p/ui` cockpit to the build-time `API_URL`
// and renders it into the page root.
import { withReact } from '@vyriy/hoc';
import { element } from '@vyriy/render/element';

import { App } from '@p/ui';

const Root = withReact(() => <App apiUrl={process.env.API_URL} />);

element({
  root: document.getElementById('root'),
  component: <Root />,
});
