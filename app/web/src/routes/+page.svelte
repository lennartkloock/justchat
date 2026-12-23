<script lang="ts">
    import { extensions } from "#lib/extensions.svelte.ts";

    // let chatId = $state("");

    // let messages = $state<ChatMessage[]>([]);

    // function onSubmit() {
    //     const channel = new MessageChannel();
    //     channel.port1.onmessage = (e) => {
    //         const data: ExtensionChatMessage = e.data;
    //         if (data.type === "chat_message") {
    //             messages.push(data.message);
    //         }
    //     };
    //     if (chatId) {
    //         twitch?.addChat(chatId, channel.port2);
    //     }
    //     chatId = "";
    // }
</script>

<ul>
    {#each extensions.values() as ext (ext.installationId)}
        <li>
            {ext.manifest.id}v{ext.manifest.version}: {ext.manifest.name},
            status: {ext.status}
        </li>
    {/each}
</ul>

<!--
<form onsubmit={onSubmit}>
    <input type="text" bind:value={chatId} />
    <button type="submit">Submit</button>
</form>

<ul>
    {#each messages as message (message.id)}
        <li>{message.author}: {message.text}</li>
    {/each}
</ul>
-->
