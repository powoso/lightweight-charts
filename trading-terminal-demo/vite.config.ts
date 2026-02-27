import { defineConfig } from 'vite';

export default defineConfig({
	base: './',
	root: '.',
	server: {
		port: 4321,
		strictPort: false,
	},
});
