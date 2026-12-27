<script lang="ts">
    import favicon from "#lib/assets/favicon.svg";
    import ExtensionSandbox from "#lib/components/extension-sandbox.svelte";
    import { extensions } from "#lib/extensions.svelte.ts";
    import type { LayoutProps } from "./$types";

    let { children }: LayoutProps = $props();
</script>

<svelte:head>
    <link rel="icon" href={favicon} />
    <meta http-equiv="content-security-policy" content="frame-src blob:">
</svelte:head>

{#each extensions.values() as ext (ext.installationId)}
    {#if ext.isAlive}
        <ExtensionSandbox
            manifest={ext.manifest}
            codeUrl={ext.codeUrl}
            connect={() => ext.connect()}
        />
    {/if}
{/each}

{@render children()}
