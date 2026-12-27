import type { ExtensionFetchCommand } from "@justchat/proto";
import type { Extension } from "./extensions.svelte";

export async function executeFetch(ext: Extension, command: ExtensionFetchCommand) {
    try {
        if (!command.attachSecrets || command.attachSecrets.length === 0) {
            throw new Error("proxied requests without secrets are not allowed");
        }

        const url = new URL(command.url);
        if (!ext.manifest.allowedOrigins?.includes(url.origin)) {
            throw new Error("this origin is not allowed");
        }

        if (!["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH"].includes(command.method)) {
            throw new Error("this method is not allowed");
        }

        const res = await fetch(url, {
            method: command.method,
            headers: command.headers,
            body: command.body,
            credentials: "omit",
            redirect: "error",
        });
        const body = await res.arrayBuffer();

        ext.sendMessage({
            type: "fetchResponse",
            id: command.id,
            response: {
                status: res.status,
                headers: res.headers.entries().toArray(),
                body,
            },
        });
    } catch (err) {
        const error =
            err instanceof Error ? err : new Error(String(err), { cause: err });
        ext.sendMessage({
            type: "fetchError",
            id: command.id,
            error,
        });
    }
}
