<script lang="ts">
	import { Search } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { t, localizePath, type Locale } from '#lib/i18n/index.svelte.js';
	import { escapeFilterValue } from '#lib/utils/filter.js';
	import { getClientPb } from '#lib/pb.js';

	const locale = $derived(page.data.locale as Locale);

	let query = $state('');
	let loading = $state(false);

	let scrollY = $state(0);
	let heroHeight = $state(1);
	const progress = $derived(Math.min(scrollY / heroHeight, 1));
	let pointer = $state({ x: 0, y: 0 });

	function trackPointer(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		pointer = {
			x: (e.clientX / window.innerWidth) * 2 - 1,
			y: (e.clientY / window.innerHeight) * 2 - 1
		};
	}

	async function handleSearch(e: SubmitEvent) {
		e.preventDefault();
		const q = query.trim();
		if (!q || loading) return;

		const escaped = escapeFilterValue(q);
		const wrestlerFilter = `name ~ "${escaped}" || vorname ~ "${escaped}" || club.name ~ "${escaped}"`;
		const placesFilter = `name ~ "${escaped}" || location ~ "${escaped}"`;

		loading = true;
		try {
			const pb = getClientPb();
			const [wrestlerCount, placesCount] = await Promise.all([
				pb
					.collection('wrestler')
					.getList(1, 1, { filter: wrestlerFilter, fields: 'id' })
					.then((r) => r.totalItems)
					.catch(() => 0),
				pb
					.collection('places')
					.getList(1, 1, { filter: placesFilter, fields: 'id' })
					.then((r) => r.totalItems)
					.catch(() => 0)
			]);

			const target =
				wrestlerCount === 0 && placesCount > 0
					? `/places?q=${encodeURIComponent(q)}`
					: `/wrestler?q=${encodeURIComponent(q)}`;
			await goto(localizePath(target, locale));
		} finally {
			loading = false;
		}
	}
</script>

<svelte:window bind:scrollY onpointermove={trackPointer} />

<section
	class="relative isolate md:h-[min(86svh,58rem)] md:min-h-[34rem]"
	style="--s: {progress}; --mx: {pointer.x}; --my: {pointer.y}"
	bind:clientHeight={heroHeight}
>
	<div class="stage pointer-events-none absolute inset-0 overflow-hidden max-md:hidden">
		<img
			src="/images/hero/scene.webp"
			alt=""
			loading="lazy"
			class="layer scene dark:brightness-[.65]"
		/>
		<img
			src="/images/hero/wrestlers.webp"
			alt=""
			loading="lazy"
			class="layer mid dark:brightness-[.65]"
		/>
		<img
			src="/images/hero/branches.webp"
			alt=""
			loading="lazy"
			class="layer near blur-[1.5px] dark:brightness-[.65]"
		/>
		<div
			class="absolute inset-0 dark:bg-linear-to-r dark:from-background/60 dark:via-background/20 dark:via-40% dark:to-transparent dark:to-60%"
		></div>
	</div>

	<div class="relative mx-auto max-w-screen-xl px-4 pt-8 pb-6 md:pt-16 md:pb-0">
		<div>
			<p class="mb-3 text-xs font-bold tracking-[0.12em] text-outline uppercase md:text-foreground">
				{t(locale, 'home.heroEyebrow')}
			</p>
			<h1
				class="mb-5 max-w-3xl font-serif text-[clamp(2.5rem,min(6vw,9dvh),4.75rem)] leading-[1.05] font-semibold tracking-tight text-pretty text-foreground"
			>
				{t(locale, 'home.heroHeadline')}
			</h1>

			<p
				class="mb-8 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg md:text-foreground"
			>
				{t(locale, 'home.heroSubhead')}
			</p>

			<form class="mb-3 flex items-center gap-3" onsubmit={handleSearch}>
				<div
					class="flex min-h-9 max-w-sm flex-1 items-center gap-2 rounded-lg bg-surface-container px-3"
				>
					<Search size={16} class="flex-shrink-0 text-outline" />
					<input
						type="text"
						bind:value={query}
						disabled={loading}
						placeholder={t(locale, 'home.searchPlaceholder')}
						class="w-full border-0 bg-transparent text-sm outline-none placeholder:text-outline"
					/>
				</div>
				<button type="submit" class="btn-primary whitespace-nowrap" disabled={loading}>
					{loading ? t(locale, 'common.loading') : t(locale, 'home.searchButton')}
				</button>
			</form>
		</div>
	</div>
</section>

<style>
	.stage {
		mask-image:
			linear-gradient(to right, transparent, #000 2%, #000 98%, transparent),
			linear-gradient(to bottom, transparent, #000 2%, #000 93%, transparent);
		mask-composite: intersect;
	}

	.layer {
		position: absolute;
		top: -8%;
		left: -8%;
		width: 116%;
		height: 116%;
		max-width: none;
		object-fit: cover;
		object-position: 70% 50%;
		pointer-events: none;
		user-select: none;
	}

	.scene {
		translate: 0 5%;
		transform: translate3d(calc(var(--mx) * 0.4%), calc(var(--s) * 35% + var(--my) * 0.4%), 0);
	}

	.mid {
		translate: 10% 6%;
		transform: translate3d(calc(var(--mx) * -1%), calc(var(--s) * 18% + var(--my) * -0.6%), 0);
	}

	.near {
		translate: 8% -12%;
		transform: translate3d(calc(var(--mx) * -2%), calc(var(--s) * -12% + var(--my) * -1.2%), 0);
	}

	@media (prefers-reduced-motion: reduce) {
		.layer {
			transform: none;
		}
	}
</style>
