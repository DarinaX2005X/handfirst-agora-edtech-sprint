import { unpack } from "@/voice/pack";
void fetch(process.argv[2]).then((r) => r.arrayBuffer()).then((b) => console.log(b.byteLength, "bytes,", unpack(b).size, "recordings"));
