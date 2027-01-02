import constants from "../constants";

const OP_DEFAULT_HEADERS = {
  "Content-Type": "application/json",
};
const LOCATION_SEARCH_LIMIT = 10;

export default {
  /**
   * Nominatim search by query
   * @param q: search query
   */
  openstreetmapNominatimSearch(q) {
    const url = `${constants.OSM_NOMINATIM_SEARCH_URL}?q=${encodeURIComponent(q)}&addressdetails=1&format=json&limit=${LOCATION_SEARCH_LIMIT}`;
    return fetch(url, {
      method: "GET",
      headers: OP_DEFAULT_HEADERS,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Nominatim search failed (${response.status})`);
        }
        return response.json();
      })
      .then((data) =>
        data.filter(
          (l) =>
            !constants.OSM_SEARCH_RESULT_EXCLUDE_VALUE_LIST.includes(l.type),
        ),
      );
  },
  /**
   * Nominatim lookup by OSM ID
   * @param id: OSM ID (without prefix)
   */
  openstreetmapNominatimLookup(id) {
    const url = `${constants.OSM_NOMINATIM_LOOKUP_URL}?osm_ids=N${id},W${id},R${id}&addressdetails=1&format=json`;
    return fetch(url, {
      method: "GET",
      headers: OP_DEFAULT_HEADERS,
    }).then((response) => {
      if (!response.ok) {
        throw new Error(`Nominatim lookup failed (${response.status})`);
      }
      return response.json();
    });
  },
  /**
   * Photon search by query
   * @param restrictToShop: restrict the search to some OSM keys (see OSM_PHOTON_SEARCH_TAG_LIST)
   * @param filterResultsOnProperties: filter out results based on their properties.osm_value
   */
  openstreetmapPhotonSearch(
    q,
    restrictToShop = true,
    filterResultsOnProperties = true,
  ) {
    let url = `${constants.OSM_PHOTON_SEARCH_URL}?q=${encodeURIComponent(q)}&limit=${LOCATION_SEARCH_LIMIT}`;
    if (restrictToShop) {
      url += constants.OSM_PHOTON_SEARCH_TAG_LIST.map(
        (tag) => `&osm_tag=${tag}`,
      ).join("");
    }
    return fetch(url, {
      method: "GET",
      headers: OP_DEFAULT_HEADERS,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Photon search failed (${response.status})`);
        }
        return response.json();
      })
      .then((data) => data.features || [])
      .then((data) =>
        data.filter((l) =>
          filterResultsOnProperties
            ? !constants.OSM_SEARCH_RESULT_EXCLUDE_VALUE_LIST.includes(
                l.properties.osm_value,
              )
            : true,
        ),
      );
  },
  /**
   * OpenStreetMap search by query
   * @param source: 'nominatim' (default) or 'photon'
   */
  openstreetmapSearch(q, source = "nominatim") {
    if (source === "photon") {
      return this.openstreetmapPhotonSearch(q);
    } else {
      // default to nominatim
      return this.openstreetmapNominatimSearch(q);
    }
  },
};
