import { someFunction } from "./test";

export function test() {
    console.log("test");
    someFunction();
}

window.onmessage = (msg) => {
    console.log(msg);
    test();
    msg.ports[0]?.postMessage({ type: "init-resp" });
};
