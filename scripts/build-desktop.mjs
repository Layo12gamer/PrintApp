import { build } from 'vite';

process.env.ELECTRON_BUILD = 'true';
await build();
