"""
See parent README.md for more details.
"""

import json
import csv
import os
from pathlib import Path

from openfoodfacts.taxonomy import Taxonomy, get_taxonomy

OFF_TAXONOMY_NAME = "country"

script_path = Path(__file__).parent
repo_path = script_path.parent.parent

OUTPUT_PATH = repo_path / "src/data/countries.json"


def read_csv(filepath, delimiter=","):
    with open(filepath, newline="", encoding="utf-8") as csvfile:
        reader = csv.DictReader(csvfile, delimiter=delimiter)
        return list(reader)


def filter_countries(taxonomy):
    """
    Rules
    - keep only countries (nodes with "country_code_2" property)
    """
    node_list = list()
    for node in taxonomy.iter_nodes():
        if "country_code_2" in node.properties:
            node_list.append(node)
    return node_list


def get_country_osm_name(osm_countries, country_code_2):
    for osm_country in osm_countries:
        if osm_country["ISO3166-1"] == country_code_2:
            return osm_country["name"]
    return None


def get_country_language_codes(node):
    """
    Taxonomy property "language_codes" (comma-separated, main one first)
    e.g. "nl,fr,de" -> ["nl", "fr", "de"]
    """
    language_codes = node.properties.get("language_codes", {}).get("en", "")
    return [code.strip() for code in language_codes.split(",") if code.strip()]


def get_country_currency_codes(node):
    """
    Taxonomy property "currency_codes" (ISO 4217, comma-separated, main one first)
    e.g. "BTN,INR" -> ["BTN", "INR"]
    """
    currency_codes = node.properties.get("currency_codes", {}).get("en", "")
    return [code.strip() for code in currency_codes.split(",") if code.strip()]


if __name__ == "__main__":
    # Step 1a: get the full taxonomy
    TAXONOMY_FULL: Taxonomy = get_taxonomy(
        OFF_TAXONOMY_NAME, force_download=True, download_newer=True
    )
    print("Taxonomy: total number of nodes:", len(TAXONOMY_FULL))

    # Step 1b: load additional data files
    OPENSTREETMAP_COUNTRIES = read_csv(os.path.join(script_path, "openstreetmap-countries-overpass-20260117.csv"))

    # Step 2: filter
    countries_filtered = filter_countries(TAXONOMY_FULL)
    print("Total number of countries after filtering:", len(countries_filtered))

    # Step 3a: build countries list
    countries = []
    for node in countries_filtered:
        country_code = node.properties["country_code_2"]["en"]
        country_node = {
            "id": node.id,
            "name": node.get_localized_name("en"),
            "country_code_2": country_code,
            "osm_name": get_country_osm_name(OPENSTREETMAP_COUNTRIES, country_code),
            "language_codes": get_country_language_codes(node),
            "currency_codes": get_country_currency_codes(node),
        }
        countries.append(country_node)
    print("Total number of countries:", len(countries))

    # Step 3b: sort countries by country_code_2
    countries = sorted(countries, key=lambda x: x["country_code_2"])

    # Step 4: write countries to file
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(countries, f, ensure_ascii=False, indent=4)
    print(f"Done! Wrote to {OUTPUT_PATH}")
