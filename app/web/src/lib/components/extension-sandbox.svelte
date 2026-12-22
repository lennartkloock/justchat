<script lang="ts">
    import type { Extension } from "#lib/extensions.svelte.ts";
    import type {
        ExtensionMessage,
        HostMessage,
    } from "@justchat/proto";

    let {
        extension,
    }: {
        extension: Extension;
    } = $props();

    let render = $state(extension.enabled);

    $effect(() => {
        if (extension.enabled) {
            render = true;
        } else {
            channel?.port1.postMessage({ type: "terminate" }, []);
            // timeout of 5 seconds
            const timeout = setTimeout(() => (render = false), 5000);
            return () => {
                clearTimeout(timeout);
            };
        }
    });

    let loadCode = $derived(fetch(extension.codeUrl).then((r) => r.text()));

    function makeIframeSrc(code: string): string {
        // replace script tags, otherwise the code would break
        code = code.replace(/<\/script/gi, "<\\/script");
        const html = `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<script type="module">${code}</${"script"}>`;
        return URL.createObjectURL(new Blob([html], { type: "text/html" }));
    }

    let channel: MessageChannel | undefined = undefined;

    function iframeOnLoad(e: Event) {
        if (!(e.target instanceof HTMLIFrameElement)) {
            return;
        }

        URL.revokeObjectURL(e.target.src);

        channel = new MessageChannel();
        channel.port1.onmessage = onExtensionMessage;
        e.target.contentWindow?.postMessage({ type: "init" }, "*", [
            channel.port2,
        ]);
    }

    function onExtensionMessage(e: MessageEvent<ExtensionMessage>) {
        if (e.data.type === "fetch") {
            // TODO
        } else if (e.data.type === "storeSecret") {
            // TODO
        } else if (e.data.type === "deleteSecret") {
            // TODO
        } else if (e.data.type === "terminated") {
            render = false;
        }
    }

    export function addChat(chatId: string, port: MessagePort) {
        const msg: HostMessage = { type: "addChat", chatId };
        channel?.port1.postMessage(msg, [port]);
    }
</script>

{#if render}
    {#await loadCode then code}
        <iframe
            class="extension-iframe"
            title={extension.manifest.name}
            src={makeIframeSrc(code)}
            sandbox="allow-scripts"
            onload={iframeOnLoad}
        ></iframe>
    {/await}
{/if}

<style>
    .extension-iframe {
        display: none;
    }
</style>
