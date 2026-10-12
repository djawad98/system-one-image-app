import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { defineConfig } from 'vite';

// aparatsport's JSON API only allows its own origin, so the browser reaches it through this proxy.
// ponytail: proxy exists only under `vite dev`/`vite preview`; static hosting needs an equivalent rewrite rule.
const proxy = {
	'/aparat-api': {
		target: 'https://www.aparatsport.ir',
		changeOrigin: true,
		rewrite: (p) => p.replace(/^\/aparat-api/, '/api/fa/v2'),
		headers: { 'User-Agent': 'Mozilla/5.0' }
	}
};

export default defineConfig({
	plugins: [sveltekit({ adapter: adapter() })],
	server: { proxy },
	preview: { proxy }
});
