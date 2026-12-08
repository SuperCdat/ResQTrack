let locatingmanually = false;
let findingLocation = false;
let globalTransportData = {};
let currentMarkers = [];
let ambulanceIcon;

let selectedAmbulance = null;
let lastRouteMetrics = null;

let locationRequestId = 0;
let activeLocateCleanup = null;

let routingControl = null;
let activeCardElement = null;
let driverUser = null;
let driverPublishedProvince = null;

const HOSPITAL_URL = "https://gist.githubusercontent.com/SuperCdat/cb0e09ad28282d947e219d947d1f5898/raw/resqtrackhospitaldatabase.txt";
const HOSPITAL_CACHE_KEY = "resqtrack-hospitals";

let hospitalData = [];
let hospitalMarkers = [];
let hospitalSelectionData = [];

function ZoomIn() {
  map.zoomIn();
}

function ZoomOut() {
  map.zoomOut();
}

function cancelLocate() {
  locationRequestId++;
  findingLocation = false;
  setLocatingUI(false);
  if (activeLocateCleanup) activeLocateCleanup();
}

function LocateManually() {
  locatingmanually = !locatingmanually;

  cancelLocate();

  if (locatingmanually) {
    map.doubleClickZoom.disable();
    console.log("Manual location mode: ON");
  } else {
    map.doubleClickZoom.enable();
    console.log("Manual location mode: OFF");
  }
}

function ToggleDrawer() {
  const menu = document.getElementById("mainmenu");
  if (!menu) return;

  menu.classList.toggle(window.innerWidth > 768 ? "collapsed" : "expanded");
}

function ToggleDriverDrawer(event) {
  if (event && event.target.closest && event.target.closest("button")) return;

  if (window.innerWidth > 768) return;

  const menu = document.getElementById("drivermenu");
  if (!menu) return;

  menu.classList.toggle("collapsed");
}

function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function normalizePhone(raw) {
  return String(raw || "").replace(/[^\d+]/g, "");
}

function ambulanceTooltipHtml(provinceName, name) {
  return escapeHtml(`${localizeProvince(provinceName)} - ${localizeName(name)}`);
}

let mapOptions = {
  center: [10.38399, 105.43734],
  zoom: 10,
  minZoom: 7,
  zoomControl: false,
};

let map = new L.map("map", mapOptions);


const OSM_TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

const osmLightLayer = L.tileLayer(OSM_TILES, {
  attribution: OSM_ATTRIBUTION,
  maxZoom: 19,
  className: "osm-tiles osm-light"
});

const osmDarkLayer = L.tileLayer(OSM_TILES, {
  attribution: OSM_ATTRIBUTION,
  maxZoom: 19,
  className: "osm-tiles osm-dark"
});

let cartoLayer = null;
let activeBase = "osm";

function applyVectorTheme(isDark) {
  if (activeBase === "satellite") return;

  if (cartoLayer && map.hasLayer(cartoLayer)) {
    map.removeLayer(cartoLayer);
  }
  cartoLayer = isDark ? osmDarkLayer : osmLightLayer;
  cartoLayer.addTo(map);
}


const CARTO_KEY = "cb1_5fwb_1_daad9535186f86343eb1a022";
const LABEL_TILES = `https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`;


const ESRI_IMAGERY_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/" +
  "World_Imagery/MapServer/tile/{z}/{y}/{x}";

const ESRI_ATTRIBUTION =
  "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, " +
  "and the GIS User Community";

const esriImageryLayer = L.tileLayer(ESRI_IMAGERY_TILES, {
  attribution: ESRI_ATTRIBUTION,
  maxZoom: 19,
  maxNativeZoom: 18
});

map.createPane("labelsPane");
map.getPane("labelsPane").style.zIndex = 350;
map.getPane("labelsPane").style.pointerEvents = "none";

const satelliteLabelsLayer = L.tileLayer(LABEL_TILES, {
  attribution: "© OpenStreetMap contributors © CARTO",
  subdomains: "abcd",
  maxZoom: 19,
  pane: "labelsPane"
});

cartoLayer = osmLightLayer;
cartoLayer.addTo(map);

function ToggleSatellite() {
  const btn = document.getElementById("satellitetoggle");
  const icon = document.getElementById("satelliteicon");

  if (activeBase === "osm") {
    if (cartoLayer && map.hasLayer(cartoLayer)) map.removeLayer(cartoLayer);

    esriImageryLayer.addTo(map);
    satelliteLabelsLayer.addTo(map);

    activeBase = "satellite";
    document.body.classList.add("satellite-active");

    if (icon) icon.textContent = "map";
    if (btn) btn.title = t("tt_map");
  } else {
    map.removeLayer(esriImageryLayer);
    map.removeLayer(satelliteLabelsLayer);

    cartoLayer = document.body.classList.contains("dark-mode")
      ? osmDarkLayer
      : osmLightLayer;
    cartoLayer.addTo(map);

    activeBase = "osm";
    document.body.classList.remove("satellite-active");

    if (icon) icon.textContent = "satellite_alt";
    if (btn) btn.title = t("tt_satellite");
  }

  updateSatSaveButton();
}



function lngToTileX(lng, z) {
  return Math.floor((lng + 180) / 360 * Math.pow(2, z));
}

function latToTileY(lat, z) {
  const rad = lat * Math.PI / 180;
  return Math.floor(
    (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * Math.pow(2, z)
  );
}


function esriTileUrl(z, x, y) {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
}

function enumerateSatTiles(bounds, z, cap) {
  const nw = bounds.getNorthWest();
  const se = bounds.getSouthEast();
  const x0 = lngToTileX(nw.lng, z);
  const x1 = lngToTileX(se.lng, z);
  const y0 = latToTileY(nw.lat, z);
  const y1 = latToTileY(se.lat, z);
  const urls = [];
  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      urls.push(esriTileUrl(z, x, y));
      if (urls.length >= cap) return urls;
    }
  }
  return urls;
}

let saveSatBusy = false;
let saveSatWatchdog = null;
const SAT_ZOOM_LEVELS = 3;
const SAT_TOTAL_CAP = 800;
const SAT_WATCHDOG_MS = 30000;

function setSaveSatStatus(text) {
  const btn = document.getElementById("savesatbtn");
  if (btn) btn.title = text || t("save_offline_view");
}

function finishSaveSat() {
  saveSatBusy = false;
  clearTimeout(saveSatWatchdog);
  saveSatWatchdog = null;
  const btn = document.getElementById("savesatbtn");
  if (btn) btn.disabled = false;
}

function armSatWatchdog() {
  clearTimeout(saveSatWatchdog);
  saveSatWatchdog = setTimeout(() => {
    if (!saveSatBusy) return;
    finishSaveSat();
    setSaveSatStatus(t("save_offline_view"));
  }, SAT_WATCHDOG_MS);
}

async function SaveSatelliteArea() {
  if (saveSatBusy) return;

  if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) {
    setSaveSatStatus(t("offline_unavailable"));
    return;
  }
  if (!navigator.onLine) {
    setSaveSatStatus(t("online_required"));
    return;
  }
  if (activeBase !== "satellite") {
    setSaveSatStatus(t("save_requires_satellite"));
    return;
  }

  saveSatBusy = true;
  const btn = document.getElementById("savesatbtn");
  if (btn) btn.disabled = true;

  const bounds = map.getBounds();
  const maxZ = 18;
  const zStart = Math.min(Math.round(map.getZoom()), maxZ);
  const urls = [];

  for (let z = zStart; z <= maxZ && z < zStart + SAT_ZOOM_LEVELS; z++) {
    const remaining = SAT_TOTAL_CAP - urls.length;
    if (remaining <= 0) break;
    urls.push(...enumerateSatTiles(bounds, z, remaining));
  }

  if (!urls.length) {
    finishSaveSat();
    return;
  }

  setSaveSatStatus(t("saving_tiles", { n: urls.length }));
  armSatWatchdog();
  navigator.serviceWorker.controller.postMessage({ type: "CACHE_TILES", urls });
}


if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || msg.type !== "TILE_PROGRESS") return;

    if (msg.complete) {
      finishSaveSat();
      setSaveSatStatus(t("saved_tiles", { n: msg.total }));
    } else {
      armSatWatchdog();
      setSaveSatStatus(t("saving_progress", { done: msg.done, total: msg.total }));
    }
  });
}

ambulanceIcon = L.icon({
  iconUrl: './output-onlinepngtools.png',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  tooltipAnchor: [0, 20]
});

const HAZARD_SVGS = {
  pothole: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="13" rx="8" ry="4.5"/><path d="M5.5 14.5c1.5 2.5 4 3.5 6.5 3.5s5-1 6.5-3.5"/></svg>`,
  accident: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  flooding: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/><path d="M2 17c2-2.5 4-2.5 6 0s4 2.5 6 0 4-2.5 6 0"/></svg>`,
  debris: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  closure: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>`
};

const HAZARD_ICONS = {
  pothole: "radio_button_unchecked",
  accident: "bolt",
  flooding: "water",
  debris: "warning",
  closure: "block"
};

const hazardIconCache = {};
function getHazardIcon(type) {
  const key = HAZARD_SVGS[type] ? type : "pothole";
  if (!hazardIconCache[key]) {
    hazardIconCache[key] = L.divIcon({
      className: "pothole-marker",
      html: `<div class="pothole-dot hazard-${key}">${HAZARD_SVGS[key]}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }
  return hazardIconCache[key];
}

let currentProvince = null;

const LAST_LOC_KEY = "resqtrack-last-loc";
let savedUserLoc = null;
try {
  const raw = JSON.parse(localStorage.getItem(LAST_LOC_KEY));
  if (raw && typeof raw.lat === "number" && typeof raw.lng === "number") savedUserLoc = raw;
} catch (e) {}


let potholesByProvince = {};
let potholeMarkers = {};
let lastPotholeReportAt = 0;
let lastWatchedPotholeProvince = null;
const potholeToastShownAt = {};

const POTHOLE_NOTIFY_RADIUS_M = 200;
const POTHOLE_DUPLICATE_RADIUS_M = 25;
const POTHOLE_VERIFY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const POTHOLE_DISMISS_COOLDOWN_MS = 2 * 60 * 60 * 1000;
const POTHOLE_TOAST_REPEAT_MS = 60 * 1000;
const POTHOLE_REPORT_THROTTLE_MS = 3000;
const POTHOLE_CD_KEY = "resqtrack-pothole-cd";
const HAZARD_MIN_PIXEL_GAP = 30;
const HAZARD_SPREAD_RADIUS_PX = 22;
const HAZARD_ROUTE_DISTANCE_M = 35;

function watchPotholes(province, force = false) {
  if (!province || typeof window.watchPotholesForProvince !== "function") return;
  if (!force && province === lastWatchedPotholeProvince) return;
  lastWatchedPotholeProvince = province;
  window.watchPotholesForProvince(province);
}

function applyCatalog(dataraw) {
  const bar = document.getElementById("loadbar");
  if (bar) bar.hidden = true;

  globalTransportData = dataraw || {};

  let province = dataraw && dataraw[currentProvince]
    ? currentProvince
    : (dataraw && "An Giang" in dataraw ? "An Giang" : Object.keys(dataraw || {})[0]);

  if (savedUserLoc && savedUserLoc.province && dataraw && dataraw[savedUserLoc.province]) {
    province = savedUserLoc.province;
  }

  if (savedUserLoc) {
    setUserLocation(
      L.latLng(savedUserLoc.lat, savedUserLoc.lng),
      savedUserLoc.accuracy || null,
      { restore: true }
    );
    if (savedUserLoc.zoom) {
      map.setView([savedUserLoc.lat, savedUserLoc.lng], savedUserLoc.zoom);
    }
  }

  if (province) {
    loadProvinceData(province);
  }
}


function loadLocalData() {
  fetch("./transportationdata.json")
    .then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }
      return response.json();
    })
    .then(applyCatalog)
    .catch(error => {
      console.error("Error loading transportation data:", error);
      const bar = document.getElementById("loadbar");
      if (bar) bar.hidden = true;
    });
}

function readHospitalCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(HOSPITAL_CACHE_KEY));
    if (Array.isArray(raw)) return raw;
  } catch (e) {}
  return null;
}

function writeHospitalCache(list) {
  try { localStorage.setItem(HOSPITAL_CACHE_KEY, JSON.stringify(list)); } catch (e) {}
}

async function fetchHospitals() {
  const cached = readHospitalCache();
  if (cached && cached.length) {
    hospitalData = cached;
    renderHospitalMarkers();
  }

  try {
    const res = await fetch(HOSPITAL_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return;

    hospitalData = list;
    writeHospitalCache(list);
    renderHospitalMarkers();
  } catch (e) {
    console.warn("Hospital fetch failed, using cache:", e);
    if (!hospitalData.length && cached) hospitalData = cached;
  }
}

function buildHospitalIcon() {
  return L.divIcon({
    className: "hospital-marker",
    html: '<div class="hospital-dot">+</div>',
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
}

function renderHospitalMarkers() {
  hospitalMarkers.forEach((m) => map.removeLayer(m));
  hospitalMarkers = [];

  if (!driverUser) return;

  const icon = buildHospitalIcon();
  hospitalData.forEach((h) => {
    if (typeof h.lat !== "number" || typeof h.lng !== "number") return;
    const m = L.marker([h.lat, h.lng], { icon, title: h.name, zIndexOffset: 300 });
    m.bindPopup(`<strong>${escapeHtml(h.name)}</strong>`);
    m.addTo(map);
    hospitalMarkers.push(m);
  });
}

function openHospitalPicker() {
  const panel = document.getElementById("hospitalPickerPanel");
  const listEl = document.getElementById("hospitalPickerList");
  if (!panel || !listEl) return;

  listEl.replaceChildren();

  const origin = L.latLng(simulatedPos[0], simulatedPos[1]);

  hospitalSelectionData = hospitalData
    .filter((h) => typeof h.lat === "number" && typeof h.lng === "number")
    .map((h) => ({
      ...h,
      _distKm: origin.distanceTo(L.latLng(h.lat, h.lng)) / 1000
    }))
    .sort((a, b) => a._distKm - b._distKm);

  if (!hospitalSelectionData.length) {
    const empty = document.createElement("div");
    empty.className = "pothole-status";
    empty.textContent = t("hospital_pick_empty");
    listEl.appendChild(empty);
    panel.hidden = false;
    return;
  }

  hospitalSelectionData.forEach((h, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hospital-picker-item";

    const nameEl = document.createElement("div");
    nameEl.className = "hospital-picker-name";
    nameEl.textContent = h.name;

    const metaEl = document.createElement("div");
    metaEl.className = "hospital-picker-meta";
    metaEl.textContent = t("hospital_distance", { km: h._distKm.toFixed(1) });

    btn.append(nameEl, metaEl);
    btn.addEventListener("click", () => RouteDriverToHospital(idx));
    listEl.appendChild(btn);
  });

  panel.hidden = false;
}

function CloseHospitalPicker() {
  const panel = document.getElementById("hospitalPickerPanel");
  if (panel) panel.hidden = true;
  hospitalSelectionData = [];
}

function RouteDriverToHospital(index) {
  const dest = hospitalSelectionData[index];
  if (!dest) return;

  CloseHospitalPicker();

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }

  if (patientMarker) {
    map.removeLayer(patientMarker);
    patientMarker = null;
  }

  routingControl = L.Routing.control({
    waypoints: [L.latLng(simulatedPos[0], simulatedPos[1]), L.latLng(dest.lat, dest.lng)],
    routeWhileDragging: false,
    addWaypoints: false,
    draggableWaypoints: false,
    fitSelectedRoutes: true,
    showAlternatives: false,
    createMarker: function () { return null; },
    lineOptions: {
      styles: [{ color: '#d93025', opacity: 1, weight: 8, lineCap: 'round', lineJoin: 'round' }]
    }
  });

  routingControl.addTo(map);
  setDriverMsg(t("hospital_route_to", { name: dest.name }), "var(--success)");

  showDriverHospitalButton();
}

function loadProvinceData(provinceName) {
  if (!globalTransportData[provinceName]) return;

  currentProvince = provinceName;
  const allData = globalTransportData[provinceName];
  const availableData = allData.filter((a) => !a.status || a.status === "available");

  if (typeof addAmblist === 'function') {
    addAmblist(availableData);
  }

  currentMarkers.forEach(marker => map.removeLayer(marker));
  currentMarkers = [];

  for (let i = 0; i < allData.length; i++) {
    if (!Array.isArray(allData[i].pos) || allData[i].pos.length < 2) continue;

    let marker = new L.Marker(allData[i].pos, {
      title: localizeName(allData[i].name),
      icon: ambulanceIcon,
      zIndexOffset: 500
    });

    marker.provinceName = provinceName;
    marker.ambName = allData[i].name;
    marker.ambId = allData[i].id;

    const isOwnCar = !!allData[i].id && allData[i].id === getDriverId();

    marker.bindTooltip(ambulanceTooltipHtml(provinceName, allData[i].name), {
      direction: "bottom",
      permanent: true,
      className: isOwnCar ? "own-amb-tooltip" : ""
    });

    marker.addTo(map);
    currentMarkers.push(marker);
  }

  console.log(`Loaded province: ${provinceName}`);

  if (window.onProvinceLoaded) window.onProvinceLoaded(provinceName);

  saveLastLocation();

  watchPotholes(potholeProvinceForReport() || provinceName);
  renderPotholes();
}

function detectClosestProvince(userLatLng) {
  let closestProvince = null;
  let minDistance = Infinity;

  for (let province in globalTransportData) {
    const ambList = (globalTransportData[province] || []).filter(
      (item) => item && Array.isArray(item.pos) && item.pos.length >= 2
    );
    if (ambList.length === 0) continue;

    let avgLat = ambList.reduce(
      (sum, item) => sum + item.pos[0], 0
    ) / ambList.length;

    let avgLng = ambList.reduce(
      (sum, item) => sum + item.pos[1], 0
    ) / ambList.length;

    let provinceCenter = L.latLng(avgLat, avgLng);
    let distance = userLatLng.distanceTo(provinceCenter);

    if (distance < minDistance) {
      minDistance = distance;
      closestProvince = province;
    }
  }

  return closestProvince;
}

let loc = null;
let locaccuracy = null;
let locfound = null;
let locfoundaccuracy = 0;

function clearLocationLayers() {
  if (loc && map.hasLayer(loc)) {
    map.removeLayer(loc);
  }

  if (locaccuracy && map.hasLayer(locaccuracy)) {
    map.removeLayer(locaccuracy);
  }

  loc = null;
  locaccuracy = null;
}

function clearUserSelectedPoint() {
  if (!driverUser) return;

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }
  selectedAmbulance = null;
  lastRouteMetrics = null;
  if (typeof CloseInfoBox === "function") CloseInfoBox();

  clearLocationLayers();
  locfound = null;
  locfoundaccuracy = 0;

  try { localStorage.removeItem(LAST_LOC_KEY); } catch (e) {}

  if (currentProvince) loadProvinceData(currentProvince);
}

function saveLastLocation() {
  if (!locfound) return;
  try {
    localStorage.setItem(LAST_LOC_KEY, JSON.stringify({
      lat: locfound.lat,
      lng: locfound.lng,
      accuracy: locfoundaccuracy || 0,
      province: currentProvince || null,
      zoom: (typeof map !== "undefined" && map) ? map.getZoom() : 14
    }));
  } catch (e) {}
}

let saveLocTimer = null;
map.on("moveend", () => {
  clearTimeout(saveLocTimer);
  saveLocTimer = setTimeout(saveLastLocation, 600);
});

function setUserLocation(latlng, accuracy = null, opts = {}) {
  const restore = !!(opts && opts.restore);
  clearLocationLayers();

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }
  selectedAmbulance = null;
  lastRouteMetrics = null;
  if (typeof CloseInfoBox === "function") CloseInfoBox();

  locfound = L.latLng(latlng);
  locfoundaccuracy = accuracy || 0;

  loc = L.circleMarker(locfound, {
    color: '#ffffff', weight: 3, opacity: 1,
    fillColor: '#2563eb', fillOpacity: 1
  });

  if (accuracy && accuracy > 0) {
    loc.bindPopup(t("popup_gps", { m: Math.round(accuracy) }));
    locaccuracy = L.circle(locfound, {
      radius: accuracy,
      color: '#2563eb', weight: 2, opacity: 1,
      fillColor: '#2563eb', fillOpacity: 0.12
    });
    map.addLayer(locaccuracy);
  } else if (!restore) {
    loc.bindPopup(t("popup_manual"));
  }

  map.addLayer(loc);
  if (!restore) loc.openPopup();

  saveLastLocation();
}


function setLocatingUI(isLocating) {
  const btn = document.getElementById("locatebutton");

  if (btn) {
    btn.disabled = isLocating;

    const label = btn.querySelector(".btn-label");
    if (label) {
      label.dataset.i18n = isLocating ? "locating" : "locate_auto";
      label.textContent = t(label.dataset.i18n);
    }
  }

  const bar = document.getElementById("loadbar");
  if (bar) bar.hidden = !isLocating;
}

map.on("dblclick", (e) => {
  if (!locatingmanually) return;

  cancelLocate();

  setUserLocation(e.latlng);

  let matchedProvince = detectClosestProvince(e.latlng);

  if (matchedProvince) {
    loadProvinceData(matchedProvince);
  }

  locatingmanually = false;
  map.doubleClickZoom.enable();

  console.log("Manual location selected:", e.latlng);
});

function FindLocation() {
  if (findingLocation) {
    return;
  }

  findingLocation = true;
  setLocatingUI(true);

  const requestId = ++locationRequestId;

  const cleanup = () => {
    map.off("locationfound", onFound);
    map.off("locationerror", onError);
    if (activeLocateCleanup === cleanup) activeLocateCleanup = null;
  };

  const onFound = (e) => {
    cleanup();
    if (requestId !== locationRequestId) return;

    findingLocation = false;
    setLocatingUI(false);

    setUserLocation(e.latlng, e.accuracy);

    map.flyTo(e.latlng, 14);

    let detectedProvince = detectClosestProvince(e.latlng);

    if (detectedProvince) {
      loadProvinceData(detectedProvince);

      console.log("User located in province:", detectedProvince);
    }
  };

  const onError = (e) => {
    cleanup();
    if (requestId !== locationRequestId) return;

    findingLocation = false;
    setLocatingUI(false);

    alert(t("alert_gps_error"));

    console.error("Geolocation error:", e.message);
  };

  if (activeLocateCleanup) activeLocateCleanup();
  activeLocateCleanup = cleanup;

  map.on("locationfound", onFound);
  map.on("locationerror", onError);

  try {
    map.locate({
      setView: false,
      enableHighAccuracy: true,
      maxZoom: 30
    });
  } catch (error) {
    cleanup();
    findingLocation = false;
    setLocatingUI(false);
    console.error("Unable to start geolocation:", error);
  }
}

const THEME_KEY = "resqtrack-theme";

function ToggleTheme() {
  const isDark = document.body.classList.toggle("dark-mode");
  const icon = document.getElementById("themeicon");
  if (icon) icon.textContent = isDark ? "light_mode" : "dark_mode";

  applyVectorTheme(isDark);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isDark ? "#202124" : "#ffffff");

  try {
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  } catch (e) {}
}

(function initTheme() {
  try {
    if (localStorage.getItem(THEME_KEY) === "dark") {
      document.body.classList.add("dark-mode");
      applyVectorTheme(true);
      const icon = document.getElementById("themeicon");
      if (icon) icon.textContent = "light_mode";
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#202124");
    }
  } catch (e) {}
})();

const ROAD_PROFILES = {
  city: { avgSpeed: 30, trafficFactor: 1.4 },
  countryside: { avgSpeed: 22, terrainPenalty: 1.6 },
  standard: { avgSpeed: 40, trafficFactor: 1.1 }
};

function calculateSmartETA(distanceMeters, baseTimeSeconds) {
  let distanceKm = distanceMeters / 1000;
  let isRural = distanceKm > 5;

  let profile = isRural
    ? ROAD_PROFILES.countryside
    : ROAD_PROFILES.city;

  let estimatedMinutes = baseTimeSeconds / 60;

  if (isRural) {
    estimatedMinutes *= profile.terrainPenalty;
  } else {
    estimatedMinutes *= profile.trafficFactor;
  }

  return {
    distanceKm: distanceKm.toFixed(1),
    timeMins: Math.max(1, Math.round(estimatedMinutes)),
    rawMins: estimatedMinutes
  };
}

let routeMetricsCache = {};
let etaRequestId = 0;
let etaRouter = null;
const ETA_CACHE_MAX = 300;
const ETA_CONCURRENCY = 4;

function etaCacheKey(start, pos) {
  return start.lat.toFixed(4) + "," + start.lng.toFixed(4) + "|" +
    Number(pos[0]).toFixed(4) + "," + Number(pos[1]).toFixed(4);
}

function cacheRouteMetrics(key, metrics) {
  if (Object.keys(routeMetricsCache).length >= ETA_CACHE_MAX) routeMetricsCache = {};
  routeMetricsCache[key] = metrics;
}

function fetchRouteMetrics(start, end) {
  return new Promise((resolve) => {
    if (!window.L || !L.Routing || !L.Routing.osrmv1) {
      resolve(null);
      return;
    }

    try {
      if (!etaRouter) etaRouter = L.Routing.osrmv1({ timeout: 10000 });

      etaRouter.route(
        [L.Routing.waypoint(start), L.Routing.waypoint(end)],
        (err, routes) => {
          if (err || !routes || routes.length === 0) {
            resolve(null);
            return;
          }
          let s = routes[0].summary;
          resolve(calculateSmartETA(s.totalDistance, s.totalTime));
        }
      );
    } catch (e) {
      resolve(null);
    }
  });
}

function fallbackMetrics(start, end) {
  let d = start.distanceTo(end);
  let m = calculateSmartETA(d, (d / 1000) / 40 * 3600);
  m.approx = true;
  return m;
}

function calculateAllAmbulancesETA(ambulanceData, preserveSelection = false) {
  if (!locfound) return;

  let start = L.latLng(locfound.lat, locfound.lng);
  let requestId = ++etaRequestId;

  let items = ambulanceData.map((amb, index) => {
    let cached = routeMetricsCache[etaCacheKey(start, amb.pos)];
    return Object.assign({ index: index, amb: amb, pending: !cached }, cached || {});
  });

  let sortItems = (list) => list.sort((a, b) => a.rawMins - b.rawMins);

  if (items.every(it => !it.pending)) {
    updateAmbulanceListUIWithETA(sortItems(items), preserveSelection);
    return;
  }

  updateAmbulanceListUIWithETA(items, preserveSelection);

  const pendingItems = items.filter((it) => it.pending);
  let cursor = 0;

  const worker = async () => {
    while (cursor < pendingItems.length) {
      if (requestId !== etaRequestId) return;

      const it = pendingItems[cursor++];
      const end = L.latLng(it.amb.pos[0], it.amb.pos[1]);
      let metrics = await fetchRouteMetrics(start, end);

      if (metrics) {
        cacheRouteMetrics(etaCacheKey(start, it.amb.pos), metrics);
      } else {
        metrics = fallbackMetrics(start, end);
      }

      Object.assign(it, metrics, { pending: false });
    }
  };

  Promise.all(
    Array.from({ length: Math.min(ETA_CONCURRENCY, pendingItems.length) }, worker)
  ).then(() => {
    if (requestId !== etaRequestId) return;
    updateAmbulanceListUIWithETA(sortItems(items), true);
  });
}

const HAZARD_PENALTIES = {
  closure: 6,
  accident: 2.5,
  flooding: 1.2,
  debris: 0.4,
  pothole: 0.15
};
const HAZARD_PENALTY_MAX_RATIO = 0.4;

function calculateRouteHazardPenalties(coordinates) {
  const empty = () => ({ totalPenaltyMins: 0, hazardCount: 0, details: [] });

  if (!Array.isArray(coordinates) || coordinates.length < 2 || typeof L === "undefined") {
    return empty();
  }

  const province = (typeof potholeProvinceForReport === "function" ? potholeProvinceForReport() : null) || currentProvince;
  const hazards = (province && potholesByProvince && potholesByProvince[province]) || [];
  if (!Array.isArray(hazards) || hazards.length === 0) return empty();

  const crs = L.CRS.EPSG3857;
  const pts = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  coordinates.forEach((c) => {
    if (!c) return;
    const p = crs.project(L.latLng(c.lat, c.lng));
    pts.push(p);
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });

  if (pts.length < 2) return empty();

  let totalPenalty = 0;
  const encounteredHazards = new Set();
  const details = [];

  hazards.forEach((h) => {
    if (!h || typeof h.lat !== "number" || typeof h.lng !== "number") return;
    if (h.id !== undefined && h.id !== null && encounteredHazards.has(h.id)) return;

    const hp = crs.project(L.latLng(h.lat, h.lng));
    const limit = HAZARD_ROUTE_DISTANCE_M / Math.cos(h.lat * Math.PI / 180);

    if (hp.x < minX - limit || hp.x > maxX + limit || hp.y < minY - limit || hp.y > maxY + limit) return;

    let isNearRoute = false;
    for (let i = 0; i < pts.length - 1; i++) {
      if (L.LineUtil.pointToSegmentDistance(hp, pts[i], pts[i + 1]) <= limit) {
        isNearRoute = true;
        break;
      }
    }

    if (isNearRoute) {
      if (h.id !== undefined && h.id !== null) encounteredHazards.add(h.id);
      const penalty = Object.prototype.hasOwnProperty.call(HAZARD_PENALTIES, h.type)
        ? HAZARD_PENALTIES[h.type]
        : 1;
      totalPenalty += penalty;
      details.push({ type: h.type, penalty, note: h.note || "" });
    }
  });

  return {
    totalPenaltyMins: Math.round(totalPenalty * 10) / 10,
    hazardCount: details.length,
    details
  };
}

function RouteToAmbulance(ambulancePos, ambulanceName, cardElement) {
  if (!locfound) {
    alert(t("alert_need_start"));
    return;
  }

  if (!L.Routing) {
    alert(t("alert_routing_lib"));
    return;
  }

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }

  let startLatLng = L.latLng(locfound.lat, locfound.lng);
  let endLatLng = L.latLng(ambulancePos[0], ambulancePos[1]);

  activeCardElement = cardElement || null;

  routingControl = L.Routing.control({
    waypoints: [endLatLng, startLatLng],
    routeWhileDragging: false,
    addWaypoints: false,
    draggableWaypoints: false,
    fitSelectedRoutes: true,
    showAlternatives: true,
    createMarker: function() {
      return null;
    },
    lineOptions: {
      missingRouteTolerance: 0,
      styles: [
        { color: '#1e40af', opacity: 0.9, weight: 9, lineCap: 'round', lineJoin: 'round' },
        { color: '#3b82f6', opacity: 1, weight: 6, lineCap: 'round', lineJoin: 'round' }
      ]
    },
    altLineOptions: {
      styles: [
        { color: '#64748b', opacity: 0.7, weight: 8, lineCap: 'round', lineJoin: 'round' },
        { color: '#cbd5e1', opacity: 0.9, weight: 5, lineCap: 'round', lineJoin: 'round' }
      ]
    }
  });

  routingControl.on('routesfound', function(e) {
    if (!e.routes || e.routes.length === 0) return;

    let bestTotalETA = Infinity;
    let bestMetrics = null;
    let bestPenalties = null;

    e.routes.forEach((route) => {
      const summary = route.summary || {};
      const baseMetrics = calculateSmartETA(
        summary.totalDistance || 0,
        summary.totalTime || 0
      );
      const penalties = calculateRouteHazardPenalties(route.coordinates);
      const maxPenalty = Number(baseMetrics.rawMins) * HAZARD_PENALTY_MAX_RATIO;
      const appliedPenalty = Math.min(penalties.totalPenaltyMins, maxPenalty);
      const adjustedETA = Number(baseMetrics.rawMins) + appliedPenalty;

      if (adjustedETA < bestTotalETA) {
        bestTotalETA = adjustedETA;
        bestMetrics = baseMetrics;
        bestPenalties = {
          totalPenaltyMins: Math.round(appliedPenalty * 10) / 10,
          hazardCount: penalties.hazardCount,
          details: penalties.details
        };
      }
    });

    if (!bestMetrics) return;

    const finalMins = Math.max(1, Math.round(bestTotalETA));
    const smartMetrics = {
      distanceKm: bestMetrics.distanceKm,
      timeMins: finalMins,
      rawMins: bestTotalETA,
      hazardPenalties: bestPenalties
    };

    lastRouteMetrics = smartMetrics;
    cacheRouteMetrics(etaCacheKey(startLatLng, ambulancePos), smartMetrics);

    if (activeCardElement) {
      let subSpan = activeCardElement.querySelector('.card-sub');

      if (subSpan) {
        let text = t("card_eta", {
          min: smartMetrics.timeMins,
          km: smartMetrics.distanceKm
        });
        if (bestPenalties && bestPenalties.hazardCount > 0) {
          text += ` ⚠️ (+${bestPenalties.totalPenaltyMins}m)`;
        }
        subSpan.textContent = text;
      }
    }

    if (typeof renderInfoBox === 'function') {
      renderInfoBox();
    }
  });

  routingControl.addTo(map);
}

function clearPotholeMarkers() {
  for (const id in potholeMarkers) {
    map.removeLayer(potholeMarkers[id]);
    delete potholeMarkers[id];
  }
}

function refreshMapTexts() {
  currentMarkers.forEach(marker => {
    if (!marker.ambName) return;

    marker.setTooltipContent(ambulanceTooltipHtml(marker.provinceName, marker.ambName));

    let el = marker.getElement();
    if (el) el.title = localizeName(marker.ambName);
  });

  if (loc) {
    loc.setPopupContent(
      locfoundaccuracy > 0
        ? t("popup_gps", { m: Math.round(locfoundaccuracy) })
        : t("popup_manual")
    );
  }

  clearPotholeMarkers();
  renderPotholes();
}




let liveRefreshTimer = null;
const LIVE_REFRESH_MS = 4500;
const MARKER_ANIM_MS = 900;
const MARKER_ANIM_MIN_M = 8;
const MARKER_ANIM_MAX_M = 500;
const ROUTE_RECALC_MIN_M = 18;
const markerAnimFrames = new WeakMap();
let lastRoutedAmbPos = null;

function animateMarkerTo(marker, targetLatLng) {
  if (!marker || !targetLatLng) return;

  const prevRaf = markerAnimFrames.get(marker);
  if (prevRaf) {
    cancelAnimationFrame(prevRaf);
    markerAnimFrames.delete(marker);
  }

  const startLatLng = marker.getLatLng();
  if (!startLatLng || typeof startLatLng.distanceTo !== "function") {
    marker.setLatLng(targetLatLng);
    return;
  }

  const distM = startLatLng.distanceTo(targetLatLng);
  if (distM < MARKER_ANIM_MIN_M || distM > MARKER_ANIM_MAX_M || typeof requestAnimationFrame !== "function") {
    marker.setLatLng(targetLatLng);
    return;
  }

  const startTime = performance.now();
  const fromLat = startLatLng.lat;
  const fromLng = startLatLng.lng;
  const toLat = targetLatLng.lat;
  const toLng = targetLatLng.lng;

  const step = (now) => {
    const t = Math.min(1, (now - startTime) / MARKER_ANIM_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    marker.setLatLng([
      fromLat + (toLat - fromLat) * eased,
      fromLng + (toLng - fromLng) * eased
    ]);

    if (t < 1) {
      markerAnimFrames.set(marker, requestAnimationFrame(step));
    } else {
      marker.setLatLng([toLat, toLng]);
      markerAnimFrames.delete(marker);
    }
  };

  markerAnimFrames.set(marker, requestAnimationFrame(step));
}

function applyLivePosition(province, id, lat, lng) {
  if (province !== currentProvince) return;
  if (typeof lat !== "number" || typeof lng !== "number" || Number.isNaN(lat) || Number.isNaN(lng)) return;

  const amb = (globalTransportData[province] || []).find(a => a.id === id);
  if (!amb) return;

  amb.pos[0] = lat;
  amb.pos[1] = lng;

  const marker = currentMarkers.find(m => m.ambId === id);
  if (marker) {
    animateMarkerTo(marker, L.latLng(lat, lng));
  }

  if (!liveRefreshTimer) {
    liveRefreshTimer = setTimeout(refreshAfterLive, LIVE_REFRESH_MS);
  }
}

function refreshAfterLive() {
  liveRefreshTimer = null;

  if (locfound && typeof currentAmbulanceData !== "undefined" && currentAmbulanceData.length) {
    calculateAllAmbulancesETA(currentAmbulanceData, true);
  }

  if (routingControl && selectedAmbulance && Array.isArray(selectedAmbulance.pos) && selectedAmbulance.pos.length >= 2) {
    const nextEnd = L.latLng(selectedAmbulance.pos[0], selectedAmbulance.pos[1]);
    const movedEnough = !lastRoutedAmbPos || lastRoutedAmbPos.distanceTo(nextEnd) >= ROUTE_RECALC_MIN_M;
    if (movedEnough) {
      lastRoutedAmbPos = nextEnd;
      routingControl.options.fitSelectedRoutes = false;
      routingControl.spliceWaypoints(0, 1, nextEnd);
    }
  }
}



function ToggleReportDrawer(event) {
  if (event && event.target.closest && event.target.closest("button, select, input")) return;
  const panel = document.getElementById("reportmenu");
  if (!panel) return;
  panel.classList.toggle("collapsed");
}

function formatHazardTime(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
}

async function RemoveHazardById(province, id) {
  if (!driverUser || !province || !id || !window.potholeApi) return;
  try {
    await window.potholeApi.remove(province, id);
    setReportStatus(t("hazard_removed"), "var(--success)");
  } catch (e) {
    console.error("Remove hazard failed:", e);
    setReportStatus(t("report_failed"), "var(--danger)");
  }
}

window.onPotholesUpdate = function (province, list) {
  if (province === null) {
    potholesByProvince = {};
    renderPotholes();
    return;
  }
  for (const k in potholesByProvince) {
    if (k !== province) delete potholesByProvince[k];
  }
  potholesByProvince[province] = Array.isArray(list) ? list : [];
  renderPotholes();
};

function renderHazardList(province, list) {
  const box = document.getElementById("hazardList");
  if (!box) return;
  box.replaceChildren();

  if (!driverUser) return;

  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "pothole-status";
    empty.textContent = t("hazard_list_empty");
    box.appendChild(empty);
    return;
  }

  list.slice().reverse().forEach((p) => {
    const row = document.createElement("div");
    row.className = "hazard-item";

    const info = document.createElement("div");
    info.className = "hazard-item-info";
    info.onclick = () => {
      if (typeof p.lat === "number" && typeof p.lng === "number" && map) {
        map.panTo([p.lat, p.lng]);
      }
    };

    const title = document.createElement("div");
    title.className = "hazard-item-title";
    title.innerHTML =
      `<span class="material-symbols-outlined">${HAZARD_ICONS[p.type] || "warning"}</span>` +
      ` ${hazardLabel(p.type)}`;

    const meta = document.createElement("div");
    meta.className = "hazard-item-meta";
    const timeStr = formatHazardTime(p.reportedAt);
    meta.textContent = [timeStr ? t("hazard_reported_at", { time: timeStr }) : "", p.note || ""]
      .filter(Boolean)
      .join(" · ");

    info.append(title, meta);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "hazard-del-btn";
    delBtn.textContent = "✕";
    delBtn.title = t("hazard_remove");
    delBtn.onclick = (e) => {
      e.stopPropagation();
      RemoveHazardById(province, p.id);
    };

    row.append(info, delBtn);
    box.appendChild(row);
  });
}

function getSpreadHazardLatLng(lat, lng, placedPoints) {
  const baseLatLng = L.latLng(lat, lng);
  const basePt = map.latLngToLayerPoint(baseLatLng);

  const tooClose = placedPoints.some((pt) => {
    const dx = pt.x - basePt.x;
    const dy = pt.y - basePt.y;
    return Math.hypot(dx, dy) < HAZARD_MIN_PIXEL_GAP;
  });

  if (!tooClose) {
    placedPoints.push(basePt);
    return baseLatLng;
  }

  const idx = placedPoints.length;
  const angle = idx * 2.399963229728653;
  const offsetPt = L.point(
    basePt.x + Math.cos(angle) * HAZARD_SPREAD_RADIUS_PX,
    basePt.y + Math.sin(angle) * HAZARD_SPREAD_RADIUS_PX
  );

  placedPoints.push(offsetPt);
  return map.layerPointToLatLng(offsetPt);
}

function renderPotholes() {
  if (typeof map === "undefined" || !map) return;

  const province = potholeProvinceForReport();
  const list = (province && potholesByProvince[province]) || [];
  const keep = new Set(list.map((p) => p.id));

  for (const id in potholeMarkers) {
    if (!keep.has(id)) {
      map.removeLayer(potholeMarkers[id]);
      delete potholeMarkers[id];
    }
  }

  const placedPoints = [];

  list.forEach((p) => {
    if (typeof p.lat !== "number" || typeof p.lng !== "number") return;

    const displayLatLng = getSpreadHazardLatLng(p.lat, p.lng, placedPoints);

    if (potholeMarkers[p.id]) {
      potholeMarkers[p.id].setLatLng(displayLatLng);
      potholeMarkers[p.id].setIcon(getHazardIcon(p.type));
      return;
    }

    const m = L.marker(displayLatLng, {
      icon: getHazardIcon(p.type),
      interactive: true,
      zIndexOffset: 200
    });

    const popupWrap = document.createElement("div");
    const strong = document.createElement("strong");
    strong.innerHTML =
      `<span class="material-symbols-outlined">${HAZARD_ICONS[p.type] || "warning"}</span>` +
      ` ${hazardLabel(p.type)}`;
    popupWrap.appendChild(strong);

    if (p.note) {
      const noteEl = document.createElement("div");
      noteEl.textContent = p.note;
      popupWrap.appendChild(noteEl);
    }

    const timeStr = formatHazardTime(p.reportedAt);
    if (timeStr) {
      const metaEl = document.createElement("div");
      metaEl.style.fontSize = "11px";
      metaEl.style.opacity = "0.75";
      metaEl.textContent = t("hazard_reported_at", { time: timeStr });
      popupWrap.appendChild(metaEl);
    }

    if (driverUser) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "text-btn";
      delBtn.style.padding = "4px 8px";
      delBtn.style.marginTop = "6px";
      delBtn.textContent = t("hazard_remove");
      delBtn.onclick = () => {
        RemoveHazardById(province, p.id);
        m.closePopup();
      };
      popupWrap.appendChild(delBtn);
    }

    m.bindPopup(popupWrap);
    m.addTo(map);
    potholeMarkers[p.id] = m;
  });

  renderHazardList(province, list);
}

map.on("zoomend", () => {
  renderPotholes();
});

function potholeProvinceForReport() {
  if (driverUser) {
    const el = document.getElementById("driverProvince");
    if (el && el.value) return el.value;
  }
  return currentProvince;
}

function setReportStatus(text, color = "var(--subtext)") {
  const el = document.querySelector(".report-status");
  if (!el) return;
  el.textContent = text || "";
  el.style.color = color;
}

async function ReportAtCurrentPos(type) {
  if (!driverUser) return;

  const sinceLast = Date.now() - lastPotholeReportAt;
  if (lastPotholeReportAt && sinceLast < POTHOLE_REPORT_THROTTLE_MS) {
    const remaining = Math.ceil((POTHOLE_REPORT_THROTTLE_MS - sinceLast) / 1000);
    setReportStatus(t("report_wait_seconds", { s: remaining }), "var(--accent)");
    return;
  }

  const province = potholeProvinceForReport();
  if (!province) return;
  if (!Array.isArray(simulatedPos) || simulatedPos.length < 2) return;

  const hazardType = type || "pothole";
  const existing = potholesByProvince[province] || [];
  const here = L.latLng(simulatedPos[0], simulatedPos[1]);
  const hasDuplicate = existing.some((p) => {
    if (p.type !== hazardType || typeof p.lat !== "number" || typeof p.lng !== "number") return false;
    return here.distanceTo(L.latLng(p.lat, p.lng)) <= POTHOLE_DUPLICATE_RADIUS_M;
  });

  if (hasDuplicate) {
    setReportStatus(t("report_duplicate_warn"), "var(--accent)");
    return;
  }

  const noteInput = document.getElementById("hazardNote");
  const noteText = noteInput ? noteInput.value.trim() : "";

  setReportStatus(t("report_sending"), "var(--subtext)");

  try {
    await window.potholeApi.report(province, simulatedPos[0], simulatedPos[1], noteText, hazardType);
    lastPotholeReportAt = Date.now();
    if (noteInput) noteInput.value = "";
    setReportStatus(t("report_sent"), "var(--success)");
  } catch (e) {
    console.error("Report failed:", e);
    lastPotholeReportAt = 0;
    setReportStatus(t("report_failed"), "var(--danger)");
  }
}

function ReportHazardAtCurrentPos() {
  const sel = document.getElementById("hazardType");
  ReportAtCurrentPos(sel ? sel.value : "debris");
}

function getPotholeCooldowns() {
  try { return JSON.parse(localStorage.getItem(POTHOLE_CD_KEY)) || {}; } catch (e) { return {}; }
}

function setPotholeCooldown(id) {
  const c = getPotholeCooldowns();
  c[id] = Date.now();
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  for (const k in c) if (c[k] < cutoff) delete c[k];
  try { localStorage.setItem(POTHOLE_CD_KEY, JSON.stringify(c)); } catch (e) {}
}

function getPotholeCooldown(id) {
  return getPotholeCooldowns()[id] || 0;
}

function checkNearbyPotholes() {
  if (!driverUser) return;
  if (!Array.isArray(simulatedPos) || simulatedPos.length < 2) return;
  if (typeof showPotholeVerifyToast !== "function") return;

  const province = potholeProvinceForReport();
  if (!province) return;

  const list = potholesByProvince[province] || [];
  if (!list.length) return;

  const me = L.latLng(simulatedPos[0], simulatedPos[1]);
  const now = Date.now();
  const cooldowns = getPotholeCooldowns();

  for (const p of list) {
    if (typeof p.lat !== "number" || typeof p.lng !== "number") continue;
    if (p.reportedBy === driverUser.uid) continue;
    if (p.verifiedAt && now - p.verifiedAt < POTHOLE_VERIFY_COOLDOWN_MS) continue;

    const cd = cooldowns[p.id] || 0;
    if (cd && now - cd < POTHOLE_DISMISS_COOLDOWN_MS) continue;

    const shownAt = potholeToastShownAt[p.id] || 0;
    if (now - shownAt < POTHOLE_TOAST_REPEAT_MS) continue;

    const dist = me.distanceTo(L.latLng(p.lat, p.lng));
    if (dist <= POTHOLE_NOTIFY_RADIUS_M) {
      potholeToastShownAt[p.id] = now;
      showPotholeVerifyToast(province, p, Math.round(dist));
      return;
    }
  }
}



let currentRole = "user";
let driverGpsWatchId = null;
let simulatedPos = [10.38399, 105.43734];

let followDriverMap = true;
let userPannedMap = false;

if (typeof map !== "undefined" && map) {
  map.on("dragstart", () => {
    if (driverUser) userPannedMap = true;
  });
}

const PROVINCE_CENTERS = {
  "Cần Thơ": [10.034185, 105.72255],
  "Hồ Chí Minh": [10.776889, 106.700806],
  "An Giang": [10.386, 105.435],
  "Vĩnh Long": [10.2537, 105.9722],
  "Đồng Tháp": [10.4938, 105.6882],
  "Hà Nội": [21.0285, 105.8542],
  "Đà Nẵng": [16.0678, 108.2208]
};

function getDriverId() {
  return driverUser ? driverUser.uid : null;
}

function setDriverProvince(province) {
  if (!province) return;

  const el = document.getElementById("driverProvince");
  if (!el) return;

  const hasOption = Array.from(el.options).some((o) => o.value === province);
  if (hasOption) el.value = province;
}

function setDriverMsg(text, color = "var(--subtext)") {
  const msgEl = document.getElementById("driverStatusMsg");
  if (!msgEl) return;
  msgEl.textContent = text;
  msgEl.style.color = color;
}

function stopDriverGpsWatch() {
  if (driverGpsWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(driverGpsWatchId);
    driverGpsWatchId = null;
  }
}

const DRIVER_POS_UPDATE_MS = 10000;
let lastDriverPosPushAt = 0;

function startDriverGpsWatch() {
  if (!navigator.geolocation) {
    setDriverMsg("Thiết bị không hỗ trợ GPS, đang giữ vị trí hiện tại.");
    return;
  }

  stopDriverGpsWatch();
  followDriverMap = true;
  userPannedMap = false;
  setDriverMsg("Đang theo dõi vị trí thực tế của bạn...", "var(--success)");

  let firstFix = true;

  driverGpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const accuracy = pos.coords.accuracy || 0;
      if (!firstFix && accuracy > 500) {
        console.warn("Bỏ qua tọa độ do nhiễu GPS lớn:", accuracy);
        return;
      }

      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const distMeters = L.latLng(lat, lng).distanceTo(L.latLng(simulatedPos[0], simulatedPos[1]));
      const moved = !firstFix && distMeters > 8;

      if (firstFix || moved) {
        simulatedPos = [lat, lng];
      }

      if (firstFix) {
        firstFix = false;
        userPannedMap = false;
        followDriverMap = true;
        clearUserSelectedPoint();
        UpdateDriverStatus(false);
        lastDriverPosPushAt = Date.now();
        if (typeof map !== "undefined" && map) {
          map.flyTo(simulatedPos, Math.max(map.getZoom(), 15));
        }
        setDriverMsg("Đang đứng yên tại vị trí thực tế.", "var(--success)");
      } else if (moved) {
        if (followDriverMap && !userPannedMap && typeof map !== "undefined" && map) {
          map.panTo(simulatedPos, { animate: true, duration: 0.4 });
        }

        updateDriverMarkerOnly();

        const now = Date.now();
        if (now - lastDriverPosPushAt >= DRIVER_POS_UPDATE_MS) {
          lastDriverPosPushAt = now;
          pushDriverPositionToFirebase();
          setDriverMsg("Đang di chuyển theo GPS thực tế...", "var(--success)");
        }
      }
    },
    (err) => {
      console.warn("Driver GPS watch error:", err.message);
      setDriverMsg("Không lấy được GPS (kiểm tra quyền định vị trình duyệt).");
    },
    {
      enableHighAccuracy: true,
      maximumAge: 2000,
      timeout: 10000
    }
  );
}

function updateDriverMarkerOnly() {
  if (!driverUser) return;

  const province = driverPublishedProvince;
  if (province && globalTransportData[province]) {
    const car = globalTransportData[province].find(a => a.id === driverUser.uid);
    if (car) car.pos = [...simulatedPos];
  }

  const marker = currentMarkers.find(m => m.ambId === driverUser.uid);
  if (marker) marker.setLatLng(simulatedPos);
}

function pushDriverPositionToFirebase() {
  if (!driverUser || !driverPublishedProvince) return;
  if (typeof window.pushDriverLivePos !== "function") return;

  window.pushDriverLivePos(
    driverPublishedProvince,
    driverUser.uid,
    simulatedPos[0],
    simulatedPos[1]
  );
}

function RecenterDriverMap() {
  userPannedMap = false;
  followDriverMap = true;
  if (typeof map !== "undefined" && map && Array.isArray(simulatedPos) && simulatedPos.length >= 2) {
    map.flyTo(simulatedPos, Math.max(map.getZoom(), 15));
  }
}

const DRIVER_CRED_KEY = "resqtrack-driver-cred";

function saveDriverCredential() {
  const emailEl = document.getElementById("authEmail");
  if (!emailEl) return;

  const email = emailEl.value.trim();
  if (!email) return;

  try {
    localStorage.setItem(DRIVER_CRED_KEY, JSON.stringify({ email }));
  } catch (e) {}
}

function loadDriverCredential() {
  try {
    const c = JSON.parse(localStorage.getItem(DRIVER_CRED_KEY));
    if (c && c.email) return { email: c.email, password: "" };
  } catch (e) {}
  return null;
}

let authMode = "signin";

function setAuthError(text) {
  const el = document.getElementById("authError");
  if (el) el.textContent = text || "";
}

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "signup";

  document.getElementById("authSignupFields").hidden = !signup;
  document.getElementById("authName").required = signup;
  document.getElementById("authPhone").required = signup;
  document.getElementById("authMedicalUnit").required = signup;
  document.getElementById("authLicensePlate").required = signup;
  document.getElementById("authPassword").autocomplete = signup ? "new-password" : "current-password";
  document.getElementById("authTitle").dataset.i18n = signup ? "auth_title_signup" : "auth_title_signin";
  document.getElementById("authSubmit").dataset.i18n = signup ? "auth_submit_signup" : "auth_submit_signin";
  document.getElementById("authSwitch").dataset.i18n = signup ? "auth_switch_to_signin" : "auth_switch_to_signup";

  setAuthError("");
  applyStaticTranslations();
}

function ToggleAuthMode() {
  setAuthMode(authMode === "signin" ? "signup" : "signin");
}

function OpenAuth() {
  setAuthMode("signin");

  const cred = loadDriverCredential();
  if (cred) {
    document.getElementById("authEmail").value = cred.email;
    document.getElementById("authPassword").value = cred.password;
  }

  document.getElementById("authBackdrop").hidden = false;

  const focusEl = cred
    ? document.getElementById("authSubmit")
    : document.getElementById("authEmail");
  if (focusEl) focusEl.focus();
}

function CloseAuth() {
  document.getElementById("authBackdrop").hidden = true;
  document.getElementById("authForm").reset();
  setAuthError("");
  setDocPreview("idCard", null);
  setDocPreview("facePhoto", null);
}

function authErrorText(err) {
  switch (err && err.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return t("err_invalid_credential");
    case "auth/email-already-in-use":
      return t("err_email_in_use");
    case "auth/weak-password":
      return t("err_weak_password");
    case "auth/invalid-email":
      return t("err_invalid_email");
    case "auth/network-request-failed":
      return t("err_network");
    default:
      return t("err_generic");
  }
}

function nearestProvinceCenter(latlng) {
  let nearest = null;
  let minDistance = Infinity;

  for (const name in PROVINCE_CENTERS) {
    const center = PROVINCE_CENTERS[name];
    const distance = latlng.distanceTo(L.latLng(center[0], center[1]));
    if (distance < minDistance) {
      minDistance = distance;
      nearest = name;
    }
  }

  return nearest;
}


function locateProvinceForSignup() {
  return new Promise((resolve) => {
    if (!navigator.geolocation || typeof L === "undefined") {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
        let province = null;

        try {
          province = detectClosestProvince(latlng);
        } catch (e) {}

        resolve(province || nearestProvinceCenter(latlng));
      },
      () => resolve(null),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );
  });
}

const AUTH_DOC_MAX_BYTES = 5 * 1024 * 1024;

const authDocs = { idCard: null, facePhoto: null };

function compressImage(file, maxSize = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxSize || h > maxSize) {
          const scale = maxSize / Math.max(w, h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("doc_invalid"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("doc_invalid"));
    reader.readAsDataURL(file);
  });
}

function setDocPreview(kind, dataUrl) {
  const ids = kind === "idCard"
    ? { input: "authIdCard", preview: "authIdCardPreview", ph: "authIdCardPlaceholder" }
    : { input: "authFace",   preview: "authFacePreview",   ph: "authFacePlaceholder" };

  const inputEl = document.getElementById(ids.input);
  const picker  = inputEl ? inputEl.closest(".file-picker") : null;
  const wrap    = document.getElementById(ids.preview);
  const ph      = document.getElementById(ids.ph);

  authDocs[kind] = dataUrl || null;

  if (dataUrl) {
    if (wrap) {
      const img = wrap.querySelector("img");
      if (img) img.src = dataUrl;
      wrap.hidden = false;
    }
    if (ph) ph.hidden = true;
    if (picker) picker.classList.add("has-file");
  } else {
    if (wrap) {
      wrap.hidden = true;
      const img = wrap.querySelector("img");
      if (img) img.removeAttribute("src");
    }
    if (ph) ph.hidden = false;
    if (picker) picker.classList.remove("has-file");
  }
}

async function handleDocChange(kind, file) {
  setAuthError("");

  const inputId = kind === "idCard" ? "authIdCard" : "authFace";
  const inputEl = document.getElementById(inputId);

  if (!file) { setDocPreview(kind, null); return; }

  if (file.size > AUTH_DOC_MAX_BYTES) {
    setAuthError(t("err_doc_too_large"));
    if (inputEl) inputEl.value = "";
    setDocPreview(kind, null);
    return;
  }

  try {
    const dataUrl = await compressImage(file);
    setDocPreview(kind, dataUrl);
  } catch (e) {
    setAuthError(t("err_doc_invalid"));
    if (inputEl) inputEl.value = "";
    setDocPreview(kind, null);
  }
}

async function readVerificationDocs() {
  if (authDocs.idCard && authDocs.facePhoto) {
    return { idCard: authDocs.idCard, facePhoto: authDocs.facePhoto };
  }

  const idEl = document.getElementById("authIdCard");
  const faceEl = document.getElementById("authFace");
  const idFile = idEl && idEl.files ? idEl.files[0] : null;
  const faceFile = faceEl && faceEl.files ? faceEl.files[0] : null;

  if (!idFile || !faceFile) throw new Error("missing_docs");
  if (idFile.size > AUTH_DOC_MAX_BYTES || faceFile.size > AUTH_DOC_MAX_BYTES) {
    throw new Error("doc_too_large");
  }

  const [idCard, facePhoto] = await Promise.all([
    compressImage(idFile),
    compressImage(faceFile)
  ]);
  return { idCard, facePhoto };
}

(function wireDocInputs() {
  const bind = (kind, id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      handleDocChange(kind, el.files && el.files[0]);
    });
  };
  bind("idCard", "authIdCard");
  bind("facePhoto", "authFace");
})();

async function SubmitAuth(event) {
  event.preventDefault();

  if (!window.driverAuth) {
    setAuthError(t("auth_unavailable"));
    return;
  }

  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const submit = document.getElementById("authSubmit");

  submit.disabled = true;
  setAuthError("");

  try {
    if (authMode === "signup") {
      const docs = await readVerificationDocs();

      const hint = document.getElementById("authHint");
      if (hint) hint.textContent = t("auth_locating");

      const province = await locateProvinceForSignup();

      if (hint) hint.textContent = t("auth_loc_hint");
      if (document.getElementById("authBackdrop").hidden) return;

      await window.driverAuth.signUp(email, password, {
        name: document.getElementById("authName").value.trim(),
        medicalUnit: document.getElementById("authMedicalUnit").value.trim(),
        phone: document.getElementById("authPhone").value.trim(),
        licensePlate: document.getElementById("authLicensePlate").value.trim(),
        province: province,
        idCard: docs.idCard,
        facePhoto: docs.facePhoto
      });

      if (province) {
        setDriverProvince(province);
        UpdateDriverStatus(false);
      }
    } else {
      await window.driverAuth.signIn(email, password);
    }
    saveDriverCredential();
    CloseAuth();
  } catch (err) {
    if (err && err.message === "missing_docs") {
      setAuthError(t("err_missing_docs"));
    } else if (err && err.message === "doc_too_large") {
      setAuthError(t("err_doc_too_large"));
    } else if (err && err.message === "doc_invalid") {
      setAuthError(t("err_doc_invalid"));
    } else {
      console.error("Driver auth error:", err);
      setAuthError(authErrorText(err));
    }
  } finally {
    submit.disabled = false;
  }
}

async function DriverSignOut() {

  stopDriverGpsWatch();

  if (driverUser && driverPublishedProvince && window.removeDriverLive) {
    await window.removeDriverLive(driverPublishedProvince, driverUser.uid);
  }
  driverPublishedProvince = null;

  if (window.driverAuth) await window.driverAuth.signOut();
}

let incomingCall = null;
let activeDriverCall = null;
let stopCallHistoryWatch = null;
let stopCallWatch = null;

let activeCallId = null;
let callWatchOff = null;
let callAccepted = false;

let patientMarker = null;
let audioCtx = null;
let incomingChimeTimer = null;

let pendingCallTargetId = null;
const USER_PHONE_KEY = "resqtrack-user-phone";

let driverCompleteState = 0;
let driverHospitalState = 0;
let driverHospitalResetTimer = null;
let driverCompleteResetTimer = null;

function shouldTrackBusyAmbulance(province, id) {
  if (!id) return false;
  if (id === getDriverId()) return true;
  if (activeCallId && activeCallId === id) return true;
  return false;
}
window.shouldTrackBusyAmbulance = shouldTrackBusyAmbulance;

function setCallStatusText(title, text) {
  const tEl = document.getElementById("callStatusTitle");
  const xEl = document.getElementById("callStatusText");
  if (tEl) tEl.textContent = title || "";
  if (xEl) xEl.textContent = text || "";
}

function OpenCallStatus(title, text) {
  setCallStatusText(title, text);

  const btn = document.getElementById("callStatusBtn");
  if (btn) {
    btn.dataset.i18n = "auth_cancel";
    btn.textContent = t("auth_cancel");
  }

  const bd = document.getElementById("callStatusBackdrop");
  if (bd) bd.hidden = false;
}

function CallOnSystem() {
  if (!selectedAmbulance || !locfound) {
    alert(t("alert_need_start"));
    return;
  }
  if (!window.callApi) {
    alert(t("call_failed"));
    return;
  }

  pendingCallTargetId = selectedAmbulance.id;

  const input = document.getElementById("callPhoneInput");
  const err = document.getElementById("callPhoneError");
  if (err) err.textContent = "";
  if (input) {
    try { input.value = localStorage.getItem(USER_PHONE_KEY) || ""; } catch (e) {}
  }

  const bd = document.getElementById("callPhoneBackdrop");
  if (bd) bd.hidden = false;
  if (input) input.focus();
}

function CloseCallPhonePrompt() {
  const bd = document.getElementById("callPhoneBackdrop");
  if (bd) bd.hidden = true;
  pendingCallTargetId = null;
  const err = document.getElementById("callPhoneError");
  if (err) err.textContent = "";
}

async function SubmitCallPhone(event) {
  event.preventDefault();

  const input = document.getElementById("callPhoneInput");
  const err = document.getElementById("callPhoneError");
  const phone = normalizePhone(input ? input.value.trim() : "");

  if (!phone || phone.length < 8 || phone.length > 15) {
    if (err) err.textContent = t("call_phone_invalid");
    return;
  }

  try { localStorage.setItem(USER_PHONE_KEY, phone); } catch (e) {}

  const targetId = pendingCallTargetId;
  CloseCallPhonePrompt();
  if (!targetId) return;

  await sendCallToAmbulance(targetId, phone);
}

async function sendCallToAmbulance(ambulanceId, fromPhone) {
  if (!locfound) {
    alert(t("alert_need_start"));
    return;
  }
  if (!window.callApi) {
    alert(t("call_failed"));
    return;
  }

  activeCallId = ambulanceId;
  callAccepted = false;

  try {
    await window.callApi.sendCall(ambulanceId, {
      lat: locfound.lat,
      lng: locfound.lng,
      phone: fromPhone
    });
  } catch (e) {
    console.error("Send call failed:", e);
    alert(t("call_failed"));
    return;
  }

  OpenCallStatus(t("call_sent_title"), t("call_sent_text"));

  if (callWatchOff) callWatchOff();
  callWatchOff = window.watchCall(activeCallId, (call) => {
    console.log("[patient] calls/" + activeCallId + " ->", call);

    if (!call) {
      if (callAccepted) {
        if (routingControl) {
          map.removeControl(routingControl);
          routingControl = null;
        }
        lastRouteMetrics = null;
        CloseCallStatus();
      }
      return;
    }
    if (callAccepted) return;
    if (call.status === "accepted") {
      callAccepted = true;
      setCallStatusText(t("call_accepted_title"), t("call_accepted_text"));
      const btn = document.getElementById("callStatusBtn");
      if (btn) {
        btn.dataset.i18n = "call_ok";
        btn.textContent = t("call_ok");
      }
      if (selectedAmbulance && selectedAmbulance.id === activeCallId) {
        RouteToAmbulance(selectedAmbulance.pos, selectedAmbulance.name, activeCardElement);
      }
    }
  });
}

async function CloseCallStatus() {
  const bd = document.getElementById("callStatusBackdrop");
  if (bd) bd.hidden = true;

  if (callWatchOff) { callWatchOff(); callWatchOff = null; }

  if (!callAccepted && activeCallId && window.callApi) {
    try { await window.callApi.clearCall(activeCallId); } catch (e) {}
  }

  activeCallId = null;
  callAccepted = false;
}

function playIncomingChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    [0, 0.22, 0.44].forEach((offset) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.25, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    });
  } catch (e) {}
}

function startIncomingChimeLoop() {
  stopIncomingChimeLoop();
  playIncomingChime();
  incomingChimeTimer = setInterval(playIncomingChime, 2000);
}

function stopIncomingChimeLoop() {
  if (incomingChimeTimer) {
    clearInterval(incomingChimeTimer);
    incomingChimeTimer = null;
  }
}

function HandleIncomingCall(call) {
  const panel = document.getElementById("incomingCallPanel");
  if (!panel) return;

  if (!call || call.status !== "pending") {
    stopIncomingChimeLoop();
    incomingCall = null;
    panel.hidden = true;
    return;
  }

  const isNewCall = !incomingCall || incomingCall.createdAt !== call.createdAt;
  incomingCall = call;

  const info = document.getElementById("incomingCallInfo");
  if (info && Array.isArray(simulatedPos)) {
    const meters = Math.round(
      L.latLng(simulatedPos[0], simulatedPos[1])
        .distanceTo(L.latLng(call.fromLat, call.fromLng))
    );
    info.textContent = t("driver_incoming_info", { m: meters });
  }

  const cbBtn = document.getElementById("incomingCallCallback");
  const phoneSpan = document.getElementById("incomingCallPhone");
  const phone = normalizePhone(call.fromPhone);
  if (phoneSpan) phoneSpan.textContent = phone ? " " + phone : "";
  if (cbBtn) {
    if (phone) {
      cbBtn.href = "tel:" + phone;
      cbBtn.hidden = false;
    } else {
      cbBtn.removeAttribute("href");
      cbBtn.hidden = true;
    }
  }

  panel.hidden = false;
  if (isNewCall) startIncomingChimeLoop();
}

function hideIncomingCall() {
  stopIncomingChimeLoop();
  incomingCall = null;
  const panel = document.getElementById("incomingCallPanel");
  if (panel) panel.hidden = true;
}

function renderCallHistory(list) {
  const box = document.getElementById("callHistoryList");
  if (!box) return;
  box.replaceChildren();

  const entries = Array.isArray(list) ? list.slice() : [];
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "pothole-status";
    empty.textContent = t("call_history_empty");
    box.appendChild(empty);
    return;
  }

  entries
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 20)
    .forEach((entry) => {
      const row = document.createElement("div");
      row.className = "call-history-item";

      const phone = normalizePhone(entry.phone);
      const phoneEl = document.createElement(phone ? "a" : "span");
      phoneEl.className = "call-history-phone";
      phoneEl.textContent = phone || t("phone_none");
      if (phone) phoneEl.href = "tel:" + phone;

      const meta = document.createElement("div");
      meta.className = "call-history-meta";
      const timeStr = formatHazardTime(entry.createdAt);
      const statusText = entry.status === "completed"
        ? t("call_history_completed")
        : t("call_history_accepted");
      meta.textContent = [timeStr, statusText].filter(Boolean).join(" · ");

      row.append(phoneEl, meta);
      box.appendChild(row);
    });
}

async function DriverAcceptCall() {
  if (!incomingCall) return;
  const call = incomingCall;
  hideIncomingCall();
  resetDriverHospitalButton();

  if (!driverUser) {
    console.error("DriverAcceptCall: driverUser is null");
    return;
  }

  try {
    await window.callApi.acceptCall(driverUser.uid);
  } catch (e) {
    console.error("acceptCall failed:", e);
  }

  try {
    await window.callApi.saveCallHistory(driverUser.uid, "c" + call.createdAt, {
      phone: normalizePhone(call.fromPhone),
      createdAt: call.createdAt,
      acceptedAt: Date.now(),
      completedAt: 0,
      status: "accepted"
    });
  } catch (e) {
    console.error("saveCallHistory failed:", e);
  }

  activeDriverCall = call;
  const statusEl = document.getElementById("driverStatus");
  if (statusEl) statusEl.value = "busy";
  saveDriverProfile();
  UpdateDriverStatus(false);
  routeDriverToPatient(call.fromLat, call.fromLng);
}

function routeDriverToPatient(lat, lng) {
  if (!window.L || !L.Routing) {
    alert(t("alert_routing_lib"));
    return;
  }

  if (patientMarker) {
    map.removeLayer(patientMarker);
    patientMarker = null;
  }
  patientMarker = L.circleMarker([lat, lng], {
    radius: 9, color: "#ffffff", weight: 3, opacity: 1,
    fillColor: "#ef4444", fillOpacity: 1
  }).addTo(map);

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }

  routingControl = L.Routing.control({
    waypoints: [L.latLng(simulatedPos[0], simulatedPos[1]), L.latLng(lat, lng)],
    routeWhileDragging: false,
    addWaypoints: false,
    draggableWaypoints: false,
    fitSelectedRoutes: true,
    showAlternatives: false,
    createMarker: function () { return null; },
    lineOptions: {
      styles: [{ color: '#3b82f6', opacity: 1, weight: 8, lineCap: 'round', lineJoin: 'round' }]
    }
  });

  routingControl.addTo(map);

  showDriverCompleteButton();
}

function showDriverCompleteButton() {
  const btn = document.getElementById("driverCompleteBtn");
  if (!btn) return;
  clearTimeout(driverCompleteResetTimer);
  driverCompleteState = 1;
  btn.classList.remove("confirming");
  btn.textContent = t("driver_complete_btn");
  btn.hidden = false;
}

function resetDriverCompleteButton() {
  clearTimeout(driverCompleteResetTimer);
  driverCompleteResetTimer = null;
  driverCompleteState = 0;
  const btn = document.getElementById("driverCompleteBtn");
  if (!btn) return;
  btn.hidden = true;
  btn.classList.remove("confirming");
  btn.textContent = t("driver_complete_btn");
}

function DriverCompleteTrip() {
  const btn = document.getElementById("driverCompleteBtn");
  if (!btn) return;

  if (driverCompleteState === 1) {
    driverCompleteState = 2;
    btn.classList.add("confirming");
    btn.textContent = t("driver_confirm_btn");
    clearTimeout(driverCompleteResetTimer);
    driverCompleteResetTimer = setTimeout(() => {
      if (driverCompleteState !== 2) return;
      driverCompleteState = 1;
      btn.classList.remove("confirming");
      btn.textContent = t("driver_complete_btn");
    }, 6000);
    return;
  }

  if (driverCompleteState !== 2) return;

  clearTimeout(driverCompleteResetTimer);

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }
  if (patientMarker) {
    map.removeLayer(patientMarker);
    patientMarker = null;
  }

  const statusEl = document.getElementById("driverStatus");
  if (statusEl) statusEl.value = "available";
  saveDriverProfile();
  UpdateDriverStatus(false);

  if (window.callApi && driverUser) {
    window.callApi.clearCall(driverUser.uid).catch(() => {});
  }

  resetDriverCompleteButton();
  openHospitalPicker();
  setDriverMsg(t("driver_trip_done"), "var(--success)");
}

function showDriverHospitalButton() {
  const btn = document.getElementById("driverHospitalBtn");
  if (!btn) return;
  clearTimeout(driverHospitalResetTimer);
  driverHospitalState = 1;
  btn.classList.remove("confirming");
  btn.textContent = t("driver_arrived_hospital_btn");
  btn.hidden = false;
}

function resetDriverHospitalButton() {
  clearTimeout(driverHospitalResetTimer);
  driverHospitalResetTimer = null;
  driverHospitalState = 0;
  const btn = document.getElementById("driverHospitalBtn");
  if (!btn) return;
  btn.hidden = true;
  btn.classList.remove("confirming");
  btn.textContent = t("driver_arrived_hospital_btn");
}

function DriverArrivedHospital() {
  const btn = document.getElementById("driverHospitalBtn");
  if (!btn) return;

  if (driverHospitalState === 1) {
    driverHospitalState = 2;
    btn.classList.add("confirming");
    btn.textContent = t("driver_confirm_btn");
    clearTimeout(driverHospitalResetTimer);
    driverHospitalResetTimer = setTimeout(() => {
      if (driverHospitalState !== 2) return;
      driverHospitalState = 1;
      btn.classList.remove("confirming");
      btn.textContent = t("driver_arrived_hospital_btn");
    }, 6000);
    return;
  }

  if (driverHospitalState !== 2) return;

  clearTimeout(driverHospitalResetTimer);

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }

  const statusEl = document.getElementById("driverStatus");
  if (statusEl) statusEl.value = "available";
  saveDriverProfile();
  UpdateDriverStatus(false);

  resetDriverHospitalButton();
  setDriverMsg(t("driver_hospital_arrived_msg"), "var(--success)");
}

window.onDriverAuthChanged = async function (user) {
  if (!user) {
    const wasDriver = !!driverUser;

    driverUser = null;
    driverPublishedProvince = null;
    stopDriverGpsWatch();
    document.body.classList.remove("driver-mode");
    if (stopCallWatch) { stopCallWatch(); stopCallWatch = null; }
    if (stopCallHistoryWatch) { stopCallHistoryWatch(); stopCallHistoryWatch = null; }
    activeDriverCall = null;
    resetDriverHospitalButton();
    hideIncomingCall();
    CloseHospitalPicker();

    if (wasDriver) {
      clearPatientRoute();
      clearPotholeMarkers();
      watchPotholes(currentProvince, true);
    }
    renderPotholes();
    renderHospitalMarkers();
    return;
  }

  driverUser = user;

  let profile = {};
  try {
    profile = (await window.driverAuth.loadProfile(user.uid)) || {};
  } catch (e) {
    console.warn("Could not load driver profile:", e);
  }

  if (driverUser !== user) return;

  document.getElementById("driverAccount").textContent = user.email;
  document.getElementById("driverName").value = profile.name || user.email;
  document.getElementById("driverPhone").value = profile.phone || "";
  setDriverProvince(profile.province);
  fillCare(profile.care);

  CloseInfoBox();
  document.body.classList.add("driver-mode");
  startDriverGpsWatch();
  UpdateDriverStatus(false);

  watchPotholes(potholeProvinceForReport() || currentProvince, true);

  if (window.watchCall) {
    if (stopCallWatch) stopCallWatch();
    stopCallWatch = window.watchCall(user.uid, HandleIncomingCall);

    if (window.watchCallHistory) {
      if (stopCallHistoryWatch) stopCallHistoryWatch();
      stopCallHistoryWatch = window.watchCallHistory(user.uid, renderCallHistory);
    }
  }

  clearPotholeMarkers();
  renderPotholes();
  renderHospitalMarkers();
};

function syncDriverCarToState(province, car) {
  if (typeof globalTransportData === "undefined" || !globalTransportData) return;
  if (!globalTransportData[province]) {
    globalTransportData[province] = [];
  }
  const list = globalTransportData[province];
  const idx = list.findIndex((item) => item.id === car.id);

  if (car.status !== "offline") {
    if (idx >= 0) list[idx] = car;
    else list.push(car);
  } else if (idx >= 0) {
    list.splice(idx, 1);
  }

  if (typeof loadProvinceData === "function") {
    loadProvinceData(province);
  }
}

function UpdateDriverStatus(shouldPan = false) {
  if (!driverUser) return;

  const statusEl = document.getElementById("driverStatus");
  const nameEl = document.getElementById("driverName");
  const phoneEl = document.getElementById("driverPhone");
  const provinceEl = document.getElementById("driverProvince");

  const status = statusEl ? statusEl.value : "available";
  const name = (nameEl && nameEl.value) || driverUser.email;
  const phonenumber = phoneEl ? phoneEl.value : "";
  const province = provinceEl ? provinceEl.value : (currentProvince || "Cần Thơ");

  if (shouldPan && PROVINCE_CENTERS[province]) {
    simulatedPos = [...PROVINCE_CENTERS[province]];
    userPannedMap = false;
    followDriverMap = true;
    if (typeof map !== "undefined" && map && typeof map.panTo === "function") {
      map.panTo(simulatedPos);
    }
  }

  const car = {
    id: getDriverId(),
    name,
    phonenumber,
    status,
    care: collectCare(),
    pos: [...simulatedPos]
  };

  if (driverPublishedProvince && (driverPublishedProvince !== province || status === "offline")) {
    const oldProvince = driverPublishedProvince;

    if (typeof window.removeDriverLive === "function") {
      window.removeDriverLive(oldProvince, car.id);
    }

    if (oldProvince !== province && Array.isArray(globalTransportData[oldProvince])) {
      globalTransportData[oldProvince] = globalTransportData[oldProvince].filter(
        (item) => item.id !== car.id
      );
    }
    driverPublishedProvince = null;
  }

  syncDriverCarToState(province, car);

  if (status !== "offline" && typeof window.pushDriverLivePos === "function") {
    driverPublishedProvince = province;
    window.pushDriverLivePos(province, car.id, car.pos[0], car.pos[1], {
      name: car.name,
      phonenumber: car.phonenumber,
      status: car.status,
      care: car.care
    });
  }
  if (driverGpsWatchId === null) {
    if (status === "busy") {
      setDriverMsg(`Xe (${province}) đang bận - đã ẩn khỏi danh sách sẵn sàng.`, "var(--accent)");
    } else if (status === "available") {
      setDriverMsg(`Xe (${province}) đang sẵn sàng trên bản đồ.`, "var(--success)");
      showDriverHospitalButton();
    } else {
      setDriverMsg(`Xe (${province}) đang tạm ngưng hoạt động.`, "var(--subtext)");
    }
  }

  checkNearbyPotholes();
}

function PublishDriverNow() {
  const provinceEl = document.getElementById("driverProvince");
  const province = provinceEl ? provinceEl.value : (currentProvince || "An Giang");

  if (!Array.isArray(simulatedPos) || simulatedPos.length < 2) {
    simulatedPos = [...(PROVINCE_CENTERS[province] || [10.38399, 105.43734])];
  }

  const finishPublish = () => {
    userPannedMap = false;
    followDriverMap = true;
    UpdateDriverStatus(false);
    if (typeof map !== "undefined" && map && typeof map.panTo === "function") {
      map.panTo(simulatedPos);
    }
    setDriverMsg(
      `Đã cập nhật (${province}): [${simulatedPos[0].toFixed(5)}, ${simulatedPos[1].toFixed(5)}]`,
      "var(--success)"
    );
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        simulatedPos = [pos.coords.latitude, pos.coords.longitude];
        finishPublish();
      },
      () => {
        finishPublish();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
    );
  } else {
    finishPublish();
  }
}



const CARE_EQUIPMENT = ["aed", "ecg", "suction", "ventilator", "splint"];
const CARE_MAX_MEDS = 20;

function buildCareEquipment() {
  const box = document.getElementById("careEquipment");
  if (!box) return;

  CARE_EQUIPMENT.forEach((key) => {
    const label = document.createElement("label");
    label.className = "check-row";

    const input = document.createElement("input");
    input.type = "checkbox";
    input.dataset.equip = key;

    const text = document.createElement("span");
    text.dataset.i18n = "equip_" + key;

    label.append(input, text);
    box.appendChild(label);
  });

  applyStaticTranslations();
}

function AddMedRow(med) {
  const list = document.getElementById("careMeds");
  if (!list || list.children.length >= CARE_MAX_MEDS) return;

  const row = document.createElement("div");
  row.className = "med-row";

  const name = document.createElement("input");
  name.type = "text";
  name.className = "med-name";
  name.maxLength = 60;
  name.dataset.i18nPlaceholder = "care_med_name";
  name.value = (med && med.name) || "";

  const cond = document.createElement("input");
  cond.type = "text";
  cond.className = "med-for";
  cond.maxLength = 100;
  cond.dataset.i18nPlaceholder = "care_med_for";
  cond.value = (med && med.for) || "";

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-btn";
  remove.dataset.i18n = "care_remove";
  remove.addEventListener("click", () => {
    row.remove();
    onCareChanged();
  });

  row.append(name, cond, remove);
  list.appendChild(row);
  applyStaticTranslations();
}


function collectCare() {
  const oxygenEl = document.getElementById("careOxygen");
  if (!oxygenEl) return null;

  const oxygen = oxygenEl.checked;
  const equipment = CARE_EQUIPMENT.filter((key) => {
    const el = document.querySelector('#careEquipment input[data-equip="' + key + '"]');
    return el && el.checked;
  });
  const meds = Array.from(document.querySelectorAll("#careMeds .med-row"))
    .map((row) => ({
      name: row.querySelector(".med-name").value.trim(),
      for: row.querySelector(".med-for").value.trim()
    }))
    .filter((m) => m.name);
  const notes = document.getElementById("careNotes").value.trim();

  if (!oxygen && !equipment.length && !meds.length && !notes) return null;
  return { oxygen, equipment, meds, notes };
}

function fillCare(care) {
  care = care || {};
  const equipment = care.equipment || [];

  document.getElementById("careOxygen").checked = !!care.oxygen;
  document.querySelectorAll("#careEquipment input").forEach((el) => {
    el.checked = equipment.includes(el.dataset.equip);
  });
  document.getElementById("careMeds").replaceChildren();
  (care.meds || []).forEach((m) => AddMedRow(m));
  document.getElementById("careNotes").value = care.notes || "";
}

function saveDriverProfile() {
  if (!driverUser || !window.driverAuth) return;

  window.driverAuth.saveProfile(driverUser.uid, {
    name: document.getElementById("driverName").value.trim(),
    phone: document.getElementById("driverPhone").value.trim(),
    province: document.getElementById("driverProvince").value,
    care: collectCare()
  }).catch((e) => console.warn("Could not save driver profile:", e));
}

function onCareChanged() {
  if (!driverUser) return;
  saveDriverProfile();
  UpdateDriverStatus(false);
}

(function initCareForm() {
  buildCareEquipment();
  const box = document.getElementById("driverCare");
  if (box) box.addEventListener("change", onCareChanged);
})();

(function bindDriverFormListeners() {
  const ids = ["driverName", "driverPhone", "driverProvince", "driverStatus"];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      if ((id === "driverName" || id === "driverPhone" || id === "driverProvince") && driverUser && window.driverAuth) {
        saveDriverProfile();
      }

      if (id === "driverStatus" && el.value !== "busy") {
        clearPatientRoute();
      }

      UpdateDriverStatus(id === "driverProvince");
      if (id === "driverProvince") {
        watchPotholes(potholeProvinceForReport() || currentProvince);
      }
    });
  });
})();

function updateSatSaveButton() {
  const btn = document.getElementById("savesatbtn");
  if (!btn) return;
  btn.style.display = (activeBase === "satellite" && navigator.onLine) ? "flex" : "none";
}

window.addEventListener("online", () => {
  updateSatSaveButton();
  document.body.classList.remove("satellite-offline");
});
window.addEventListener("offline", () => {
  updateSatSaveButton();
  if (activeBase === "satellite") {
    document.body.classList.add("satellite-offline");
  }
});


(function initHospitals() {
  fetchHospitals();
})();