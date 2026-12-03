import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

if (process.platform === 'win32') {
  const systemUserInfo = os.userInfo.bind(os);
  os.userInfo = (...args) => {
    try {
      return systemUserInfo(...args);
    } catch {
      return {
        username: process.env.USERNAME || process.env.USER || 'windows-user',
        uid: -1,
        gid: -1,
        shell: null,
        homedir: os.homedir(),
      };
    }
  };
}

const require = createRequire(import.meta.url);
const drizzleEntryPath = require.resolve('drizzle-kit');
const drizzleCliPath = path.join(path.dirname(drizzleEntryPath), 'bin.cjs');
await import(pathToFileURL(drizzleCliPath).href);
