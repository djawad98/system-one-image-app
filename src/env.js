import { defineEnvVars } from '@sveltejs/kit/env';

// Public: the browser calls Clef directly, so these ship in the client bundle.
export const variables = defineEnvVars({
	PUBLIC_CLEF_URL: { public: true, static: true },
	PUBLIC_CLEF_KEY: { public: true, static: true },
	PUBLIC_CLEF_MODEL: { public: true, static: true }
});
