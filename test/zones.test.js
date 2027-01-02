const test = require("node:test");
const assert = require("node:assert");
const { toZones } = require("../lib/zones");

const row = (over) => ({ id: "climate.wiga", name: "WiGa", state: "auto", target: 19.0, temperature: "19.8", humidity: "44.3", heating: "25.0", ...over });
const water = (over) => ({ id: "water_heater.warmwasser", name: "Warmwasser", state: "auto", target: 50.0, temperature: null, humidity: null, heating: null, ...over });

test("a room keeps the shape of the Tado API", () => {
	assert.deepStrictEqual(toZones([row()]), [{
		id: "climate.wiga", name: "WiGa", type: "HEATING",
		state: {
			setting: { power: "ON", temperature: { celsius: 19, fahrenheit: 66.2 } },
			activityDataPoints: { heatingPower: { percentage: 25 } },
			sensorDataPoints: { insideTemperature: { celsius: 19.8, fahrenheit: 67.64 }, humidity: { percentage: 44.3 } }
		}
	}]);
});

test("hot water comes last and has no measured values", () => {
	const zones = toZones([water(), row()]);
	assert.deepStrictEqual(zones.map((z) => z.type), ["HEATING", "HOT_WATER"]);
	assert.strictEqual(zones[1].state.setting.temperature.celsius, 50);
});

test("switched off: no target, the display shows OFF", () => {
	for (const zone of toZones([row({ state: "off", target: null }), water({ state: "off", target: null })])) {
		assert.deepStrictEqual(zone.state.setting, { power: "OFF", temperature: null });
	}
});

test("unavailable zones are left out, a missing heating power counts as 0", () => {
	assert.deepStrictEqual(toZones([row({ state: "unavailable" }), row({ temperature: "unavailable" }), water({ state: "unknown" })]), []);
	assert.strictEqual(toZones([row({ heating: "unknown" })])[0].state.activityDataPoints.heatingPower.percentage, 0);
	assert.strictEqual(toZones([row({ temperature: "0.0" })])[0].state.sensorDataPoints.insideTemperature.celsius, 0);
});
