# Modo Valle data

Open data on Spanish household electricity and gas tariffs and retailers, kept up to date continuously.

> Data is provided for information only. Always check the current price with the retailer before signing a contract.

## What is here

- `retailers/<slug>.json`: one file per retailer across the CNMC electricity and gas censuses, with common identity fields and symmetric `electricity` and `gas` blocks (at least one non-null), plus evidence for each answer. Validated against `schemas/retailer.schema.json`.
- `tariffs/electricity/<retailer_id>/<tariff_id>.json`: one file per household electricity tariff (2.0TD), validated against `schemas/electricity-tariff.schema.json`.
- `tariffs/gas/<retailer_id>/<tariff_id>.json`: one file per household gas tariff (RL.1 / RL.2 / RL.3 toll bands), validated against `schemas/gas-tariff.schema.json`.
  - `retailer_id` is the retailer file name in `retailers/`; `tariff_id` is a stable slug, unique within that retailer and energy type.
  - Prices are stored exactly as published, with their units and tax flags.
  - Fields that were looked for and are not published by the retailer are `null`, and their JSON pointer is listed in `not_published`.
  - Each `evidence` entry has the source `url`, `checked_at`, an optional `quote`, and `fields`: the JSON pointers of the fields it backs.
- `schemas/`: JSON Schemas (draft 2020-12) that every file is validated against:
  - `schemas/retailer.schema.json`
  - `schemas/electricity-tariff.schema.json`
  - `schemas/gas-tariff.schema.json`

Every file links to the public source it was taken from and the date it was checked.

## Using this data

- **Website & comparator:** [modovalle.app](https://modovalle.app)
- **Public MCP server:** [mcp.modovalle.app](https://mcp.modovalle.app) (see [MCP server](#mcp-server) to connect it)
- **Codebase (calculator, MCP server & web):** [ModoValle/modovalle](https://github.com/ModoValle/modovalle)

## MCP server

[mcp.modovalle.app](https://mcp.modovalle.app) is a public, free, read-only remote MCP (Model Context Protocol) server. It needs no API key and no sign-in, and it answers from the open data in this repository, licensed under CC BY 4.0.

- **URL:** `https://mcp.modovalle.app`
- **Transport:** Streamable HTTP
- **Authentication:** none

Any MCP client that supports remote Streamable HTTP servers can connect with that URL.

### Install

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/install-mcp?name=modovalle&config=eyJ1cmwiOiJodHRwczovL21jcC5tb2RvdmFsbGUuYXBwIn0%3D)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Modo_Valle-0098FF?logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522modovalle%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fmcp.modovalle.app%2522%257D)

- **Cursor:** click the button above, or add this to `~/.cursor/mcp.json`:

  ```json
  {
    "mcpServers": {
      "modovalle": {
        "url": "https://mcp.modovalle.app"
      }
    }
  }
  ```

- **VS Code:** click the button above and confirm the installation.
- **Claude Code:** run this command:

  ```bash
  claude mcp add --transport http modovalle https://mcp.modovalle.app
  ```

- **Claude.ai:** open the connectors page, choose **Add custom connector**, and enter `https://mcp.modovalle.app` with no sign-in. Then enable the connector from the **+** menu in a chat.
- **ChatGPT:** in a workspace that allows custom MCP servers (Business or Enterprise/Edu, on the web), go to **Plugins**, choose **Add custom MCP server**, and enter `https://mcp.modovalle.app` with no authentication.

### Example prompts

Copy any of these into a chat once the server is connected:

- **Electricity:** `Tengo 4,6 kW contratados y consumo unos 3.000 kWh de luz al año (1.000 kWh en punta, 800 kWh en llano y 1.200 kWh en valle). ¿Qué tarifas de luz me salen más baratas al año? Enséñame la fuente de cada una.`
- **Gas:** `Consumo unos 8.000 kWh de gas natural al año. Compara las tarifas de gas para mi casa, incluida la TUR, y dime cuáles son las más baratas.`
- **Electricity and gas (dual):** `Tengo luz y gas en casa: 4,6 kW contratados, 3.000 kWh de luz y 8.000 kWh de gas al año. ¿Me sale más barato contratar la luz y el gas por separado o las dos con la misma comercializadora?`

## Sources

- Retailer lists: the public CNMC censuses of electricity and gas retailers.
- Tariffs: each retailer's own public website (and the BOE for regulated tariffs).

## Contributing

Found a wrong or outdated value? Open an issue or a pull request with the correct value and a link to the source on the retailer's website. Every change is reviewed and merged by a person.

## License

The data in this repository is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Please credit "Modo Valle" when you use it.
