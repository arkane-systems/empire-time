import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const SCOPE = "https://example.test/empire-time/";
const source = readFileSync(new URL("../worker.js", import.meta.url), "utf8");

type Listener = (event: Record<string, unknown>) => void;
/** A device with a store of copies and a connection that can be cut. What is served says which version it is. */
const device = () => {
  const stores = new Map<string, Map<string, string>>();
  const net = { version: "one", online: true };
  const absolute = (address: string): string => new URL(address, SCOPE).href;
  class Request {
    readonly url: string;
    readonly method: string;
    constructor(address: string, { method = "GET" }: { method?: string } = {}) {
      this.url = absolute(address);
      this.method = method;
    }
  }
  const fetch = async ({ url }: Request): Promise<string> => {
    if (!net.online) {
      throw new TypeError("There is no connection.");
    }
    return `${net.version}:${url}`;
  };
  const open = async (name: string) => {
    const store = stores.get(name) ?? new Map<string, string>();
    stores.set(name, store);
    return {
      addAll: async (requests: Request[]) => {
        const answers = await Promise.all(
          requests.map(async (request) => [request.url, await fetch(request)] as const),
        );
        for (const [url, answer] of answers) {
          store.set(url, answer);
        }
      },
      match: async ({ url }: Request, { ignoreSearch = false } = {}) =>
        store.get(ignoreSearch ? (url.split("?")[0] ?? url) : url),
    };
  };
  const caches = { open, keys: async () => [...stores.keys()], delete: async (name: string) => stores.delete(name) };

  /** Runs one version of the worker, as the build would have written it. */
  const start = (version: string, files: string[]) => {
    const listeners = new Map<string, Listener>();
    const self = {
      addEventListener: (name: string, listener: Listener) => listeners.set(name, listener),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
      registration: { scope: SCOPE },
    };
    runInNewContext(source, { self, caches, fetch, Request, VERSION: version, FILES: files });
    const run = async (name: string): Promise<void> => {
      let work: unknown;
      listeners.get(name)?.({ waitUntil: (promise: unknown) => (work = promise) });
      await work;
    };
    const ask = async (address: string, method = "GET"): Promise<unknown> => {
      let answer: unknown = "left to the browser";
      listeners.get("fetch")?.({
        request: new Request(address, { method }),
        respondWith: (promise: unknown) => (answer = promise),
      });
      return answer;
    };
    return { run, ask };
  };
  return { stores, net, start };
};
const FILES = ["./", "./style.css", "./js/main.js"];

test("the clock runs without a connection, at every address", async () => {
  const { net, start } = device();
  const worker = start("1", FILES);
  await worker.run("install");
  await worker.run("activate");
  net.online = false;
  assert.equal(await worker.ask("./"), `one:${SCOPE}`);
  assert.equal(await worker.ask("./?face=weavespider"), `one:${SCOPE}`);
  assert.equal(await worker.ask("./js/main.js"), `one:${SCOPE}js/main.js`);
});

test("a new version is kept whole, and only our own old copies are thrown away", async () => {
  const { stores, net, start } = device();
  stores.set("another-page", new Map());
  const old = start("1", FILES);
  await old.run("install");
  await old.run("activate");
  net.version = "two";
  const next = start("2", FILES);
  await next.run("install");
  // Until the new version takes over, the old one still answers with its own files.
  assert.equal(await old.ask("./style.css"), `one:${SCOPE}style.css`);
  await next.run("activate");
  assert.deepEqual([...stores.keys()].sort(), ["another-page", "empire-time-2"]);
  net.online = false;
  for (const file of FILES) {
    assert.match(String(await next.ask(file)), /^two:/);
  }
});

test("a version that cannot be fetched whole does not take the place of the last", async () => {
  const { stores, net, start } = device();
  const old = start("1", FILES);
  await old.run("install");
  net.online = false;
  await assert.rejects(start("2", FILES).run("install"));
  assert.equal(await old.ask("./"), `one:${SCOPE}`);
  assert.equal(stores.get("empire-time-1")?.size, FILES.length);
});

test("what is not the page's is left alone", async () => {
  const { start } = device();
  const worker = start("1", FILES);
  await worker.run("install");
  assert.equal(await worker.ask("https://example.test/another-page/"), "left to the browser");
  assert.equal(await worker.ask("./", "POST"), "left to the browser");
  assert.equal(await worker.ask("./fonts/jura-LICENSE.txt"), `one:${SCOPE}fonts/jura-LICENSE.txt`);
});
