import { PUBLIC_CLEF_URL, PUBLIC_CLEF_KEY, PUBLIC_CLEF_MODEL } from '$app/env/public';

/** Probability (0..1) that the scoreboard in `image` shows `country`. */
export async function detect(image, country) {
	const res = await fetch(PUBLIC_CLEF_URL, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${PUBLIC_CLEF_KEY}` },
		body: JSON.stringify({
			model: PUBLIC_CLEF_MODEL,
			state: 'Screenshot of a live sports broadcast. Read the on-screen scoreboard.',
			images: [image],
			questions: {
				match: {
					type: 'noul',
					instructions: `Does the scoreboard show an athlete or team from ${country.name} (e.g. ${country.cues})?`
				}
			}
		})
	});
	const body = await res.json().catch(() => null);
	if (!res.ok || !body?.result) throw new Error(body?.error?.message ?? `Clef ${res.status}`);
	return body.result.answers.match.noul;
}
