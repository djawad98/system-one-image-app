const API = '/aparat-api/'; // proxied to https://www.aparatsport.ir/api/fa/v2/ (see vite.config.js)

/** Direct preview image URL (right-click a homepage thumbnail > Copy image address) -> itself, else null. */
export function directPreview(url) {
	const u = new URL(url);
	return /(^|\.)aparatsport\.ir$/.test(u.hostname) && /\/preview\/[^/]+\.(jpe?g|png|webp)$/i.test(u.pathname) ? url : null;
}

/** Live page URL like https://www.aparatsport.com/m/fKqfbda805A3EA9 -> uuid */
export function uuidFromUrl(url) {
	const u = new URL(url);
	if (!/(^|\.)aparatsport\.(com|ir)$/.test(u.hostname)) throw new Error('Not an aparatsport URL');
	const m = u.pathname.match(/^\/ml?\/([A-Za-z0-9]+)/);
	if (!m) throw new Error('Expected a live page URL like /m/<id>');
	return m[1];
}

/** Recursively find the live entry with this uuid that carries a preview thumb. */
export function findPreview(node, uuid) {
	if (Array.isArray(node)) {
		for (const n of node) {
			const r = findPreview(n, uuid);
			if (r) return r;
		}
	} else if (node && typeof node === 'object') {
		if (node.uuid === uuid && node.thumb_website) return node.thumb_website;
		return findPreview(Object.values(node), uuid);
	}
	return null;
}

async function json(path) {
	const res = await fetch(API + path);
	if (!res.ok) throw new Error(`aparatsport ${res.status}`);
	return res.json();
}

/** Preview image URL from the homepage live row; falls back to the match page data. */
export async function previewUrl(uuid) {
	return (
		findPreview(await json('home/home/home_data'), uuid) ??
		findPreview(await json(`match/match/get_live_match_page_data?device_type=website&uuid=${uuid}`), uuid)
	);
}

/** Preview CDN sends CORS headers, so the browser fetches it directly. */
export async function fetchImage(url) {
	const u = new URL(url);
	if (!/(^|\.)aparatsport\.ir$/.test(u.hostname)) throw new Error('Unexpected preview host');
	u.searchParams.set('_', Date.now()); // bust CDN cache, preview refreshes in place
	const res = await fetch(u);
	if (!res.ok) throw new Error(`preview ${res.status}`);
	const blob = await res.blob();
	if (!/^image\/(png|jpeg|webp)$/.test(blob.type)) throw new Error(`unsupported image type ${blob.type}`);
	return new Promise((resolve, reject) => {
		const r = new FileReader();
		r.onload = () => resolve(r.result);
		r.onerror = () => reject(new Error('Could not read preview image'));
		r.readAsDataURL(blob);
	});
}
