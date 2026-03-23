import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	optimizeDeps: {
		exclude: [
			'@electric-sql/pglite',
			'@jsquash/avif',
			'@jsquash/jpeg',
			'@jsquash/png',
			'@jsquash/resize'
		]
	},
	worker: {
		format: 'es'
	}
});
