# Modo Valle data

Open data on Spanish household electricity tariffs and retailers, kept fresh by the community and a few bots who never sleep.

> Work in progress. The data is being collected and is not complete yet.

> Data is provided for information only. Always check the current price with the retailer before signing a contract.

## What is here

- `retailers/<slug>.json`: one file per electricity retailer in the CNMC census, with its website, whether it sells to households, where it publishes its prices, and the evidence for each answer.
- `tariffs/<retailer_id>/<tariff_id>.json`: one file per household tariff (coming soon).
  - `retailer_id` is the retailer file name in `retailers/`; `tariff_id` is a stable slug, unique within that retailer.
  - One tariff per file, validated against `schemas/tariff.schema.json`. Prices are stored exactly as published, with their units and tax flags.
  - Fields that were looked for and are not published by the retailer are `null`, and their JSON pointer is listed in `not_published`.
  - Each `evidence` entry has the source `url`, `checked_at`, an optional `quote`, and `fields`: the JSON pointers of the fields it backs.
- `schemas/`: JSON Schemas that every file is validated against.

Every file links to the public source it was taken from and the date it was checked.

## Sources

- Retailer list: the public census of electricity retailers published by the CNMC.
- Tariffs: each retailer's own public website.

## Contributing

Found a wrong or outdated value? Open an issue or a pull request with the correct value and a link to the source on the retailer's website. Every change is reviewed and merged by a person.

## License

The data in this repository is licensed under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Please credit "Modo Valle" when you use it.
