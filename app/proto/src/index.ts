export interface Manifest {
    name: string;
    version: string;
}

export type HostMessageType = "init";

/**
 * A message sent by the host and received by an extension.
 */
export interface HostMessage {
    type: HostMessageType;
}

export type ExtensionMessage = {
    type: "chat_message";
    message: ChatMessage;
};

export interface ChatMessage {
    id: string;
    author: string;
    text: string;
}
