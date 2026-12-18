<script lang="ts">
    import type {
        ExtensionMessage,
        HostMessage,
        Manifest,
    } from "@justchat/proto";

    let {
        manifestUrl,
        codeUrl,
        onMessage,
    }: {
        manifestUrl: string | URL;
        codeUrl: string | URL;
        onMessage?: (msg: ExtensionMessage) => void;
    } = $props();

    async function loadExtension(
        manifestUrl: string | URL,
        codeUrl: string | URL,
    ) {
        const manifest: Manifest = await fetch(manifestUrl).then((r) =>
            r.json(),
        );
        const code = await fetch(codeUrl).then((r) => r.text());

        return {
            manifest,
            code,
        };
    }

    function makeSrc(code: string): string {
        // replace script tags, otherwise the code would break
        code = code.replace(/<\/script/gi, "<\\/script");
        const html = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<script type="module">${code}</${"script"}>`;
        return URL.createObjectURL(new Blob([html], { type: "text/html" }));
    }

    const channel = new MessageChannel();
    channel.port1.onmessage = onIframeMessage;

    function iframeOnLoad(e: Event) {
        if (!(e.target instanceof HTMLIFrameElement)) {
            return;
        }

        URL.revokeObjectURL(e.target.src);
        let msg: HostMessage = { type: "init" };
        e.target.contentWindow?.postMessage(msg, "*", [channel.port2]);
    }

    function onIframeMessage(e: MessageEvent) {
        onMessage?.(e.data);
    }
</script>

{#await loadExtension(manifestUrl, codeUrl) then { manifest, code }}
    <iframe
        class="extension-iframe"
        title={manifest.name}
        src={makeSrc(code)}
        sandbox="allow-scripts"
        onload={iframeOnLoad}
    ></iframe>
{/await}

<style>
    .extension-iframe {
        display: none;
    }
</style>
