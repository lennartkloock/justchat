import twitchManifest from "@justchat/twitch-extension/manifest.json";
import twitchCodeUrl from "@justchat/twitch-extension/index.js?url";
import {
    type ExtensionMessage,
    type HostMessage,
    type Manifest,
} from "@justchat/proto";
import { SvelteMap } from "svelte/reactivity";
import { executeFetch } from "./extension-api";

const LOCAL_STORAGE_KEY = "justchat-extensions";
const KILL_TIMEOUT_MS = 5000;
const ALLOWED_ORIGIN_PATTERN = /^(https|wss):\/\/[a-z0-9.-]+(:\d+)?$/;
const BUILTINS = [{ manifest: twitchManifest, codeUrl: twitchCodeUrl }];

function defaultExtensions(): ExtensionsMap {
    const arr = BUILTINS.map((e) => new Extension(e.manifest, e.codeUrl));
    return new SvelteMap(arr.map((e) => [e.installationId, e]));
}

/**
 * `initializing` - the init message wasn't sent yet
 * `running` - the init message was sent and the channel is established
 * `terminating` - the terminate message was sent and the host is waiting for the terminated confirmation
 * `terminated` - the extensions terminated successfully
 * `killed` - the extension was killed because it took too long to confirm termination
 */
export type ExtensionStatus =
    "initializing" | "running" | "terminating" | "terminated" | "killed";

export class Extension {
    readonly installationId: string;
    status = $state<ExtensionStatus>("terminated");
    #port?: MessagePort;
    #killTimeout?: ReturnType<typeof setTimeout>;

    constructor(
        readonly manifest: Manifest,
        readonly codeUrl: string,
        installationId?: string,
        enabled = true,
    ) {
        if (manifest.manifestVersion !== 1) {
            throw new Error("unsupported manifest version");
        }
        if (manifest.allowedOrigins && !manifest.allowedOrigins.every((o) => ALLOWED_ORIGIN_PATTERN.test(o))) {
            throw new Error("invalid allowed origin");
        }

        this.installationId = installationId ?? crypto.randomUUID();
        if (enabled) {
            this.status = "initializing";
        }
    }
    toStored(): StoredExtension {
        return {
            installationId: this.installationId,
            manifest: this.manifest,
            enabled: this.enabled,
            codeUrl: this.codeUrl,
        };
    }
    get enabled() {
        return this.status === "initializing" || this.status === "running";
    }
    get isAlive() {
        return this.enabled || this.status === "terminating";
    }
    enable() {
        if (this.isAlive) {
            return;
        }
        this.status = "initializing";
        save(extensions);
    }
    disable() {
        if (!this.enabled) {
            // already terminating, terminated or killed
            return;
        }
        if (!this.#port) {
            // if it's still initializing and there is no channel yet
            this.#stop("terminated");
            return;
        }

        this.status = "terminating";
        this.#port.postMessage({
            type: "terminate",
        } satisfies HostMessage);
        this.#killTimeout = setTimeout(
            () => this.#stop("killed"),
            KILL_TIMEOUT_MS,
        );
        save(extensions);
    }
    #stop(cause: "terminated" | "killed") {
        clearTimeout(this.#killTimeout);
        this.#port?.close();
        this.#port = undefined;
        this.status = cause;
        save(extensions);
    }
    connect(): MessagePort {
        const channel = new MessageChannel();
        channel.port1.onmessage = (e) => this.#onMessage(e.data);
        this.#port = channel.port1;
        this.status = "running";
        return channel.port2;
    }
    #onMessage(msg: ExtensionMessage) {
        switch (msg.type) {
            case "terminated":
                this.#stop("terminated");
                break;
            case "fetch":
                executeFetch(this, msg.command);
                break;
            case "storeSecret":
            case "deleteSecret":
                // TODO
                break;
        }
    }
    sendMessage(msg: HostMessage) {
        const transfer = msg.type === "fetchResponse" ? [msg.response.body] : [];
        this.#port?.postMessage(msg, transfer);
    }
}

type ExtensionsMap = SvelteMap<string, Extension>;

interface StoredExtensions {
    version: 1;
    data: StoredExtension[];
}

interface StoredExtension {
    installationId: string;
    manifest: Manifest;
    enabled: boolean;
    codeUrl: string;
}

function storedIntoMap(stored: StoredExtensions): ExtensionsMap {
    // storage version upgrade logic
    const arr = stored.data.flatMap((e) => {
        try {
            const builtin = BUILTINS.find((b) => b.manifest.id === e.manifest.id);
            const ext = new Extension(
                builtin?.manifest ?? e.manifest,
                builtin?.codeUrl ?? e.codeUrl,
                e.installationId,
                e.enabled,
            );
            return [[e.installationId, ext] satisfies [string, Extension]];
        } catch (err) {
            console.error("skipping invalid extension", e.installationId, err);
            return [];
        }
    });
    return new SvelteMap(arr);
}

function load(): ExtensionsMap | null {
    const data = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        return null;
    }

    try {
        return storedIntoMap(JSON.parse(data));
    } catch (e) {
        console.error("failed to parse stored extensions", e);
        return null;
    }
}

function save(data: ExtensionsMap) {
    const stored: StoredExtensions = {
        version: 1,
        data: data
            .values()
            .map((e) => e.toStored())
            .toArray(),
    };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stored));
}

export const extensions = load() ?? defaultExtensions();

export async function installExtension(
    manifestUrl: string,
    codeUrl: string,
): Promise<Extension> {
    const manifest = await fetch(manifestUrl).then((r) => r.json());
    const newExt = new Extension(manifest, codeUrl);
    const existingEntry = extensions
        .values()
        .find((e) => e.manifest.id === newExt.manifest.id);
    if (existingEntry) {
        return existingEntry;
    }
    extensions.set(newExt.installationId, newExt);
    save(extensions);
    return newExt;
}
