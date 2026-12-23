export interface Manifest {
    manifestVersion: number;
    id: string;
    name: string;
    version: string;
}

/**
 * A message sent by the host and received by an extension.
 */
export type HostMessage =
    // the message port is sent as a transferable
    | { type: "init" }
    | {
          type: "addChat";
          chatId: string;
          // the chat message port is sent as a transferable
      }
    | { type: "terminate" };

/**
 * A message sent by an extension and received by the host.
 */
export type ExtensionMessage =
    | {
          type: "fetch";
          method: "GET" | "HEAD" | "POST" | "PUT" | "DELETE" | "PATCH";
          url: string;
          headers: [string, string][];
          // the body is sent as a transferable
          attachSecrets: AttachSecret[];
      }
    | {
          type: "storeSecret";
          secret: NewSecret;
      }
    | {
          type: "deleteSecret";
          key: string;
      }
    | { type: "terminated" };

export interface AttachSecret {
    type: "authorizationBearer";
    key: string;
}

export interface NewSecret {
    key: string;
    value: string;
    allowedOrigins: string[];
}

/**
 * A message sent by an extension on a chat message port and received by the host.
 */
export type ExtensionChatMessage = {
    type: "chatMessage";
    message: ChatMessage;
};

export interface ChatMessage {
    id: string;
    author: string;
    text: string;
}

function handleMessage(
    msg: MessageEvent<HostMessage>,
    onAddChat?: (chat_id: string, port: MessagePort) => void,
    onTerminate?: () => void,
) {
    if (msg.data.type === "addChat" && msg.ports[0]) {
        onAddChat?.(msg.data.chatId, msg.ports[0]);
    } else if (msg.data.type === "terminate") {
        onTerminate?.();
    } else {
        console.error("invalid message", msg);
    }
}

/**
 * This function is intended to be called inside an extension.
 */
export function registerMessageHandler(
    onInit?: (port: MessagePort) => void,
    onAddChat?: (chat_id: string, port: MessagePort) => void,
    onTerminate?: () => void,
) {
    window.onmessage = (msg) => {
        // Ignore messages that are not received from the host
        if (msg.source !== window.parent) {
            return;
        }

        if (msg.data.type === "init" && msg.ports[0]) {
            msg.ports[0].onmessage = (e) => {
                handleMessage(e, onAddChat, onTerminate);
            };
            onInit?.(msg.ports[0]);
        } else {
            console.error("invalid message, expected init", msg);
        }
    };
}
