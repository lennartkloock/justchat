import {
    registerMessageHandler,
    type ExtensionChatMessage,
} from "@justchat/proto";

registerMessageHandler(onInit, onAddChat);

function onInit(_port: MessagePort) {
    console.log("Twitch Extension initialized");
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
