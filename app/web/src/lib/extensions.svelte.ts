import twitchManifestUrl from "@justchat/twitch-extension/manifest.json?url";
import twitchCodeUrl from "@justchat/twitch-extension/index.js?url";
import type { Manifest } from "@justchat/proto";

const LOCAL_STORAGE_KEY = "justchat-extensions";

async function defaultExtensions(): Promise<ExtensionsMap> {
    return arrIntoMap([
        await makeEntry(twitchManifestUrl, twitchCodeUrl),
    ]);
}

export interface Extension {
    installationId: string;
    enabled: boolean;
    manifest: Manifest;
    codeUrl: string;
}

type ExtensionsMap = { [installtionId: string]: Extension };

interface StoredExtensions {
    version: 1;
    data: Extension[];
}

function arrIntoMap(arr: Extension[]): ExtensionsMap {
    const map: ExtensionsMap = {};
    for (const ext of arr) {
        map[ext.installationId] = ext;
    }
    return map;
}

function load(): ExtensionsMap | null {
    const data = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!data) {
        return null;
    }
    const dataJson: StoredExtensions = JSON.parse(data);

    const map = arrIntoMap(dataJson.data);
    // storage version upgrade logic
    return map;
}

function save(data: ExtensionsMap) {
    const stored: StoredExtensions = {
        version: 1,
        data: Object.values(data),
    };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stored));
}

async function makeEntry(manifestUrl: string, codeUrl: string): Promise<Extension> {
    const manifest = await fetch(manifestUrl).then(r => r.json());

    return {
        installationId: window.crypto.randomUUID(),
        enabled: true,
        manifest,
        codeUrl,
    };
}

export const extensions = $state(load() ?? await defaultExtensions());

export async function installExtension(
    manifestUrl: string,
    codeUrl: string,
): Promise<Extension> {
    const extension = await makeEntry(manifestUrl, codeUrl);
    const existingEntry = Object.values(extensions).find(e => e.manifest.id === extension.manifest.id);
    if (existingEntry) {
        return existingEntry;
    }
    extensions[extension.installationId] = extension;
    save(extensions);
    return extension;
}

export function setExtensionEnabled(installationId: string, enabled: boolean) {
    if (extensions[installationId]) {
        extensions[installationId].enabled = enabled;
    }
    save(extensions);
}

export function uninstallExtension(installationId: string) {
    delete extensions[installationId];
    save(extensions);
}
