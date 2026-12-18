import { type ExtensionMessage, type HostMessage } from "@justchat/proto";

let sink: MessagePort | undefined = undefined;

window.onmessage = (msg) => {
    // Ignore messages that are not received from the host
    if (msg.source !== window.parent) {
        return;
    }

    const data: HostMessage = msg.data;
    if (data.type === "init") {
        sink = msg.ports[0];
        onInit();
    }
};

function onInit() {
    let n = 0;

    setInterval(() => {
        const msg: ExtensionMessage = {
            type: "chat_message",
            message: { id: n.toString(), author: "Test", text: "text " + n },
        };
        sink?.postMessage(msg);
        n++;
    }, 1000);
}
