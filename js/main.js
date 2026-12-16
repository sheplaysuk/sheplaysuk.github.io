document.addEventListener('DOMContentLoaded', () => {
  // ===== DOM REFERENCES =====
  const clubList = document.getElementById('clubResults');
  const sportFilter = document.getElementById('sportFilter');
  const leagueFilter = document.getElementById('leagueFilter');
  const locationFilter = document.getElementById('locationFilter');
  const ageGroupFilter = document.getElementById('ageGroupFilter');
  const beginnerFriendlyFilter = document.getElementById('beginnerFriendlyFilter');
  const youthFilter = document.getElementById('youthFilter');
  const searchForm = document.getElementById('searchForm');
  const searchInput = document.getElementById('search');
  const sortSelect = document.getElementById('sortBy');
  const filterBtn = document.getElementById('filterSearchBtn');

  const panel = document.getElementById('clubPanel');
  const panelBody = document.getElementById('panelBody');
  const panelClose = document.getElementById('panelClose');

  // ===== RESPONSIVE FILTERS =====
  const mobileFilters = window.matchMedia('(max-width: 900px)');
  const filterToggle = document.getElementById('mobileFilterToggle');
  const filterControls = document.getElementById('filterControls');
  let filtersExpanded = false;
  function syncFilterLayout() {
    filterToggle.hidden = !mobileFilters.matches;
    filterControls.hidden = mobileFilters.matches && !filtersExpanded;
    filterToggle.setAttribute('aria-expanded', String(!filterControls.hidden));
  }
  filterToggle.addEventListener('click', () => {
    filtersExpanded = !filtersExpanded;
    syncFilterLayout();
  });
  mobileFilters.addEventListener('change', syncFilterLayout);
  syncFilterLayout();

  // ===== DATA & STATE =====
  let allClubs = [];
  // Empty selection means All Sports. Keys are case-insensitive.
  let selectedSport = '';
  const sportTiles = document.getElementById('sportTiles');
  const sportStatus = document.getElementById('sportStatus');
  const searchHeading = document.getElementById('searchHeading');
  const sportKey = club => text(club.sport).toLowerCase();
  const sportIcons = {
    football: '⚽', rugby: '🏉', 'rugby union': '🏉', 'rugby league': '🏉',
    cricket: '🏏', netball: '🏐', hockey: '🏑', basketball: '🏀',
    volleyball: '🏐', 'ice hockey': '🏒', 'american football': '🏈', lacrosse: '🥍'
  };

  function clubsForSport() {
    return allClubs.filter(club => !selectedSport || sportKey(club) === selectedSport);
  }

  // Create accessible buttons from available sports, never from unvalidated records.
  function populateSports() {
    const sports = new Map();
    allClubs.forEach(club => {
      const key = sportKey(club);
      if (key && !sports.has(key)) sports.set(key, text(club.sport));
    });
    if (!sports.has(selectedSport)) selectedSport = '';
    sportTiles.replaceChildren();
    const choices = [...sports].sort((a,b) => a[1].localeCompare(b[1]));
    // Both controls use the same validated sports and case-insensitive keys.
    sportFilter.replaceChildren();
    for (const [key, label] of [['', 'All Sports'], ...choices]) {
      const option = element('option', label);
      option.value = key;
      sportFilter.append(option);
    }
    choices.push(['', 'All Sports']);
    for (const [key, label] of choices) {
      const button = element('button', null, 'sport-tile');
      button.type = 'button';
      button.dataset.sport = key;
      const symbol = element('span', key ? (Object.hasOwn(sportIcons, key) ? sportIcons[key] : '🏅') : '🏆', 'sport-tile-icon');
      symbol.setAttribute('aria-hidden', 'true');
      button.append(symbol, element('span', label, 'sport-tile-label'));
      button.addEventListener('click', () => selectSport(key));
      sportTiles.append(button);
    }
    updateSportSelection();
  }

  // One selection handler keeps tiles, sidebar and results in sync.
  function selectSport(key) {
    if (!ready || selectedSport === key) return;
    selectedSport = key;
    // Preserve postcode, radius and compatible filters; close stale club details.
    populateFilters(clubsForSport());
    panel?.classList.remove('open');
    updateSportSelection();
    applyFilterAndRender();
  }

  function updateSportSelection() {
    sportFilter.value = selectedSport;
    for (const button of sportTiles.children) {
      button.setAttribute('aria-pressed', String(button.dataset.sport === selectedSport));
    }
    const label = selectedSport ? text(clubsForSport()[0]?.sport) : '';
    searchHeading.textContent = label ? `Step 2. Find your local ${label.toLowerCase()} clubs` : 'Step 2. Find your local clubs';
    sportStatus.textContent = allClubs.length ? (label ? `Showing ${label} clubs.` : 'Showing all sports.') : 'No validated clubs are currently available.';
  }
  let ready = false;
  const status = document.getElementById("clubStatus");
  const retry = document.getElementById("retryClubs");
  const text = value => typeof value === "string" ? value.trim() : "";
  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (className) node.className = className;
    return node;
  }
  function safeUrl(value, local = false) {
    try {
      if (!text(value)) return null;
      const url = local ? new URL(value, document.baseURI) : new URL(value);
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
      if (local && url.origin !== window.location.origin && url.protocol !== "https:") return null;
      return url.href;
    } catch { return null; }
  }
  function logo(club, className) {
    const src = safeUrl(club.branding?.logo || club.logo, true);
    if (!src) return null;
    const img = element("img", null, className);
    img.alt = `${club.name} logo`;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove(), {once: true});
    img.src = src;
    return img;
  }
  function coordinates(club) {
    const a = club.location?.latitude, b = club.location?.longitude;
    if ([a,b].some(v => v == null || (typeof v !== "number" && typeof v !== "string") || String(v).trim() === "")) return null;
    const lat = Number(a), lng = Number(b);
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat,lng] : null;
  }
  // ===== POSTCODE SEARCH =====
  const postcodeForm = document.getElementById('postcodeForm');
  const postcodeInput = document.getElementById('postcode');
  const radiusInput = document.getElementById('radius');
  const postcodeStatus = document.getElementById('postcodeStatus');
  const postcodeSearch = document.getElementById('postcodeSearch');
  const clearLocation = document.getElementById('clearLocation');
  const distanceOption = sortSelect.querySelector('option[value="distance"]');
  let locationSearch = null;
  let lookupVersion = 0;
  let previousSort = 'league';
  function distanceMiles(a, b) {
    const rad = x => x * Math.PI / 180;
    const h = Math.sin(rad(b[0]-a[0])/2)**2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1]-a[1])/2)**2;
    return 3958.7613 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
  }
  function clubDistance(club) {
    const coords = coordinates(club);
    return locationSearch && coords ? distanceMiles(locationSearch.coords, coords) : Infinity;
  }
  function describeLocation() {
    postcodeStatus.textContent = `Searching within ${radiusInput.value} miles of ${locationSearch.postcode}.`;
  }
  postcodeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const code = postcodeInput.value.toUpperCase().replace(/\s+/g, '');
    const outward = /^(?:GIR|[A-Z]{1,2}[0-9][0-9A-Z]?)$/.test(code);
    const full = /^(?:GIR0AA|[A-Z]{1,2}[0-9][0-9A-Z]?[0-9][A-Z]{2})$/.test(code);
    if (!outward && !full) { postcodeStatus.textContent = 'Enter a valid UK postcode or outward code (e.g. CW5).'; return; }
    const version = ++lookupVersion;
    postcodeSearch.disabled = true;
    clearLocation.hidden = false;
    postcodeStatus.textContent = 'Looking up postcode…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`https://api.postcodes.io/${outward ? 'outcodes' : 'postcodes'}/${encodeURIComponent(code)}`, {signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
      if (response.status === 404) throw new Error('Postcode not found. Check it and try again.');
      if (!response.ok) throw new Error('Postcode lookup unavailable. Please try again.');
      const {result} = await response.json();
      if (!result || !Number.isFinite(result.latitude) || !Number.isFinite(result.longitude) || Math.abs(result.latitude)>90 || Math.abs(result.longitude)>180) throw new Error('Postcode location unavailable.');
      if (version !== lookupVersion) return;
      if (!locationSearch) previousSort = sortSelect.value;
      locationSearch = {coords: [result.latitude, result.longitude], postcode: result.postcode || result.outcode || code};
      distanceOption.disabled = false;
      sortSelect.value = 'distance';
      describeLocation();
      applyFilterAndRender();
    } catch (err) {
      if (version !== lookupVersion) return;
      postcodeStatus.textContent = (err.name === 'AbortError' || err instanceof TypeError ? 'Postcode lookup unavailable. Please try again.' : err.message) + (locationSearch ? ` Still showing results near ${locationSearch.postcode}.` : '');
    } finally {
      clearTimeout(timeout);
      if (version === lookupVersion) { postcodeSearch.disabled = false; clearLocation.hidden = !locationSearch; }
    }
  });
  radiusInput.addEventListener('change', () => { if (locationSearch) { describeLocation(); applyFilterAndRender(); } });
  clearLocation.addEventListener('click', () => {
    ++lookupVersion;
    locationSearch = null;
    postcodeInput.value = '';
    postcodeStatus.textContent = '';
    postcodeSearch.disabled = false;
    clearLocation.hidden = true;
    if (sortSelect.value === 'distance') sortSelect.value = previousSort;
    distanceOption.disabled = true;
    applyFilterAndRender();
    postcodeInput.focus();
  });
  let lastClubsFiltered = [];
  let currentPage = 1;
  const pageSize = 20;

  // ===== MAP =====
  let map;
  let markerLayer;
  // One palette for pins, clusters and legend. Unknown sports use grey.
  const sportColours = Object.freeze({
    football: '#2563eb', rugby: '#dc2626', 'rugby union': '#dc2626',
    cricket: '#16a34a', netball: '#9333ea', hockey: '#ea580c',
    basketball: '#ca8a04', volleyball: '#0891b2', 'rugby league': '#be185d',
    'ice hockey': '#475569', 'american football': '#78350f', lacrosse: '#0f766e'
  });
  const mixedColour = '#1b2864';
  const colourForSport = key => Object.hasOwn(sportColours, key) ? sportColours[key] : '#737373';
  const legend = document.getElementById('mapLegend');
  const legendItems = document.getElementById('mapLegendItems');
  const legendNote = document.getElementById('mapLegendNote');
  // Start collapsed on mobile; allow visitors to open or close it themselves.
  legend.open = !mobileFilters.matches;

  function sportPin(key) {
    // Only trusted palette values enter the SVG, never spreadsheet text.
    const colour = colourForSport(key);
    return L.divIcon({className: 'sport-map-pin', iconSize: [30, 40], iconAnchor: [15, 39],
      html: `<svg width="30" height="40" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 40 C13 33 2 23 2 16 A14 14 0 1 1 30 16 C30 23 19 33 16 40Z" fill="${colour}" stroke="white" stroke-width="1.5"/><circle cx="16" cy="15" r="4.5" fill="white"/></svg>`});
  }

  function clusterIcon(cluster) {
    const sports = new Set(cluster.getAllChildMarkers().map(marker => marker.options.sportKey));
    const colour = sports.size === 1 ? colourForSport(sports.values().next().value) : mixedColour;
    const count = cluster.getChildCount();
    return L.divIcon({className: 'sport-map-cluster', iconSize: [44, 44],
      html: `<span class="sport-cluster-disc" style="--cluster-colour:${colour}">${count}</span>`});
  }

  function updateMapLegend(mappedSports, total, mappedCount) {
    legendItems.replaceChildren();
    function addEntry(label, colour, cluster = false) {
      const item = element('li');
      const swatch = element('span', null, cluster ? 'legend-cluster' : 'legend-pin');
      swatch.style.setProperty('--legend-colour', colour);
      swatch.setAttribute('aria-hidden', 'true');
      item.append(swatch, element('span', label));
      legendItems.append(item);
    }
    [...mappedSports].sort((a,b) => a[1].localeCompare(b[1])).forEach(([key,label]) => addEntry(label, colourForSport(key)));
    if (mappedSports.size > 1 && typeof L.markerClusterGroup === 'function') {
      addEntry('Mixed sports cluster', mixedColour, true);
    }
    const missing = total - mappedCount;
    legendNote.textContent = !mappedCount ? 'No club locations to display.' : `${mappedCount} club${mappedCount === 1 ? '' : 's'} on the map.`;
    if (missing) legendNote.textContent += ` ${missing} matching club${missing === 1 ? ' has' : 's have'} no valid map location.`;
    legend.hidden = false;
  }

  function initMap() {
    const container = document.getElementById('mapContainer');
    if (!container) return;

    if (!map) {
      // 1. Create the map FIRST
      map = L.map('mapContainer').setView([54.5, -3], 6);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      // Group nearby club pins; rebuild clusters when filters change.
      // Fall back to individual pins if the external plugin fails to load.
      markerLayer = (typeof L.markerClusterGroup === 'function'
        ? L.markerClusterGroup({
            iconCreateFunction: clusterIcon,
            maxClusterRadius: 50,
            spiderfyOnMaxZoom: true,
            showCoverageOnHover: false,
            zoomToBoundsOnClick: true,
            removeOutsideVisibleBounds: true
          })
        : L.layerGroup()).addTo(map);

      // 2. THEN apply bounds
      const southWest = L.latLng(48.5, -12);
      const northEast = L.latLng(61, 4);
      const bounds = L.latLngBounds(southWest, northEast);

      map.setMaxBounds(bounds);
      map.setMinZoom(5);

      map.on('drag', function () {
        map.panInsideBounds(bounds, { animate: false });
      });

    }
  }


  function updateMapMarkers(clubs) {
    if (!map || !markerLayer) return;

    markerLayer.clearLayers();
    const bounds = [];
    const mappedSports = new Map();

    clubs.forEach(club => {
      const coords = coordinates(club);
      if (!coords) return;
      const [lat, lng] = coords;

      const key = sportKey(club);
      // Assign metadata before adding to the cluster layer.
      const marker = L.marker([lat, lng], {
        icon: sportPin(key), sportKey: key,
        title: `${club.name} — ${text(club.sport) || 'Other sport'}`,
        alt: `${club.name} — ${text(club.sport) || 'Other sport'}`
      }).addTo(markerLayer);
      if (!mappedSports.has(key)) mappedSports.set(key, text(club.sport) || 'Other sport');
      marker.clubId = club.id;

      marker.on('click', function () {
        const clickedClub = allClubs.find(c => c.id === this.clubId);
        if (!clickedClub) return;
        openClubPanel(clickedClub);
        // Keep close-up and spiderfied markers visible when opening a club.
        if (map.getZoom() < 13) map.setView([lat, lng], 13);
      });

      bounds.push([lat, lng]);
    });

    updateMapLegend(mappedSports, clubs.length, bounds.length);

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40] });
    } else if (locationSearch) {
      map.setView(locationSearch.coords, 9);
    } else {
      map.setView([54.5, -3], 6);
    }
  }

  // ===== FETCH DATA =====
  async function loadClubs() {
    ready = false;
    status.textContent = 'Loading clubs…';
    sportStatus.textContent = 'Loading sports…';
    sportFilter.disabled = true;
    sportFilter.replaceChildren(element('option', 'Loading sports…'));
    sportTiles.replaceChildren();
    retry.hidden = true;
    try {
      const res = await fetch('data/clubs.json', {cache: 'no-cache'});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || !data.length) throw new Error('Invalid or empty database');
      const ids = new Set();
      allClubs = data.map(c => {
        if (!c || !Number.isSafeInteger(c.id) || c.id < 1 || ids.has(c.id) || !text(c.name)) throw new Error('Invalid club record');
        ids.add(c.id);
        return {...c, name: text(c.name), league: text(c.league), age_group: text(c.age_group),
          location: {...c.location, county: text(c.location?.county), stadium: text(c.location?.stadium)},
          attributes: {...c.attributes, beginner_friendly: text(c.attributes?.beginner_friendly || c.beginner_friendly), youth_teams: text(c.attributes?.youth_teams || c.youth_teams), join_method: text(c.attributes?.join_method || c.join_method)}};
      });
      // Exclude unvalidated clubs before building filters, lists or map markers.
      // Missing, blank and No values are hidden by default.
      allClubs = allClubs.filter(club => text(club.validated).toLowerCase() === 'yes');
      populateSports();
      populateFilters(clubsForSport());
      try { initMap(); } catch (err) { console.error('Map unavailable', err); }
      ready = true;
      sportFilter.disabled = false;
      applyFilterAndRender();
    } catch (err) {
      ready = false;
      console.error('Error loading clubs.json', err);
      clubList.replaceChildren();
      document.getElementById('pagination')?.replaceChildren();
      status.textContent = 'Unable to load clubs. Please try again.';
      sportTiles.replaceChildren();
      sportStatus.textContent = 'Unable to load sports. Use Try again below.';
      sportFilter.disabled = true;
      sportFilter.replaceChildren(element('option', 'Sports unavailable'));
      retry.hidden = false;
    }
  }
  retry.addEventListener('click', loadClubs);

  // ===== FILTER POPULATION =====
  function populateFilters(clubs) {
    // Use the same league hierarchy as the club results.
    const leagues = [...new Set(
      sortByLeagueThenAlphabetical(clubs).map(c => c.league).filter(Boolean)
    )];
    const locations = [...new Set(clubs.map(c => c.location?.county).filter(Boolean))];
    const ageGroups = [...new Set(clubs.map(c => c.age_group).filter(Boolean))];
    const beginnerFriendly = [...new Set(clubs.map(c => c.attributes?.beginner_friendly || c.beginner_friendly).filter(Boolean))];
    const youthTeams = [...new Set(clubs.map(c => c.attributes?.youth_teams || c.youth_teams).filter(Boolean))];

    fillSelect(leagueFilter, leagues, 'All Leagues');
    fillSelect(locationFilter, locations, 'All Counties');
    fillSelect(ageGroupFilter, ageGroups, 'All Age Groups');
    fillSelect(beginnerFriendlyFilter, beginnerFriendly, 'All Options');
    fillSelect(youthFilter, youthTeams, 'All Options');
  }

  function fillSelect(selectEl, items, defaultLabel) {
    if (!selectEl) return;
    // Keep the current filter only if it is available for the new sport.
    const previous = selectEl.value;
    const first = element("option", defaultLabel);
    first.value = "";
    selectEl.replaceChildren(first);
    items.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = item;
      selectEl.appendChild(opt);
    });
    selectEl.value = items.includes(previous) ? previous : "";
  }

  // ===== SORTING =====

  // Missing or invalid tiers are placed last.
  function getClubTier(club) {
    const value = club.tier;
    if (typeof value !== 'number' && typeof value !== 'string') return Infinity;
    const tier = Number(value);
    return Number.isSafeInteger(tier) && tier >= 1 ? tier : Infinity;
  }

  // Group by sport, then tier, league and club name.
  function sortByLeagueThenAlphabetical(clubs) {
    return [...clubs].sort((a, b) => {
      const sportOrder = sportKey(a).localeCompare(sportKey(b));
      if (sportOrder !== 0) return sportOrder;

      const tierA = getClubTier(a);
      const tierB = getClubTier(b);
      if (tierA !== tierB) return tierA - tierB;

      const leagueOrder = text(a.league).localeCompare(text(b.league));
      if (leagueOrder !== 0) return leagueOrder;

      return a.name.localeCompare(b.name);
    });
  }

  function sortClubs(clubs, method) {
    switch (method) {
      case "distance":
        return [...clubs].sort((a,b) => clubDistance(a)-clubDistance(b) || a.name.localeCompare(b.name));
      case "alpha":
        return [...clubs].sort((a, b) => a.name.localeCompare(b.name));

      case "location":
        return [...clubs].sort((a, b) =>
          (a.location?.county || "").localeCompare(b.location?.county || "")
        );

      case "league":
      default:
        return sortByLeagueThenAlphabetical(clubs);
    }
  }


  function applyFilterAndRender() {
    if (!ready) return;
    const league = leagueFilter?.value || '';
    const location = locationFilter?.value || '';
    const ageGroup = ageGroupFilter?.value || '';
    const beginnerFriendly = beginnerFriendlyFilter?.value || '';
    const youth = youthFilter?.value || '';
    const searchValue = (searchInput?.value || '').trim().toLowerCase();
    const sortMethod = sortSelect?.value || "league";

    const filtered = clubsForSport().filter(club => {
      const matchesSearch =
        !searchValue ||
        club.name.toLowerCase().includes(searchValue) ||
        (club.location?.county || '').toLowerCase().includes(searchValue) ||
        (club.attributes?.beginner_friendly || '').toLowerCase().includes(searchValue) ||
        (club.attributes?.youth_teams || '').toLowerCase().includes(searchValue);

      const matchesLeague = !league || club.league === league;
      const matchesLocation = !location || (club.location?.county || '').toLowerCase().includes(location.toLowerCase());
      const matchesAgeGroup = !ageGroup || club.age_group === ageGroup;
      const matchesBeginnerFriendly =
        !beginnerFriendly ||
        (club.attributes?.beginner_friendly || '').toLowerCase() === beginnerFriendly.toLowerCase();
      const matchesYouth =
        !youth ||
        (club.attributes?.youth_teams || '').toLowerCase() === youth.toLowerCase();

      return (
        (!locationSearch || clubDistance(club) <= Number(radiusInput.value)) &&
        matchesSearch &&
        matchesLeague &&
        matchesLocation &&
        matchesAgeGroup &&
        matchesBeginnerFriendly &&
        matchesYouth
      );
    });

    const sorted = sortClubs(filtered, sortMethod);

    lastClubsFiltered = sorted;
    currentPage = 1;

    renderClubs(sorted);
    status.textContent = `${sorted.length} club${sorted.length === 1 ? "" : "s"} found.`;
    try { updateMapMarkers(sorted); } catch (err) { console.error("Map update failed", err); }
  }


  // ===== RENDER LIST & PAGINATION =====
  function renderClubs(clubs) {
    if (!clubList) return;

    const totalPages = Math.max(1, Math.ceil(clubs.length / pageSize));
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    const clubsToShow = clubs.slice(start, end);

    const fragment = document.createDocumentFragment();
    if (!clubsToShow.length) {
      fragment.append(element('li', 'No clubs found. Try changing your search or filters.', 'empty'));
    }
    for (const club of clubsToShow) {
      const li = element('li');
      li.dataset.id = club.id;
      const row = element('div', null, 'club-card-row');
      const img = logo(club, 'club-logo');
      if (img) row.append(img);
      const details = element('div', null, 'club-card-details');
      details.append(element('strong', club.name), element('br'), element('em', club.league || 'Not available'), element('br'), element('span', club.location.county), element('br'));
      if (locationSearch) details.append(element("div", `${clubDistance(club).toFixed(1)} miles away`, "club-distance"));
      const badges = element('div', null, 'club-badges');
      const badge = element('span', club.age_group || 'Not available', 'age-badge');
      badge.dataset.ageGroup = club.age_group;
      badges.append(badge);
      details.append(badges);
      row.append(details);
      li.append(row);
      fragment.append(li);
    }
    clubList.replaceChildren(fragment);
    renderPagination(totalPages);
  }

  function renderPagination(totalPages) {
    let pagination = document.getElementById('pagination');

    if (!pagination) {
      pagination = document.createElement('div');
      pagination.id = 'pagination';
      pagination.style.textAlign = 'center';
      pagination.style.margin = '20px 0';
      if (clubList && clubList.parentNode) {
        clubList.parentNode.appendChild(pagination);
      }
    }

    pagination.replaceChildren();
    if (totalPages <= 1) return;

    if (currentPage > 1) {
      const prev = document.createElement('button');
      prev.textContent = 'Prev';
      prev.onclick = () => {
        currentPage--;
        renderClubs(lastClubsFiltered);
      };
      pagination.appendChild(prev);
    }

    for (let i = 1; i <= totalPages; i++) {
      const btn = document.createElement('button');
      btn.textContent = i;
      if (i === currentPage) btn.disabled = true;
      btn.onclick = () => {
        currentPage = i;
        renderClubs(lastClubsFiltered);
      };
      pagination.appendChild(btn);
    }

    if (currentPage < totalPages) {
      const next = document.createElement('button');
      next.textContent = 'Next';
      next.onclick = () => {
        currentPage++;
        renderClubs(lastClubsFiltered);
      };
      pagination.appendChild(next);
    }
  }

  // ===== PANEL =====
  function openClubPanel(club) {
    if (!club || !panel || !panelBody) return;

    panelBody.replaceChildren(element('h2', club.name));
    const img = logo(club, 'panel-logo');
    if (img) panelBody.append(img);
    function field(label, value, className, key) {
      const p = element('p');
      p.append(element('strong', label + ': '));
      const span = element('span', text(value) || 'Not available', className);
      if (key) span.dataset[key] = text(value);
      p.append(span);
      panelBody.append(p);
    }
    function link(label, value, caption) {
      const p = element('p');
      p.append(element('strong', label + ': '));
      const href = safeUrl(value);
      if (href) {
        const a = element('a', caption);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        p.append(a);
      } else p.append('Not available');
      panelBody.append(p);
    }
    if (locationSearch && Number.isFinite(clubDistance(club))) field("Approximate distance", `${clubDistance(club).toFixed(1)} miles`);
    field('Sport', club.sport);
    field('League', club.league);
    field('Location', club.location?.county);
    // A home venue may be a stadium, sports hall, pitch or other facility.
    field('Home venue', club.location?.stadium);
    link('Website', club.contact?.website, club.name);
    link('Social media', club.contact?.social_link, 'Visit');
    field('Age Group', club.age_group, 'age-badge', 'ageGroup');
    field('Beginner friendly?', club.attributes?.beginner_friendly, 'beginner-badge', 'beginnerFriendly');
    field('Youth teams?', club.attributes?.youth_teams, 'youth-badge', 'youth');
    field('How to join', club.attributes?.join_method, 'join-method', 'joinMethod');

    panel.classList.add('open');
  }

  // ===== EVENT LISTENERS =====
  if (clubList && panel && panelBody) {
    clubList.addEventListener('click', event => {
      const li = event.target.closest('li');
      if (!li) return;

      const id = Number(li.dataset.id);
      const club = allClubs.find(c => c.id === id);
      if (!club) return;

      openClubPanel(club);

      const coords = coordinates(club);
      if (map && coords) map.setView(coords, 13);
    });
  }

  if (panelClose && panel) {
    panelClose.addEventListener('click', () => {
      panel.classList.remove('open');
    });
  }

  if (filterBtn) {
    filterBtn.addEventListener('click', e => {
      e.preventDefault();
      applyFilterAndRender();
      if (mobileFilters.matches) {
        filtersExpanded = false;
        syncFilterLayout();
        filterToggle.focus();
      }
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', e => {
      e.preventDefault();
      applyFilterAndRender();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      applyFilterAndRender();
    });
  }

  sportFilter.addEventListener('change', () => selectSport(sportFilter.value));
  if (leagueFilter) leagueFilter.addEventListener('change', applyFilterAndRender);
  if (locationFilter) locationFilter.addEventListener('change', applyFilterAndRender);
  if (ageGroupFilter) ageGroupFilter.addEventListener('change', applyFilterAndRender);
  if (beginnerFriendlyFilter) beginnerFriendlyFilter.addEventListener('change', applyFilterAndRender);
  if (youthFilter) youthFilter.addEventListener('change', applyFilterAndRender);
  loadClubs();
});
