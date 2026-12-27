export interface Manifest {
    manifestVersion: number;
    id: string;
    name: string;
    version: string;
    allowedOrigins?: string[];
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
    | { type: "fetchError"; id: string; error: Error }
    | { type: "fetchResponse"; id: string; response: FetchResponse }
    | { type: "terminate" };

export interface FetchResponse {
    status: number;
    headers: [string, string][];
    body: ArrayBuffer;
}

/**
 * A message sent by an extension and received by the host.
 */
export type ExtensionMessage =
    | {
          type: "fetch";
          command: ExtensionFetchCommand;
      }
    | {
          type: "storeSecret";
          command: ExtensionStoreSecretCommand;
      }
    | {
          type: "deleteSecret";
          key: string;
      }
    | { type: "terminated" };

export interface ExtensionFetchCommand {
    id: string;
    method: FetchCommandMethod;
    url: string;
    headers: [string, string][];
    body?: ArrayBuffer;
    attachSecrets: FetchCommandAttachSecret[];
}

export type FetchCommandMethod =
    "GET" | "HEAD" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface FetchCommandAttachSecret {
    type: "authorizationBearer";
    key: string;
}

export interface ExtensionStoreSecretCommand {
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

let port: MessagePort;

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
            port = msg.ports[0];
            onInit?.(port);
        } else {
            console.error("invalid message, expected init", msg);
        }
    };
}

function handleMessage(
    msg: MessageEvent<HostMessage>,
    onAddChat?: (chat_id: string, port: MessagePort) => void,
    onTerminate?: () => void,
) {
    if (msg.data.type === "addChat" && msg.ports[0]) {
        onAddChat?.(msg.data.chatId, msg.ports[0]);
    } else if (msg.data.type === "fetchResponse") {
        const pending = pendingFetches.get(msg.data.id);
        if (pending) {
            pending.resolve(msg.data.response);
            pendingFetches.delete(msg.data.id);
        }
    } else if (msg.data.type === "fetchError") {
        const pending = pendingFetches.get(msg.data.id);
        if (pending) {
            pending.reject(msg.data.error);
            pendingFetches.delete(msg.data.id);
        }
    } else if (msg.data.type === "terminate") {
        onTerminate?.();
    } else {
        console.error("invalid message", msg);
    }
}

interface PendingFetch {
    resolve: (res: FetchResponse) => void;
    reject: (err: Error) => void;
}

const pendingFetches = new Map<string, PendingFetch>();

export function proxyFetch(
    url: string,
    attachSecrets: FetchCommandAttachSecret[],
    method?: FetchCommandMethod,
    headers?: [string, string][],
    body?: ArrayBuffer,
): Promise<FetchResponse> {
    if (!port) {
        throw new Error("uninitialized");
    }

    const id = crypto.randomUUID();
    const msg: ExtensionMessage = {
        type: "fetch",
        command: {
            id,
            method: method ?? "GET",
            url,
            headers: headers ?? [],
            body,
            attachSecrets,
        },
    };
    port.postMessage(msg);

    return new Promise((resolve, reject) => {
        pendingFetches.set(id, {
            resolve,
            reject,
        });
    });
}
