// Serves the static Storybook build and runs the interaction tests (play functions) against it with the test runner.
import { spawn } from 'node:child_process';
import { createServer } from 'http-server';

const port = Number(process.env.SB_PORT ?? 6106);
const server = createServer({ root: 'dist/storybook/shared-ui', cache: -1, silent: true });
server.listen(port, '127.0.0.1', () => {
  const junit = process.env.SB_JUNIT ? ['--junit'] : [];
  const child = spawn('npx', ['test-storybook', '-c', 'libs/shared-ui/.storybook', '--url', `http://127.0.0.1:${port}`, '--browsers', 'chromium', ...junit], {
    stdio: 'inherit',
    shell: true,
    env: { ...process.env },
  });
  child.on('exit', (code) => {
    server.close();
    process.exit(code ?? 1);
  });
});
