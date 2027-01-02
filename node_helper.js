const fs = require("node:fs");
const path = require("node:path");
const NodeHelper = require("node_helper");
const Log = require("logger");
const { TEMPLATE, toZones } = require("./lib/zones");

const TIMEOUT_MS = 15 * 1000;
const LOG_EVERY_MS = 5 * 60 * 1000; // mirror-admin reads these lines; not every poll, to spare the SD card

// Reads the Tado values from Home Assistant. No Tado login and no Tado requests from here.
module.exports = NodeHelper.create({
	start () {
		this.lastLog = {};
		Log.log("MMM-Tado: helper started");
	},

	stop () {
		clearInterval(this.updateTimer);
	},

	socketNotificationReceived (notification, config) {
		if (notification !== "CONFIG") return;
		this.config = config;
		// CONFIG comes with every page load: show the last values at once, keep a single timer
		if (this.data) this.sendSocketNotification("NEW_DATA", this.data);
		clearInterval(this.updateTimer);
		this.updateTimer = setInterval(() => this.update(), config.updateInterval);
		this.update();
	},

	// same token as MMM-HA-Anzeige, unless one is set in the config
	readToken () {
		if (this.config.token) return this.config.token;
		try {
			return fs.readFileSync(path.join(__dirname, "..", "MMM-HA-Anzeige", ".ha-token"), "utf8").trim();
		} catch {
			return "";
		}
	},

	async fetchZones () {
		const token = this.readToken();
		if (!this.config.haUrl || !token) throw new Error("haUrl or token missing");
		const response = await fetch(`${this.config.haUrl}/api/template`, {
			method: "POST",
			headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
			body: JSON.stringify({ template: TEMPLATE }),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const zones = toZones(JSON.parse(await response.text()));
		if (!zones.length) throw new Error("no Tado values");
		return zones;
	},

	// On a failure the last values stay on the mirror, mirror-admin shows the error
	async update () {
		try {
			const zones = await this.fetchZones();
			this.data = { tadoMe: {}, tadoHomes: [{ id: "ha", name: "Tado", zones }] };
			this.sendSocketNotification("NEW_DATA", this.data);
			this.log("ok", "MMM-Tado: Successfully fetched all Tado data from Home Assistant");
		} catch (error) {
			this.log("failed", `MMM-Tado: Home Assistant failed: ${error.cause?.code || error.message}`);
		}
	},

	// every change between ok and failed, otherwise every 5 minutes
	log (kind, text) {
		const now = Date.now();
		if (this.lastLog.kind === kind && now - this.lastLog.at < LOG_EVERY_MS) return;
		this.lastLog = { kind, at: now };
		if (kind === "ok") Log.log(text);
		else Log.error(text);
	}
});
