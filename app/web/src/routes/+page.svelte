<script lang="ts">
    import extCode from "ts-extension/index.js?raw";
    import manifest from "ts-extension/manifest.json";
    import ExtensionSandbox from "#lib/components/extension-sandbox.svelte";
</script>

<h1>Test Page for {manifest.name}</h1>

<ExtensionSandbox id="test" code={extCode} />
