<script lang="ts">
    import extCode from "@justchat/ts-extension/index.js?raw";
    import manifest from "@justchat/ts-extension/manifest.json";
    import ExtensionSandbox from "#lib/components/extension-sandbox.svelte";
</script>

<h1>Test Page for {manifest.name}</h1>

<ExtensionSandbox id="test" code={extCode} />
