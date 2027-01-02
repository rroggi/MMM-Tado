// Turns what Home Assistant knows about Tado into the zone objects MMM-Tado.js draws
// (the shape of the Tado API, so the display did not have to change).

// One request, read only. Each room is a Home Assistant device: the climate entity has the
// target, the sensors next to it the measured values and the heating power.
const TEMPLATE = `{% set ns = namespace(zones=[]) %}
{%- for id in integration_entities('tado') if id.split('.')[0] in ['climate', 'water_heater'] -%}
  {%- set v = namespace(temperature=none, humidity=none, heating=none) -%}
  {%- for s in device_entities(device_id(id)) if s.startswith('sensor.') -%}
    {%- if s.endswith('_heizung') -%}{%- set v.heating = states(s) -%}
    {%- elif state_attr(s, 'device_class') == 'temperature' -%}{%- set v.temperature = states(s) -%}
    {%- elif state_attr(s, 'device_class') == 'humidity' -%}{%- set v.humidity = states(s) -%}
    {%- endif -%}
  {%- endfor -%}
  {%- set ns.zones = ns.zones + [{'id': id, 'name': state_attr(id, 'friendly_name'), 'state': states(id),
    'target': state_attr(id, 'temperature'), 'temperature': v.temperature, 'humidity': v.humidity, 'heating': v.heating}] -%}
{%- endfor -%}
{{ ns.zones | to_json }}`;

const number = (value) => (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));
const degrees = (celsius) => ({ celsius, fahrenheit: Math.round((celsius * 9 / 5 + 32) * 100) / 100 });

function setting (row) {
	const target = number(row.target);
	const off = row.state === "off" || target === null;
	return { power: off ? "OFF" : "ON", temperature: off ? null : degrees(target) };
}

// Zones without values are left out; hot water comes last, as in the Tado app.
function toZones (rows) {
	const usable = rows.filter((row) => row.name && !["unavailable", "unknown"].includes(row.state));
	const rooms = usable
		.filter((row) => row.id.startsWith("climate.") && number(row.temperature) !== null && number(row.humidity) !== null)
		.map((row) => ({
			id: row.id,
			name: row.name,
			type: "HEATING",
			state: {
				setting: setting(row),
				activityDataPoints: { heatingPower: { percentage: number(row.heating) || 0 } },
				sensorDataPoints: { insideTemperature: degrees(number(row.temperature)), humidity: { percentage: number(row.humidity) } }
			}
		}));
	const water = usable
		.filter((row) => row.id.startsWith("water_heater."))
		.map((row) => ({ id: row.id, name: row.name, type: "HOT_WATER", state: { setting: setting(row) } }));
	return [...rooms, ...water];
}

module.exports = { TEMPLATE, toZones };
