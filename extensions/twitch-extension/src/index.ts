import {
    proxyFetch,
    registerMessageHandler,
    type ExtensionChatMessage,
} from "@justchat/proto";

registerMessageHandler(onInit, onAddChat);

function onInit(_port: MessagePort) {
    console.log("Twitch Extension initialized");
    proxyFetch("https://webhook.site/c7f8f36e-9bc4-48e5-9535-e292e7a92ad7").then((r) => {
        const decoder = new TextDecoder();
        const text = decoder.decode(r.body);
        console.log("response", text);
    }).catch((e) => console.log("error", e));
}

function onAddChat(chatId: string, port: MessagePort) {
    let n = 0;
    setInterval(() => {
        const msg: ExtensionChatMessage = {
            type: "chatMessage",
            message: {
                id: `${chatId}${n}`,
                author: chatId,
                text: "text " + n,
            },
        };
        port.postMessage(msg);
        n++;
    }, 1000);
}
