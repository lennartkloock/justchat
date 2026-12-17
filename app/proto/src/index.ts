export type HostMessageType = "init";

/**
 * A message sent by the host and received by an extension.
 */
export interface HostMessage {
    type: HostMessageType;
}
