<script lang="ts">
    import twitchManifestUrl from "@justchat/twitch-extension/manifest.json?url";
    import twitchCodeUrl from "@justchat/twitch-extension/index.js?url";
    import ExtensionSandbox from "#lib/components/extension-sandbox.svelte";
    import type { ChatMessage, ExtensionMessage } from "@justchat/proto";

    let chat: ChatMessage[] = $state([]);

    function onExtensionMessage(msg: ExtensionMessage) {
        if (msg.type === "chat_message") {
            chat.push(msg.message);
        }
    }
</script>

<ExtensionSandbox
    manifestUrl={twitchManifestUrl}
    codeUrl={twitchCodeUrl}
    onMessage={onExtensionMessage}
/>

{#each chat as msg (msg.id)}
    <p>{msg.author}: {msg.text}</p>
{/each}
