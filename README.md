# Modo Valle data

Open data on Spanish household electricity and gas tariffs and retailers, kept fresh by the community.

> Work in progress. The data is being collected and is not complete yet.

> Data is provided for information only. Always check the current price with the retailer before signing a contract.

## What is here

- `retailers/<slug>.json`: one file per retailer across the CNMC electricity and gas censuses, with common identity fields and symmetric `electricity` and `gas` blocks (at least one non-null), plus evidence for each answer. Validated against `schemas/retailer.schema.json`.
- `tariffs/electricity/<retailer_id>/<tariff_id>.json`: one file per household electricity tariff, validated against `schemas/electricity-tariff.schema.json`.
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

## Sources

- Retailer lists: the public CNMC censuses of electricity and gas retailers.
- Tariffs: each retailer's own public website (and the BOE for regulated tariffs).

## Contributing

Found a wrong or outdated value? Open an issue or a pull request with the correct value and a link to the source on the retailer's website. Every change is reviewed and merged by a person.

## License

The data in this repository is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Please credit "Modo Valle" when you use it.
