<script>
	import { COUNTRIES } from '../lib/countries.js';
	import { directPreview, uuidFromUrl, previewUrl, fetchImage } from '../lib/aparat.js';
	import { detect } from '../lib/clef.js';

	let url = $state('');
	let country = $state('iran');
	let seconds = $state(30);
	let threshold = $state(0.85);
	let cooldown = $state(5); // minutes of quiet after the user silences the alarm
	let ringing = $state(false);
	let running = $state(false);
	let checking = $state(false);
	let last = $state(null);
	let err = $state('');
	let nextAt = $state(0);
	let now = $state(Date.now());
	let timer, ctx, silencedAt = 0;

	let remaining = $derived(Math.max(0, Math.ceil((nextAt - now) / 1000)));

	$effect(() => {
		if (!running) return;
		const id = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(id);
	});

	// Alarm: ring every 3s until silenced.
	$effect(() => {
		if (!ringing) return;
		bell();
		const id = setInterval(bell, 3000);
		return () => clearInterval(id);
	});

	let c = $derived(COUNTRIES[country]);
	let hit = $derived(last && last.probability >= threshold);

	// Synthesized bell: a few decaying inharmonic partials, no audio asset needed.
	function bell() {
		ctx ??= new AudioContext();
		const t = ctx.currentTime;
		for (const [f, g] of [[880, 0.5], [2368, 0.25], [4170, 0.12]]) {
			const o = ctx.createOscillator(), v = ctx.createGain();
			o.frequency.value = f;
			v.gain.setValueAtTime(g, t);
			v.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
			o.connect(v).connect(ctx.destination);
			o.start(t);
			o.stop(t + 2.5);
		}
	}

	async function check() {
		checking = true;
		try {
			const preview = directPreview(url) ?? (await previewUrl(uuidFromUrl(url)));
			if (!preview) throw new Error('No live preview found for this match (not live?)');
			const image = await fetchImage(preview);
			const probability = await detect(image, COUNTRIES[country]);
			last = { image, probability, country, at: new Date().toLocaleTimeString() };
			err = '';
			if (probability >= threshold && Date.now() - silencedAt >= cooldown * 60000) ringing = true;
		} catch (e) {
			err = e.message;
		}
		checking = false;
		if (running) {
			nextAt = Date.now() + seconds * 1000;
			timer = setTimeout(check, seconds * 1000);
		}
	}

	function start(e) {
		e.preventDefault();
		ctx ??= new AudioContext(); // created on click so browsers allow sound
		running = true;
		silencedAt = 0;
		check();
	}

	function stop() {
		running = false;
		ringing = false;
		clearTimeout(timer);
	}

	function silence() {
		ringing = false;
		silencedAt = Date.now();
	}
</script>

<svelte:head><title>Is {c.name} Playing?</title></svelte:head>

<main>
	<header>
		<span class="flag" aria-hidden="true">{c.flag}</span>
		<div>
			<h1>Is {c.name} playing?</h1>
			<p class="sub">Watches an Aparat Sport live stream and rings when {c.name} shows up on the scoreboard.</p>
		</div>
	</header>

	<form class="card" onsubmit={start}>
		<label class="wide">
			<span>Live page URL <small>or homepage preview image URL (no proxy needed)</small></span>
			<input type="url" bind:value={url} required placeholder="Live page URL or preview image URL" disabled={running} />
		</label>
		<label>
			<span>Country</span>
			<select bind:value={country} disabled={running}>
				{#each Object.entries(COUNTRIES) as [key, x]}
					<option value={key}>{x.flag} {x.name}</option>
				{/each}
			</select>
		</label>
		<label>
			<span>Check every (s)</span>
			<input type="number" min="10" bind:value={seconds} disabled={running} />
		</label>
		<label>
			<span>Threshold <output>{Math.round(threshold * 100)}%</output></span>
			<input type="range" min="0.05" max="0.95" step="0.05" bind:value={threshold} />
		</label>
		<label>
			<span>Quiet after silencing (min)</span>
			<input type="number" min="0" bind:value={cooldown} />
		</label>
		<div class="actions wide">
			{#if running}
				<button type="button" class="primary stop" onclick={stop}>Stop monitoring</button>
			{:else}
				<button class="primary">Start monitoring</button>
			{/if}
			<button type="button" class="ghost" onclick={bell}>🔔 Test bell</button>
			{#if running}
				<span class="status"><span class="dot" class:pulse={checking}></span>{checking ? 'Checking…' : `Next check in ${remaining}s`}</span>
			{/if}
		</div>
	</form>

	{#if ringing}
		<div class="alarm" role="alert">
			<span>🔔 {COUNTRIES[last.country].name} is on the scoreboard!</span>
			<button type="button" onclick={silence}>Silence</button>
		</div>
	{/if}

	{#if err}<p class="err" role="alert">{err}</p>{/if}

	{#if last}
		<section class="card result" class:hit aria-live="polite">
			<div class="verdict">
				<div>
					<strong>{hit ? `${COUNTRIES[last.country].name} detected` : `No ${COUNTRIES[last.country].name}`}</strong>
					<span class="time">Checked {last.at}</span>
				</div>
				<span class="pct">{(last.probability * 100).toFixed(1)}%</span>
			</div>
			<div class="meter"><div style:width="{last.probability * 100}%"></div><i style:left="{threshold * 100}%"></i></div>
			<img src={last.image} alt="Latest live preview" />
		</section>
	{/if}
</main>

<style>
	:global(:root) {
		--bg: #f4f5f7; --card: #fff; --text: #16181d; --muted: #646b78; --border: #e1e4ea;
		--accent: #2f6fed; --ok: #14a35a; --bad: #d93a3a; --track: #e9ecf1;
		color-scheme: light dark;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root) {
			--bg: #0f1115; --card: #181b21; --text: #eceef2; --muted: #9aa1ad; --border: #2a2f38;
			--accent: #5b8ef5; --ok: #2fc477; --bad: #f05a5a; --track: #262a32;
		}
	}
	:global(body) { margin: 0; background: var(--bg); color: var(--text); font: 15px/1.5 system-ui, -apple-system, sans-serif; }

	main { max-width: 760px; margin: 0 auto; padding: 32px 16px 64px; display: grid; gap: 20px; }
	header { display: flex; gap: 16px; align-items: center; }
	.flag { font-size: 52px; line-height: 1; }
	h1 { margin: 0; font-size: 28px; letter-spacing: -0.02em; }
	.sub { margin: 4px 0 0; color: var(--muted); }

	.card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 20px; box-shadow: 0 1px 2px rgb(0 0 0 / 0.04); }
	form { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
	.wide { grid-column: 1 / -1; }
	label { display: grid; gap: 6px; }
	label > span { font-size: 13px; font-weight: 600; color: var(--muted); display: flex; justify-content: space-between; }
	output { color: var(--text); font-variant-numeric: tabular-nums; }
	input, select { font: inherit; color: inherit; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 9px 11px; min-width: 0; }
	input[type='range'] { padding: 0; accent-color: var(--accent); background: none; border: 0; height: 40px; }
	input:focus-visible, select:focus-visible, button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
	input:disabled, select:disabled { opacity: 0.6; }

	.actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
	button { font: inherit; font-weight: 600; border-radius: 8px; padding: 10px 16px; cursor: pointer; border: 1px solid var(--border); }
	.primary { background: var(--accent); color: #fff; border-color: transparent; }
	.primary.stop { background: var(--bad); }
	.ghost { background: transparent; color: var(--text); }
	.status { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 14px; margin-left: auto; }
	.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); }
	.pulse { animation: pulse 1s infinite; }
	@keyframes pulse { 50% { opacity: 0.3; } }
	@media (prefers-reduced-motion: reduce) { .pulse { animation: none; } }

	.alarm { position: sticky; top: 12px; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-radius: 12px; background: var(--ok); color: #fff; font-weight: 700; font-size: 17px; box-shadow: 0 6px 20px rgb(0 0 0 / 0.18); animation: pulse 1s infinite; }
	.alarm button { background: #fff; color: var(--ok); border: 0; font-size: 16px; padding: 10px 22px; }
	@media (prefers-reduced-motion: reduce) { .alarm { animation: none; } }
	.err { margin: 0; padding: 12px 16px; border-radius: 10px; background: color-mix(in srgb, var(--bad) 12%, transparent); color: var(--bad); }

	.result { display: grid; gap: 14px; border-left: 4px solid var(--muted); }
	.result.hit { border-left-color: var(--ok); background: color-mix(in srgb, var(--ok) 7%, var(--card)); }
	.verdict { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
	.verdict strong { display: block; font-size: 18px; }
	.hit .verdict strong, .hit .pct { color: var(--ok); }
	.time { color: var(--muted); font-size: 13px; }
	.pct { font-size: 32px; font-weight: 700; font-variant-numeric: tabular-nums; }
	.meter { position: relative; height: 8px; border-radius: 4px; background: var(--track); }
	.meter div { height: 100%; border-radius: 4px; background: var(--muted); transition: width 0.4s; }
	.hit .meter div { background: var(--ok); }
	.meter i { position: absolute; top: -4px; bottom: -4px; width: 2px; background: var(--text); }
	img { width: 100%; border-radius: 10px; display: block; }

	@media (max-width: 560px) {
		form { grid-template-columns: 1fr; }
		.status { margin-left: 0; }
	}
</style>
