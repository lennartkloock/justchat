<script lang="ts">
    import favicon from "#lib/assets/favicon.svg";
    import ExtensionSandbox from "#lib/components/extension-sandbox.svelte";
    import { extensions } from "#lib/extensions.svelte.ts";
    import type { LayoutProps } from "./$types";

    let { children }: LayoutProps = $props();
</script>

<svelte:head>
    <link rel="icon" href={favicon} />
</svelte:head>

{#each Object.values(extensions) as ext (ext.installationId)}
    <ExtensionSandbox extension={ext} />
{/each}

{@render children()}
