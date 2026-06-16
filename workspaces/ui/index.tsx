import { withReact } from '@vyriy/hoc';
import { element } from '@vyriy/render/element';

import { App } from '@p/ui';

const Root = withReact(() => <App apiUrl={process.env.API_URL} />);

element({
  root: document.getElementById('root'),
  component: <Root />,
});
