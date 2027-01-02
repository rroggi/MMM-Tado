const test = require("node:test");
const assert = require("node:assert");
const Module = require("node:module");

const logs = [];
const load = Module._load;
Module._load = (name, ...rest) => {
	if (name === "node_helper") return { create: (object) => object };
	if (name === "logger") return { log: (t) => logs.push(["log", t]), error: (t) => logs.push(["error", t]) };
	return load(name, ...rest);
};
const helper = require("../node_helper");

const rows = [{ id: "climate.wiga", name: "WiGa", state: "auto", target: 19, temperature: "19.8", humidity: "44", heating: "5" }];
const setup = (answer) => {
	logs.length = 0;
	const sent = [];
	const object = Object.assign(Object.create(helper), { config: { haUrl: "http://ha", token: "t" }, sendSocketNotification: (...args) => sent.push(args) });
	object.start();
	logs.length = 0;
	global.fetch = async () => answer();
	return { object, sent };
};
const good = () => ({ ok: true, text: async () => JSON.stringify(rows) });

test("values are sent, the log line mirror-admin looks for comes once", async () => {
	const { object, sent } = setup(good);
	await object.update();
	await object.update();
	assert.strictEqual(sent.length, 2);
	assert.strictEqual(sent[0][1].tadoHomes[0].zones[0].name, "WiGa");
	assert.deepStrictEqual(logs, [["log", "MMM-Tado: Successfully fetched all Tado data from Home Assistant"]]);
});

test("a failure keeps the last values, is logged, and so is the recovery", async () => {
	let answer = good;
	const { object, sent } = setup(() => answer());
	await object.update();
	answer = () => ({ ok: false, status: 502 });
	await object.update();
	answer = () => ({ ok: true, text: async () => "[]" });
	await object.update();
	assert.strictEqual(sent.length, 1);
	assert.ok(object.data);
	answer = good;
	await object.update();
	assert.deepStrictEqual(logs.map(([kind]) => kind), ["log", "error", "log"]);
	assert.strictEqual(logs[1][1], "MMM-Tado: Home Assistant failed: HTTP 502");
});

test("a page reload gets the last values at once and leaves one timer", async () => {
	const { object, sent } = setup(good);
	const config = { haUrl: "http://ha", token: "t", updateInterval: 100000 };
	object.socketNotificationReceived("CONFIG", config);
	await new Promise(setImmediate);
	const first = object.updateTimer;
	object.socketNotificationReceived("CONFIG", config);
	assert.ok(first._destroyed);
	assert.ok(sent.length >= 2);
	object.stop();
});
