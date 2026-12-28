import type { Face } from "./face.ts";
import { liftLobby } from "./lift-lobby.ts";
import { waterGarden } from "./water-garden.ts";
import { weavespider } from "./weavespider.ts";
import { wireless } from "./wireless.ts";

/** Every face there is. The first is the one that a new reader sees. */
export const FACES: readonly Face[] = [waterGarden, liftLobby, wireless, weavespider];
