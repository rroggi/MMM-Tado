# MagicMirror Module: MMM-Tado
A MagicMirror Module for your Tado Smart Thermostat. 

> **This fork reads everything from Home Assistant** (integration "Tado") instead of asking Tado itself.
> It needs no Tado login. Home Assistant decides how fresh the values are; by itself it asks Tado only
> every 30 minutes while no room is heating.

### The module displays the following information:

* A symbol to show if the heater is currently active.
* The current temperature
* The target temperature
* The humidity
* The hot water temperature, if not available; the current power state

### Screenshot
![screenshot](https://github.com/WouterEekhout/MMM-Tado/blob/master/img/screenshot.png)

## Installation

In your terminal, go to your MagicMirror's Module folder:
````
cd ~/MagicMirror/modules
````

Clone this repository:
````
git clone https://github.com/rroggi/MMM-Tado
````

Configure the module in your `config.js` file.

## Using the module

To use this module, add it to the modules array in the `config/config.js` file:
````javascript
units: 'metric',

modules: [
    {
        module: 'MMM-Tado',
        position: 'top_right', // This can be any of the regions.
        config: {
            haUrl: 'http://homeassistant.local:8123',
            token: 'long_lived_access_token'
        }
    }
]
````

## Configuration options

The following properties can be configured:


<table width="100%">
	<thead>
		<tr>
			<th>Option</th>
			<th width="100%">Description</th>
		</tr>
	</thead>
	<tbody>
        <tr>
			<td><code>haUrl</code></td>
			<td><b>Required</b> - Address of Home Assistant.</td>
		</tr>
        <tr>
			<td><code>token</code></td>
			<td><b>Optional</b> - Long-lived access token. Default: the file <code>.ha-token</code> of the module <code>MMM-HA-Anzeige</code>.</td>
		</tr>
        <tr>
            <td><code>updateInterval</code></td>
            <td><b>Optional</b> - How often Home Assistant is asked, in milliseconds. Default: <code>30000</code>.</td>
        </tr>
        <tr>
            <td><code>units</code></td>
            <td>
                What units to use. This property can be set in the general configuration settings. See the <a href="https://docs.magicmirror.builders/getting-started/configuration.html#general">MagicMirror Documentation</a> for more information.
            </td>
        </tr>
	</tbody>
</table>

---
<p align="center">
    <a href="https://www.tado.com">Values from Tado, read through Home Assistant.</a>    
</p>


## Credits
This module is highly inspired by the 
MMM-Toon module: https://github.com/MichMich/MMM-Toon.

