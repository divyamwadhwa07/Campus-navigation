(function () {
  "use strict";

  var CAMPUS = { lat: 31.2559, lon: 75.7033 };
  var CAMPUS_BOUNDS = "75.675,31.278,75.733,31.232";
  var CAMPUS_RADIUS_KM = 8;
  var mapElement = document.getElementById("map");
  var searchInput = document.getElementById("placeSearch");
  var resultsElement = document.getElementById("results");
  var resultCount = document.getElementById("resultCount");
  var resultsTitle = document.getElementById("resultsTitle");
  var searchHint = document.getElementById("searchHint");
  var placeCard = document.getElementById("placeCard");
  var toastTimer;
  var searchTimer;
  var activeRequest;
  var markers = [];
  var selectedMarker;
  var requestStartedAt = 0;

  function showToast(message) {
    var toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2600);
  }

  function makeMap() {
    if (!window.L) {
      mapElement.innerHTML = '<div class="map-error">The map could not load. Check your connection and refresh the page.</div>';
      return null;
    }
    var map = L.map("map", { zoomControl: false, scrollWheelZoom: true, minZoom: 14, maxZoom: 20 }).setView([CAMPUS.lat, CAMPUS.lon], 16);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 20,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    return map;
  }

  var map = makeMap();
  if (!map) return;

  var campusMarker = L.circleMarker([CAMPUS.lat, CAMPUS.lon], {
    radius: 8, color: "#ffffff", weight: 3, fillColor: "#5c6e54", fillOpacity: 1
  }).addTo(map);
  campusMarker.bindTooltip("Lovely Professional University", { direction: "top", offset: [0, -8] });

  function removeMarkers() {
    markers.forEach(function (marker) { map.removeLayer(marker); });
    markers = [];
    selectedMarker = null;
  }

  function makePin() {
    return L.divIcon({
      className: "map-pin-wrap",
      html: '<span class="map-pin"><span></span></span>',
      iconSize: [36, 44],
      iconAnchor: [18, 40],
      popupAnchor: [0, -38]
    });
  }

  function selectPlace(place, marker) {
    selectedMarker = marker || null;
    document.getElementById("placeName").textContent = place.name;
    document.getElementById("placeAddress").textContent = place.address || "Lovely Professional University, Phagwara, Punjab";
    document.getElementById("directionsLink").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(place.lat + "," + place.lon) + "&travelmode=walking";
    placeCard.hidden = false;
    document.getElementById("mapStatus").textContent = place.name;
    if (marker) {
      map.flyTo([place.lat, place.lon], Math.max(map.getZoom(), 18), { duration: 0.75 });
      marker.openPopup();
    }
    if (window.matchMedia("(max-width: 760px)").matches) document.querySelector(".panel").classList.add("has-selection");
  }

  function normalizedPlace(item) {
    var addr = item.address || {};
    var displayParts = [addr.road, addr.suburb || addr.neighbourhood, addr.city || addr.town || addr.village, addr.state].filter(Boolean);
    var name = item.name || (item.namedetails && (item.namedetails.name || item.namedetails["name:en"])) || (item.display_name || "").split(",")[0];
    return {
      name: name || "Campus location",
      address: displayParts.join(", ") || item.display_name || "Lovely Professional University, Phagwara, Punjab",
      lat: Number(item.lat),
      lon: Number(item.lon),
      type: item.type || item.class || "place"
    };
  }

  function distanceFromCampus(place) {
    var rad = Math.PI / 180;
    var lat1 = CAMPUS.lat * rad;
    var lat2 = place.lat * rad;
    var dLat = (place.lat - CAMPUS.lat) * rad;
    var dLon = (place.lon - CAMPUS.lon) * rad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function setEmpty(message, description) {
    resultsElement.replaceChildren();
    var box = document.createElement("div");
    box.className = "welcome-card empty-result";
    var icon = document.createElement("span");
    icon.className = "welcome-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "⌕";
    var content = document.createElement("div");
    var title = document.createElement("strong");
    title.textContent = message;
    var copy = document.createElement("p");
    copy.textContent = description;
    content.append(title, copy);
    box.append(icon, content);
    resultsElement.appendChild(box);
  }

  function renderResults(places) {
    resultsElement.replaceChildren();
    resultCount.textContent = places.length ? String(places.length) : "";
    if (!places.length) {
      setEmpty("No nearby places found", "Try a different spelling or a more specific name. The map search uses OpenStreetMap location data near LPU.");
      return;
    }
    places.forEach(function (place, index) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "result-item";
      button.setAttribute("aria-label", "Show " + place.name + " on the map");
      var number = document.createElement("span");
      number.className = "result-number";
      number.textContent = String(index + 1).padStart(2, "0");
      var copy = document.createElement("span");
      copy.className = "result-copy";
      var name = document.createElement("strong");
      name.textContent = place.name;
      var address = document.createElement("small");
      address.textContent = place.address;
      copy.append(name, address);
      var arrow = document.createElement("span");
      arrow.className = "result-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      button.append(number, copy, arrow);
      button.addEventListener("click", function () { selectPlace(place, markers[index]); });
      resultsElement.appendChild(button);
    });
  }

  function waitForRateLimit(signal) {
    var delay = Math.max(0, 1100 - (Date.now() - requestStartedAt));
    return new Promise(function (resolve, reject) {
      if (signal.aborted) return reject(new DOMException("Search cancelled", "AbortError"));
      var timeout = setTimeout(resolve, delay);
      signal.addEventListener("abort", function () {
        clearTimeout(timeout);
        reject(new DOMException("Search cancelled", "AbortError"));
      }, { once: true });
    });
  }

  function requestPlaces(term, signal, contextual) {
    var query = contextual ? term + ", Lovely Professional University, Phagwara, Punjab, India" : term;
    var params = new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      namedetails: "1",
      limit: "20",
      viewbox: CAMPUS_BOUNDS,
      bounded: contextual ? "0" : "1",
      q: query
    });
    return waitForRateLimit(signal).then(function () {
      if (signal.aborted) throw new DOMException("Search cancelled", "AbortError");
      requestStartedAt = Date.now();
      return fetch("https://nominatim.openstreetmap.org/search?" + params.toString(), {
        headers: { "Accept": "application/json" },
        signal: signal
      });
    }).then(function (response) {
      if (!response.ok) throw new Error("Search service returned " + response.status);
      return response.json();
    });
  }

  function runSearch(query) {
    var term = query.trim();
    if (!term) return;
    if (activeRequest) activeRequest.abort();
    activeRequest = new AbortController();
    var signal = activeRequest.signal;
    searchHint.textContent = "Searching near LPU for “" + term + "”…";
    resultsTitle.textContent = "Searching";
    resultCount.textContent = "";
    document.getElementById("mapStatus").textContent = "Searching campus";
    removeMarkers();
    placeCard.hidden = true;

    requestPlaces(term, signal, false).then(function (data) {
      var places = data.map(normalizedPlace).filter(function (place) {
        return Number.isFinite(place.lat) && Number.isFinite(place.lon) && distanceFromCampus(place) <= CAMPUS_RADIUS_KM;
      });
      if (places.length) return places;
      return requestPlaces(term, signal, true).then(function (fallbackData) {
        return fallbackData.map(normalizedPlace).filter(function (place) {
          return Number.isFinite(place.lat) && Number.isFinite(place.lon) && distanceFromCampus(place) <= CAMPUS_RADIUS_KM;
        });
      });
    }).then(function (places) {
      if (signal.aborted) return;
      places.sort(function (a, b) { return distanceFromCampus(a) - distanceFromCampus(b); });
      var unique = [];
      places.forEach(function (place) {
        var duplicate = unique.some(function (other) { return other.name.toLowerCase() === place.name.toLowerCase() && Math.abs(other.lat - place.lat) < 0.0001 && Math.abs(other.lon - place.lon) < 0.0001; });
        if (!duplicate) unique.push(place);
      });
      places = unique.slice(0, 12);
      resultsTitle.textContent = places.length ? "Places near LPU" : "Search results";
      searchHint.textContent = places.length ? "Select a result to see it on the map." : "No matching OpenStreetMap places were found near campus. Try another name.";
      document.getElementById("mapStatus").textContent = places.length ? places.length + " places found" : "LPU campus";
      renderResults(places);
      if (!places.length) return;
      var bounds = [];
      places.forEach(function (place, index) {
        var marker = L.marker([place.lat, place.lon], { icon: makePin(), title: place.name }).addTo(map);
        var popup = document.createElement("div");
        popup.className = "map-popup";
        var title = document.createElement("strong");
        title.textContent = place.name;
        var line = document.createElement("span");
        line.textContent = place.address;
        popup.append(title, line);
        marker.bindPopup(popup);
        marker.on("click", function () { selectPlace(place, marker); });
        markers.push(marker);
        bounds.push([place.lat, place.lon]);
      });
      if (places.length === 1) selectPlace(places[0], markers[0]);
      else map.fitBounds(bounds, { padding: [70, 70], maxZoom: 18 });
    }).catch(function (error) {
      if (error.name === "AbortError") return;
      resultsTitle.textContent = "Search unavailable";
      searchHint.textContent = "The place search service could not be reached. Check your connection and try again.";
      document.getElementById("mapStatus").textContent = "LPU campus";
      setEmpty("Search service unavailable", "The map itself is still available. Please retry in a moment; OpenStreetMap may limit requests temporarily.");
    });
  }

  document.getElementById("searchForm").addEventListener("submit", function (event) {
    event.preventDefault();
    clearTimeout(searchTimer);
    runSearch(searchInput.value);
  });
  searchInput.addEventListener("input", function () {
    clearTimeout(searchTimer);
    if (!searchInput.value.trim()) {
      if (activeRequest) activeRequest.abort();
      removeMarkers();
      placeCard.hidden = true;
      resultsTitle.textContent = "Explore the map";
      searchHint.textContent = "Search results are limited to the LPU campus area.";
      document.getElementById("mapStatus").textContent = "LPU campus";
      setEmpty("Where are you headed?", "Enter a building or place name above. We’ll show matching locations on the map.");
      return;
    }
    searchTimer = setTimeout(function () { runSearch(searchInput.value); }, 900);
  });

  document.getElementById("recenterButton").addEventListener("click", function () {
    map.flyTo([CAMPUS.lat, CAMPUS.lon], 16, { duration: 0.8 });
    document.getElementById("mapStatus").textContent = "LPU campus";
  });
  document.getElementById("homeLink").addEventListener("click", function (event) {
    event.preventDefault();
    searchInput.value = "";
    if (activeRequest) activeRequest.abort();
    removeMarkers();
    placeCard.hidden = true;
    resultsTitle.textContent = "Explore the map";
    searchHint.textContent = "Search results are limited to the LPU campus area.";
    document.getElementById("mapStatus").textContent = "LPU campus";
    setEmpty("Where are you headed?", "Enter a building or place name above. We’ll show matching locations on the map.");
    map.flyTo([CAMPUS.lat, CAMPUS.lon], 16, { duration: 0.8 });
  });
  document.getElementById("clearPlace").addEventListener("click", function () {
    placeCard.hidden = true;
    document.querySelector(".panel").classList.remove("has-selection");
    if (selectedMarker) selectedMarker.closePopup();
    document.getElementById("mapStatus").textContent = "LPU campus";
  });
  document.getElementById("locateButton").addEventListener("click", function () {
    if (!navigator.geolocation) return showToast("Location is not available in this browser.");
    showToast("Finding your location…");
    navigator.geolocation.getCurrentPosition(function (position) {
      var point = [position.coords.latitude, position.coords.longitude];
      map.flyTo(point, 18, { duration: 0.8 });
      L.circleMarker(point, { radius: 9, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }).addTo(map).bindTooltip("You are here").openTooltip();
      document.getElementById("mapStatus").textContent = "Your location";
    }, function () { showToast("Could not access location. Check your browser permissions."); }, { enableHighAccuracy: true, timeout: 10000 });
  });
  document.getElementById("openPanel").addEventListener("click", function () {
    document.querySelector(".panel").classList.add("panel-open");
    searchInput.focus();
  });
  document.getElementById("closePanel").addEventListener("click", function () {
    document.querySelector(".panel").classList.remove("panel-open");
  });
  document.getElementById("aboutButton").addEventListener("click", function () { document.getElementById("aboutDialog").showModal(); });
  document.getElementById("closeAbout").addEventListener("click", function () { document.getElementById("aboutDialog").close(); });
  document.getElementById("aboutDialog").addEventListener("click", function (event) {
    if (event.target === this) this.close();
  });
  setTimeout(function () { map.invalidateSize(); }, 100);
  window.addEventListener("resize", function () { map.invalidateSize(); });
}());
