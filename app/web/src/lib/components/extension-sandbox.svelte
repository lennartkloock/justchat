<script lang="ts">
    import type { Manifest } from "@justchat/proto";

    let {
        manifest,
        codeUrl,
        connect,
    }: {
        manifest: Manifest;
        codeUrl: string;
        connect?: () => MessagePort;
    } = $props();

    let iframeLoaded = false;
    let loadCode = $derived(fetch(codeUrl).then((r) => r.text()));

    function makeIframeSrc(code: string, allowedOrigins?: string[]): string {
        const connectSrc = allowedOrigins?.join(" ") || "'none'";
        // replace script tags, otherwise the code would break
        code = code.replace(/<\/script/gi, "<\\/script");
        const html = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src ${connectSrc}; script-src 'unsafe-inline'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<script type="module">${code}</${"script"}>`;
        return URL.createObjectURL(new Blob([html], { type: "text/html" }));
    }

    function iframeOnLoad(e: Event) {
        if (!(e.target instanceof HTMLIFrameElement)) return;
        if (iframeLoaded) return;

        URL.revokeObjectURL(e.target.src);

        const port = connect?.();
        if (port) {
            e.target.contentWindow?.postMessage({ type: "init" }, "*", [port]);
        }
        iframeLoaded = true;
    }
</script>

{#await loadCode then code}
    <iframe
        class="extension-iframe"
        title={manifest.name}
        src={makeIframeSrc(code)}
        sandbox="allow-scripts"
        onload={iframeOnLoad}
    ></iframe>
{/await}

<style>
    .extension-iframe {
        display: none;
    }
</style>
