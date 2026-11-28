let state = {
    activeView: 'auth',
    isLoggedIn: false,
    userRole: 'buyer',
    cartCount: 0,
    isMenuOpen: false,
    currentLocation: null,
};
let alertTimer = null;
let allProductCatList = []
let allProducts = [];
let userCart = [];
let collectionCenterMap = null;
let collectionCenterRoute = null;

const pageContent = document.getElementById('pageContent');
const nav = document.getElementById('mainNav');
const cartCountLabel = document.getElementById('cartCountLabel');
const authAction = document.getElementById('authAction');


function showBuyerNav() {
    document.querySelectorAll('[data-buyer-nav="true"]').forEach(btn => {
        btn.style.display = 'block';
    });

    document.querySelectorAll('[data-farmer-nav="true"]').forEach(btn => {
        btn.style.display = 'none';
    });
}
function showFarmerNav() {
    document.querySelectorAll('[data-farmer-nav="true"]').forEach(btn => {
        btn.style.display = 'block';
    });

    document.querySelectorAll('[data-buyer-nav="true"]').forEach(btn => {
        btn.style.display = 'none';
    });
}


function updateHeader() {
    const buyerButtons = document.querySelectorAll('[data-buyer-nav="true"]');
    const farmerButtons = document.querySelectorAll('[data-farmer-nav="true"]');

    buyerButtons.forEach((button) => {
        button.style.display = state.userRole === 'farmer' ? 'none' : 'inline-flex';
    });

    farmerButtons.forEach((button) => {
        button.style.display = state.userRole === 'farmer' ? 'inline-flex' : 'none';
    });

    cartCountLabel.textContent = state.cartCount;
    // nav.classList.toggle('open', state.isMenuOpen && state.isLoggedIn);
}

function renderView(view, callback) {
    if (view) {
        state.activeView = view;
    }
    setActiveNav(state.activeView);

    const footer = document.querySelector(".site-footer");
    const viewMap = {
        home: 'module/buyer/home.html',
        products: 'module/buyer/products.html',
        cart: 'module/buyer/cart.html',
        orders: 'module/buyer/orders.html',
        confirm_order: 'module/buyer/confirm-order.html',
        farmer: 'module/farmer/farmer.html',
        farmer_dashboard: 'module/farmer/farmer_dashboard.html',
        farmer_sell: 'module/farmer/farmer_sell.html',
        auth: 'module/auth/auth.html',
        about: 'module/common/aboutus.html',
        privacy: 'module/common/privacy.html',
    };
    const pageToLoad = viewMap[state.activeView] || viewMap.home;

    fetch(pageToLoad)
        .then((response) => {
            if (!response.ok) {
                throw new Error(`Failed to load ${pageToLoad}`);
            }

            return response.text();
        })
        .then((html) => {
            pageContent.innerHTML = html;
            clearCollectionCenterMap();
            if (callback) {
                callback();
            }
            if (state.activeView === "auth") {
                document.querySelector('.site-footer').style.display = 'none';


                document.querySelectorAll('[data-buyer-nav="true"], [data-farmer-nav="true"] , #authAction')
                    .forEach(btn => {
                        btn.style.display = 'none';
                    });

                const storedUser = JSON.parse(
                    localStorage.getItem('currentUser')
                );

                if (storedUser?.user && storedUser?.userData) {
                    state.isLoggedIn = true;
                    state.userRole = storedUser.userData.role;
                    state.activeView = storedUser.activeView || (state.userRole === 'farmer' ? 'farmer_dashboard' : 'home');
                    renderView(state.activeView);
                } else {
                    loadScript("js/auth.js", () => {
                        init();
                        if (footer != null) {
                            footer.style.display = 'none';
                        }
                    });
                }

            } else {

                if (state.userRole === 'farmer') {
                    showFarmerNav();
                } else {
                    showBuyerNav();
                }
                document.querySelector(".site-footer")?.style.setProperty("display", "block");
                document.querySelector("#authAction")?.style.setProperty("display", "block");
                document.querySelector("#farmerRegisterBtn")?.style.setProperty("display", "none");
                if (state.activeView === 'farmer_dashboard') {
                    renderFarmerDashboard();
                }
                if (state.activeView === 'farmer_sell') {
                    state.currentLocation = null;
                    document.getElementById("price")?.addEventListener("input", updatePriceComparison);
                    document.getElementById("unit")?.addEventListener("change", updatePriceComparison);
                    updatePriceComparison();

                    const priceCarouselElement = document.getElementById("priceComparisonCarousel");
                    const PriceCarousel = window.bootstrap?.Carousel;
                    if (priceCarouselElement && PriceCarousel) {
                        PriceCarousel.getOrCreateInstance(priceCarouselElement, {
                            interval: 5000,
                            pause: "hover"
                        }).cycle();
                    }

                    Promise.all([
                        getMandiLocations(),
                        getProductPrice()
                    ]).then(([locations, priceObj]) => {

                        const locationSelect = document.getElementById("farmer_city");
                        const blockSelect = document.getElementById("block_location");
                        const subLocationSelect = document.getElementById("mandi_location");
                        const categorySelect = document.getElementById("category");

                        // =========================
                        // Product Categories
                        // =========================

                        if (priceObj?.length) {
                            // Avoid nested array
                            allProductCatList.push(...priceObj);

                            categorySelect.innerHTML = priceObj
                                .flatMap(item =>
                                    Object.keys(item).filter(key => key !== "id")
                                )
                                .map(category =>
                                    `<option value="${category}">${category}</option>`
                                )
                                .join("");
                        } else {
                            categorySelect.innerHTML =
                                `<option value="">No categories available</option>`;
                        }

                        // =========================
                        // Farmer Cities
                        // =========================

                        if (locations?.length) {
                            locationSelect.innerHTML = `<option value="">Select City</option>` + locations
                                .map(loc =>
                                    `<option value="${loc.id}">${loc.name}</option>`
                                )
                                .join("");
                            locationSelect.disabled = !state.currentLocation;
                            blockSelect.innerHTML = `<option value="">Select Block</option>`;
                            blockSelect.disabled = true;
                            subLocationSelect.innerHTML =
                                `<div class="small text-muted">Select a city and block to see collection centers.</div>`;

                        } else {

                            locationSelect.innerHTML =
                                `<option value="">No locations available</option>`;
                            locationSelect.disabled = true;

                            blockSelect.innerHTML =
                                `<option value="">No blocks available</option>`;
                            blockSelect.disabled = true;

                            subLocationSelect.innerHTML =
                                `<option value="">No sub-locations available</option>`;
                        }

                    }).catch((error) => {

                        console.error("Error loading data:", error);

                    });

                }
                if (state.activeView === 'products') {
                    renderAllProducts();
                }
                if (state.activeView === 'cart') {
                    renderMyCart();
                }
                if (state.activeView === 'home') {
                    getUserCart().then((cart) => {
                        state.cartCount = cart?.length || 0;
                        updateHeader();
                    })
                }
                if (state.activeView === 'orders') {
                    renderOrders();
                }

            }
        })
        .catch(() => {
            pageContent.innerHTML = `
                <section class="content-card">
                    <h2>Page unavailable</h2>
                    <p>The selected section could not be loaded. Please try again.</p>
                </section>
            `;
        });
}

// subLocationSelect.addEventListener('change', (e) => {

//   if (e.target.classList.contains('village-radio')) {

//     const villageName = e.target.value;
//     const distance = e.target.dataset.distance;

//     console.log('Village:', villageName);
//     console.log('Distance:', distance);

//   }

// });

function setActiveNav(view) {
    document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
}

function renderCollectionCenterCards(collectionCenters) {
    const subLocationContainer = document.getElementById("mandi_location");
    const isSingleCenter = collectionCenters && typeof collectionCenters === "object"
        && ("geo_location" in collectionCenters || "name" in collectionCenters || "distance" in collectionCenters);
    const centers = Array.isArray(collectionCenters)
        ? collectionCenters
        : isSingleCenter
            ? [collectionCenters]
            : Object.entries(collectionCenters || {}).map(([name, center]) => ({
                ...center,
                name: center?.name || name
            }));
    const orderedCenters = centers
        .map((center, index) => {
            const coordinates = getGeoCoordinates(center?.geo_location);
            return {
                center,
                index,
                coordinates,
                distanceFromUser: coordinates && state.currentLocation
                    ? getDistanceInKilometers(state.currentLocation, coordinates)
                    : null
            };
        })
        .sort((first, second) => {
            if (first.distanceFromUser === null) {
                return second.distanceFromUser === null ? first.index - second.index : 1;
            }
            if (second.distanceFromUser === null) {
                return -1;
            }
            return first.distanceFromUser - second.distanceFromUser;
        });

    subLocationContainer.innerHTML = `
        <div id="collectionCenterCards" class="collection-center-list">
            ${orderedCenters.map(({ center, coordinates, distanceFromUser }, index) => {
        const name = center?.name || "Collection Center";
        const distance = distanceFromUser !== null
            ? formatDistance(distanceFromUser)
            : center?.distance
                ? `Approx. ${center.distance}`
                : "Distance unavailable";
        const latitude = coordinates?.latitude ?? "";
        const longitude = coordinates?.longitude ?? "";
        const coordinateLabel = coordinates
            ? `Lat ${latitude.toFixed(6)}, Lon ${longitude.toFixed(6)}`
            : "";

        return `
                    <label class="card collection-center-card border-success-subtle rounded-3 shadow-sm cursor-pointer${index >= 5 ? " d-none collection-center-extra" : ""}">
                        <div class="card-body p-2 d-flex align-items-start gap-2">
                            <input type="radio"
                                name="selectedCollectionCenter"
                                class="form-check-input mt-1"
                                value="${name}"
                                onchange="selectCollectionCenter(this)"
                                data-distance="${distance}"
                                data-latitude="${latitude}"
                                data-longitude="${longitude}"
                                ${index === 0 ? "checked" : ""}
                                required>
                            <div class="small lh-sm">
                                <div class="fw-semibold text-dark">${name}</div>
                                <div class="text-secondary mt-1">
                                    <i class="bi bi-signpost-2 me-1"></i>${distance}
                                </div>
                                ${coordinates ? `<div class="text-secondary">
                                    <i class="bi bi-geo-alt me-1"></i>${coordinateLabel}
                                </div>` : ""}
                            </div>
                        </div>
                    </label>
                `;
    }).join("")}
            ${orderedCenters.length > 5 ? `
                <button class="collection-center-more-card rounded-3"
                    type="button"
                    aria-expanded="false"
                    onclick="toggleCollectionCenterCards(this)">
                    <i class="bi bi-three-dots fs-3" aria-hidden="true"></i>
                    <span class="collection-center-more-label">Show ${orderedCenters.length - 5} more</span>
                </button>
            ` : ""}
        </div>
    `;
    renderCollectionCenterMap(orderedCenters);
    const selectedCenter = subLocationContainer.querySelector(
        'input[name="selectedCollectionCenter"]:checked'
    );
    if (selectedCenter) {
        selectCollectionCenter(selectedCenter);
    }
}

function clearCollectionCenterMap() {
    if (collectionCenterMap) {
        collectionCenterMap.remove();
        collectionCenterMap = null;
    }
    collectionCenterRoute = null;

    const mapElement = document.getElementById("collectionCenterMap");
    const messageElement = document.getElementById("collectionCenterMapMessage");
    const routeMessageElement = document.getElementById("collectionCenterRouteMessage");
    if (mapElement) {
        mapElement.innerHTML = "";
        mapElement.hidden = true;
    }
    if (messageElement) {
        messageElement.textContent = "";
        messageElement.hidden = true;
    }
    if (routeMessageElement) {
        routeMessageElement.textContent = "";
        routeMessageElement.hidden = true;
    }
}

function selectCollectionCenter(input) {
    const routeMessageElement = document.getElementById("collectionCenterRouteMessage");
    if (!collectionCenterMap || !window.L || !routeMessageElement) {
        return;
    }

    if (collectionCenterRoute) {
        collectionCenterMap.removeLayer(collectionCenterRoute);
        collectionCenterRoute = null;
    }

    const centerCoordinates = getGeoCoordinates([
        input.dataset.latitude,
        input.dataset.longitude
    ]);
    if (!state.currentLocation || !centerCoordinates) {
        routeMessageElement.textContent =
            "A path cannot be drawn because the selected center coordinates are unavailable.";
        routeMessageElement.hidden = false;
        return;
    }

    collectionCenterRoute = window.L.polyline([
        [state.currentLocation.latitude, state.currentLocation.longitude],
        [centerCoordinates.latitude, centerCoordinates.longitude]
    ], {
        color: "#0d6efd",
        weight: 4,
        opacity: 0.85
    }).addTo(collectionCenterMap);

    collectionCenterMap.fitBounds(collectionCenterRoute.getBounds().pad(0.15), {
        maxZoom: 13
    });
    routeMessageElement.textContent =
        `Straight-line path to ${input.value} is shown.`;
    routeMessageElement.hidden = false;
}

function renderCollectionCenterMap(orderedCenters, centersLoaded = true, statusMessage = "") {
    clearCollectionCenterMap();
    const mapElement = document.getElementById("collectionCenterMap");
    const messageElement = document.getElementById("collectionCenterMapMessage");
    if (!mapElement || !messageElement) {
        return;
    }

    const locatedCenters = orderedCenters.filter(({ coordinates }) => coordinates);
    const userLocation = state.currentLocation;
    const hasUserLocation = userLocation
        && Number.isFinite(userLocation.latitude)
        && Number.isFinite(userLocation.longitude);
    if (!locatedCenters.length && !hasUserLocation) {
        messageElement.textContent = "No collection center coordinates are available to show on the map.";
        messageElement.hidden = false;
        return;
    }

    const leaflet = window.L;
    if (!leaflet) {
        messageElement.textContent = "The map could not be loaded. Check your connection and try again.";
        messageElement.hidden = false;
        console.error("Leaflet failed to load; collection center map is unavailable.");
        return;
    }

    mapElement.hidden = false;
    collectionCenterMap = leaflet.map(mapElement);
    leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(collectionCenterMap);

    const markers = [];
    if (hasUserLocation) {
        const userMarker = leaflet.circleMarker(
            [userLocation.latitude, userLocation.longitude],
            {
                radius: 8,
                color: "#ffffff",
                weight: 2,
                fillColor: "#0d6efd",
                fillOpacity: 1
            }
        ).addTo(collectionCenterMap);
        const popup = document.createElement("div");
        popup.textContent = "Your current location";
        userMarker.bindPopup(popup);
        markers.push(userMarker);
    }

    locatedCenters.forEach(({ center, coordinates, distanceFromUser }) => {
        const marker = leaflet.marker([coordinates.latitude, coordinates.longitude])
            .addTo(collectionCenterMap);
        const popup = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = center?.name || "Collection Center";
        popup.appendChild(title);

        const distanceText = distanceFromUser !== null
            ? formatDistance(distanceFromUser)
            : center?.distance
                ? `Approx. ${center.distance}`
                : "Distance unavailable";
        const distance = document.createElement("div");
        distance.textContent = `Distance: ${distanceText}`;
        popup.appendChild(distance);
        marker.bindPopup(popup);
        markers.push(marker);
    });

    if (markers.length === 1) {
        const onlyPoint = hasUserLocation
            ? userLocation
            : locatedCenters[0].coordinates;
        collectionCenterMap.setView(
            [onlyPoint.latitude, onlyPoint.longitude],
            13
        );
    } else {
        collectionCenterMap.fitBounds(leaflet.featureGroup(markers).getBounds().pad(0.1), {
            maxZoom: 13
        });
    }

    const missingCoordinates = orderedCenters.length - locatedCenters.length;
    const pinnedSummary = locatedCenters.length === 1
        ? "1 collection center is pinned."
        : `${locatedCenters.length} collection centers are pinned.`;
    const missingSummary = missingCoordinates
        ? ` ${missingCoordinates} center${missingCoordinates === 1 ? "" : "s"} lack coordinates.`
        : "";
    const userLocationSummary = hasUserLocation
        ? "Blue dot shows your current location. "
        : "";
    messageElement.textContent = !centersLoaded && statusMessage
        ? `${userLocationSummary}${statusMessage}`
        : locatedCenters.length
            ? `${userLocationSummary}${pinnedSummary}${missingSummary}`
            : `${userLocationSummary}No collection center coordinates are available to pin.`;
    messageElement.hidden = false;

    requestAnimationFrame(() => collectionCenterMap?.invalidateSize());
}

function toggleCollectionCenterCards(button) {
    const expanded = button.getAttribute("aria-expanded") !== "true";
    document.querySelectorAll("#mandi_location .collection-center-extra")
        .forEach(card => card.classList.toggle("d-none", !expanded));
    button.setAttribute("aria-expanded", String(expanded));
    button.querySelector(".collection-center-more-label").textContent =
        expanded ? "Show fewer" : `Show ${document.querySelectorAll("#mandi_location .collection-center-extra").length} more`;
}

function getGeoCoordinates(geoLocation) {
    const latitudeValue = Array.isArray(geoLocation)
        ? geoLocation[0]
        : geoLocation?.latitude ?? geoLocation?._lat;
    const longitudeValue = Array.isArray(geoLocation)
        ? geoLocation[1]
        : geoLocation?.longitude ?? geoLocation?._long;

    if (latitudeValue === undefined || latitudeValue === null || latitudeValue === ""
        || longitudeValue === undefined || longitudeValue === null || longitudeValue === "") {
        return null;
    }

    const latitude = Number(latitudeValue);
    const longitude = Number(longitudeValue);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
        || (latitude === 0 && longitude === 0)) {
        return null;
    }

    return { latitude, longitude };
}

function getDistanceInKilometers(origin, destination) {
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const latitudeDifference = toRadians(destination.latitude - origin.latitude);
    const longitudeDifference = toRadians(destination.longitude - origin.longitude);
    const haversine = Math.sin(latitudeDifference / 2) ** 2
        + Math.cos(toRadians(origin.latitude))
        * Math.cos(toRadians(destination.latitude))
        * Math.sin(longitudeDifference / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function formatDistance(distanceInKilometers) {
    return distanceInKilometers < 1
        ? `${Math.round(distanceInKilometers * 1000)} m`
        : `${distanceInKilometers.toFixed(1)} km`;
}

//lipu
async function loadSubLocations(block) {
    const subLocationSelect = document.getElementById("mandi_location");
    if (state.currentLocation) {
        renderCollectionCenterMap([], false, "Loading collection centers...");
    } else {
        clearCollectionCenterMap();
    }

    if (!state.currentLocation) {
        subLocationSelect.innerHTML =
            `<div class="small text-muted">Use your current location first.</div>`;
        return;
    }

    try {
        const subLocations = await getSubMandiLocations(block);
        if (!state.currentLocation || document.getElementById("block_location")?.value !== block) {
            return;
        }

        if (subLocations?.collection_center) {
            renderCollectionCenterCards(subLocations.collection_center);
        } else {
            subLocationSelect.innerHTML =
                `<div class="alert alert-warning py-2 px-3 mb-0 small">No sub-locations available</div>`;
            renderCollectionCenterMap([]);
        }
    } catch (err) {
        console.error(err);
        subLocationSelect.innerHTML =
            `<option value="">No sub-locations available</option>`;
    }
}
async function onCityChange(select) {
    const blockSelect = document.getElementById("block_location");
    const subLocationSelect = document.getElementById("mandi_location");
    const selectedCity = select.value;

    if (state.currentLocation) {
        renderCollectionCenterMap([], false, "Select a block to see collection center pins.");
    } else {
        clearCollectionCenterMap();
    }
    blockSelect.innerHTML = `<option value="">Select Block</option>`;
    blockSelect.disabled = true;
    subLocationSelect.innerHTML =
        `<div class="small text-muted">Select a block to see collection centers.</div>`;

    if (!state.currentLocation) {
        select.value = "";
        return;
    }
    if (!selectedCity) {
        return;
    }

    const location = await getMandiLocationById(selectedCity);
    if (select.value !== selectedCity) {
        return;
    }

    if (location?.Rural_block?.length) {
        blockSelect.innerHTML = `<option value="">Select Block</option>` + location.Rural_block
            .map(block => `<option value="${block}">${block}</option>`)
            .join("");
        blockSelect.disabled = false;
    } else {
        blockSelect.innerHTML = `<option value="">No blocks available</option>`;
        subLocationSelect.innerHTML =
            `<div class="small text-muted">No blocks available for this city.</div>`;
    }
}

async function onBlockChange(select) {
    if (!select.value) {
        if (state.currentLocation) {
            renderCollectionCenterMap([], false, "Select a block to see collection center pins.");
        } else {
            clearCollectionCenterMap();
        }
        document.getElementById("mandi_location").innerHTML =
            `<div class="small text-muted">Select a block to see collection centers.</div>`;
        return;
    }
    await loadSubLocations(select.value);
}
function footerFnCall(page) {
    if (page == 'about') {
        renderView('about', () => {
        });
    }
    if (page == 'privacy') {
        renderView('privacy', () => {
        });
    }
}
function loadScript(src, callback) {
    if (document.querySelector(`script[src="${src}"]`)) {
        callback?.();
        return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.onload = callback;
    document.body.appendChild(script);
}

function setView(view) {
    state.activeView = view;

    if (view === 'farmer') {
        state.userRole = 'farmer';
    } else if (['home', 'products', 'cart', 'orders'].includes(view)) {
        state.userRole = 'buyer';
    }

    renderView();
    updateHeader();
}

function userAuthManage() {
    if (state.isLoggedIn) {
        state.isLoggedIn = false;
        state.userRole = 'guest';
        state.activeView = 'auth';
        logout().then(() => {
            document.querySelector('.site-footer').style.display = 'none';
            document.querySelector("#farmerRegisterBtn")?.style.setProperty("display", "block");
        }).catch((error) => {
            showAlert('Logout failed. Please try again.', 'error', 2000);
        });
    } else {
        state.isLoggedIn = true;
        state.userRole = 'buyer';
        state.activeView = 'home';
    }

    renderView();
    updateHeader();
}


function showAlert(message, type = "error", duration = 2500) {

    const modalElement = document.getElementById("alertModal");
    const title = document.getElementById("alertModalTitle");
    const messageElement = document.getElementById("alertModalMessage");
    const icon = document.getElementById("alertModalIcon");

    if (!modalElement || !title || !messageElement || !icon) {
        return;
    }

    clearTimeout(alertTimer);

    // Reset
    title.className = "modal-title";
    icon.className = "mb-3";

    if (type === "error") {

        title.textContent = "Error";
        title.classList.add("text-danger");

        icon.innerHTML = `
            <i class="bi bi-x-circle-fill text-danger"
               style="font-size: 55px;"></i>
        `;

    } else if (type === "success") {

        title.textContent = "Success";
        title.classList.add("text-success");

        icon.innerHTML = `
            <i class="bi bi-check-circle-fill text-success"
               style="font-size: 55px;"></i>
        `;

    } else if (type === "warning") {

        title.textContent = "Warning";
        title.classList.add("text-warning");

        icon.innerHTML = `
            <i class="bi bi-exclamation-triangle-fill text-warning"
               style="font-size: 55px;"></i>
        `;

    } else {

        title.textContent = "Alert";

        icon.innerHTML = `
            <i class="bi bi-info-circle-fill text-primary"
               style="font-size: 55px;"></i>
        `;
    }

    messageElement.textContent = message;

    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

    modal.show();

    alertTimer = setTimeout(() => {
        modal.hide();
    }, duration);
}
function showLoader(message = "Please wait...") {
    const loader = document.getElementById("globalLoader");
    const loaderMessage = document.getElementById("loaderMessage");

    if (!loader) return;

    if (loaderMessage) {
        loaderMessage.textContent = message;
    }

    loader.classList.remove("d-none");
}

function hideLoader() {
    const loader = document.getElementById("globalLoader");

    if (!loader) return;

    loader.classList.add("d-none");
}

document.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', (event) => {
        if (button.tagName === 'A') {
            event.preventDefault();
        }

        setView(button.dataset.view);
    });
});
authAction.addEventListener('click', userAuthManage);

renderView();
updateHeader();

// farmer dashboard specific code

function getCurrentLocation() {
    const locationInput = document.getElementById("location");
    const locationButton = document.getElementById("getLocationButton");
    const coordinatesDisplay = document.getElementById("locationCoordinates");
    const citySelect = document.getElementById("farmer_city");
    const blockSelect = document.getElementById("block_location");
    const subLocationSelect = document.getElementById("mandi_location");

    if (!locationInput || !locationButton) {
        return;
    }

    state.currentLocation = null;
    clearCollectionCenterMap();
    locationInput.value = "";
    if (citySelect) {
        citySelect.disabled = true;
        citySelect.value = "";
    }
    if (blockSelect) {
        blockSelect.disabled = true;
        blockSelect.innerHTML = `<option value="">Select Block</option>`;
    }
    if (subLocationSelect) {
        subLocationSelect.innerHTML =
            `<div class="small text-muted">Use your current location first.</div>`;
    }

    if (!navigator.geolocation) {
        if (coordinatesDisplay) {
            coordinatesDisplay.textContent = "Location unavailable";
        }
        alert("Geolocation is not supported by this browser.");
        return;
    }

    const originalButtonContent = locationButton.innerHTML;
    locationButton.disabled = true;
    locationButton.innerHTML = '<span class="spinner-border spinner-border-sm" aria-hidden="true"></span>';
    if (coordinatesDisplay) {
        coordinatesDisplay.textContent = "Getting current location...";
    }

    navigator.geolocation.getCurrentPosition(
        (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            state.currentLocation = { latitude, longitude };
            renderCollectionCenterMap([], false, "Select a city and block to see collection center pins.");
            locationInput.value = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            if (coordinatesDisplay) {
                coordinatesDisplay.innerHTML =
                    '<i class="bi bi-crosshair me-1"></i>' +
                    '<span class="fw-semibold">Latitude:</span> ' + latitude.toFixed(6) +
                    '&nbsp;&nbsp;<span class="fw-semibold">Longitude:</span> ' + longitude.toFixed(6);
            }
            if (citySelect && citySelect.options.length > 1) {
                citySelect.disabled = false;
            }
            locationButton.disabled = false;
            locationButton.innerHTML = originalButtonContent;
        },
        (error) => {
            let message = "Unable to get your current location.";

            if (error.code === 1) {
                message = "Location permission was denied. Please allow location access and try again.";
            } else if (error.code === 2) {
                message = "Your current location is unavailable.";
            } else if (error.code === 3) {
                message = "Getting your location timed out. Please try again.";
            }

            alert(message);
            if (coordinatesDisplay) {
                coordinatesDisplay.textContent = "Location unavailable";
            }
            locationButton.disabled = false;
            locationButton.innerHTML = originalButtonContent;
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000
        }
    );
}

async function addProduct() {
    const product = {
        name: document.getElementById("productName").value,
        category: document.getElementById("category").value,
        price: document.getElementById("price").value,
        quantity: document.getElementById("quantity").value,
        unit: document.getElementById("unit").value,
        description: document.getElementById("description").value,
        harvestDate: document.getElementById("harvestDate").value,
        location: document.getElementById("location").value,
        // image: document.getElementById("image").files?.[0]?.name || "",
        farmer_city: document.getElementById("farmer_city").value,
        block_location: document.getElementById("block_location").value,
        mandi_location: document.querySelector('input[name="selectedCollectionCenter"]:checked')?.value
            || document.querySelector('input[name="selectedVillage"]:checked')?.value
            || ""
    };

    const fieldNames = {
        name: "Product Name",
        category: "Category",
        price: "Price",
        quantity: "Quantity",
        unit: "Unit",
        description: "Description",
        harvestDate: "Harvest Date",
        location: "Farm Location",
        // image: "Product Image",
        farmer_city: "City",
        block_location: "Block Location",
        mandi_location: "Mandi Location"
    };

    const missingFields = Object.entries(product)
        .filter(([key, value]) => !value)
        .map(([key]) => fieldNames[key]);

    if (missingFields.length) {
        showAlert(
            `Please fill: ${missingFields.join(", ")}`,
            "error"
        );
        return;
    }

    showLoader();
    try {
        const productId = await window.addProductToFirestore(product);
        showAlert('Product added successfully', 'success', 2500);
        if (state.activeView === 'farmer_dashboard') {
            renderFarmerDashboard();
        }
    } catch (error) {
        showAlert(error.message || 'Could not add product. Please try again.', 'error', 2000);
    } finally {
        hideLoader();
    }
}

async function renderFarmerDashboard2() {
    const productsContainer = document.getElementById('farmerProducts');
    const totalRevenueEl = document.getElementById('totalRevenue');
    const monthlyRevenueEl = document.getElementById('monthlyRevenue');
    const yearlyRevenueEl = document.getElementById('yearlyRevenue');

    if (!productsContainer || !totalRevenueEl || !monthlyRevenueEl || !yearlyRevenueEl) {
        return;
    }

    showLoader();

    try {
        const products = await window.getFarmerProducts();
        const revenue = await window.getFarmerRevenueSummary();
        const reviews = await getFarmerProductReviews();

        console.log(reviews);
        //show review in this id id="buyerReview"  use bootstrap design 
        //call all api parrllally


        if (products.length === 0) {
            productsContainer.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-box-seam fs-1 text-muted"></i>
                    <p class="mt-2 text-muted">No products added yet.</p>
                </div>
            `;
        } else {
            productsContainer.innerHTML = products.map((product) => `
                <div class="farmer-product-card">

                    <div class="product-actions">
                        <button
                            type="button"
                            class="edit-product-btn"
                            onclick="editProduct('${product.id}')"
                            title="Edit product">
                            <i class="bi bi-pencil-square"></i>
                        </button>

                        <button
                            type="button"
                            class="delete-product-btn"
                            onclick="deleteProduct('${product.id}')"
                            title="Delete product">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </div>

                    <div class="product-icon">
                        <i class="bi bi-basket2"></i>
                    </div>

                    <h6 class="product-name" title="${product.name}">
                        ${product.name}
                    </h6>

                    <div class="product-info">
                        <div>
                            <i class="bi bi-tags"></i>
                            <span>${product.category || 'N/A'}</span>
                        </div>

                        <div>
                            <i class="bi bi-currency-rupee"></i>
                            <span>₹${product.price}</span>
                        </div>

                        <div>
                            <i class="bi bi-box"></i>
                            <span>${product.quantity} ${product.unit || ''}</span>
                        </div>

                        <div>
                            <i class="bi bi-geo-alt"></i>
                            <span title="${product.location || 'N/A'}">
                                ${product.location || 'N/A'}
                            </span>
                        </div>

                        <div>
                            <i class="bi bi-calendar-event"></i>
                            <span>${product.harvestDate || 'N/A'}</span>
                        </div>
                    </div>

                    ${product.description ? `
                        <p class="product-description" title="${product.description}">
                            ${product.description}
                        </p>
                    ` : ''}
                </div>
            `).join('');
        }

        totalRevenueEl.textContent = `₹${revenue.totalRevenue.toFixed(2)}`;

        monthlyRevenueEl.innerHTML = revenue.monthly.length > 0
            ? revenue.monthly.map(item =>
                `<li>${item.month}: ₹${item.total.toFixed(2)}</li>`
            ).join('')
            : '<li>No monthly revenue yet.</li>';

        yearlyRevenueEl.innerHTML = revenue.yearly.length > 0
            ? revenue.yearly.map(item =>
                `<li>${item.year}: ₹${item.total.toFixed(2)}</li>`
            ).join('')
            : '<li>No yearly revenue yet.</li>';

    } catch (error) {
        console.error('Failed to load farmer dashboard data:', error);

        productsContainer.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-exclamation-circle fs-1 text-danger"></i>
                <p class="mt-2 text-danger">Unable to load products at this time.</p>
            </div>
        `;

        totalRevenueEl.textContent = '₹0';
        monthlyRevenueEl.innerHTML = '<li>Unable to load data.</li>';
        yearlyRevenueEl.innerHTML = '<li>Unable to load data.</li>';
    } finally {
        hideLoader();
    }
}
async function renderFarmerDashboard() {
    const productsContainer = document.getElementById('farmerProducts');
    const totalRevenueEl = document.getElementById('totalRevenue');
    const monthlyRevenueEl = document.getElementById('monthlyRevenue');
    const yearlyRevenueEl = document.getElementById('yearlyRevenue');
    const buyerReviewEl = document.getElementById('buyerReview');

    if (!productsContainer || !totalRevenueEl || !monthlyRevenueEl || !yearlyRevenueEl) {
        return;
    }

    showLoader();

    try {
        // Call all APIs in parallel
        const [products, revenue, reviews] = await Promise.all([
            window.getFarmerProducts(),
            window.getFarmerRevenueSummary(),
            getFarmerProductReviews()
        ]);

        console.log('Reviews:', reviews);

        // =========================
        // Products
        // =========================
        if (products.length === 0) {
            productsContainer.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-box-seam fs-1 text-muted"></i>
                    <p class="mt-2 text-muted">No products added yet.</p>
                </div>
            `;
        } else {
            productsContainer.innerHTML = products.map((product) => `
                <div class="farmer-product-card">
                    <div class="product-actions">
                        <button
                            type="button"
                            class="edit-product-btn"
                            onclick="editProduct('${product.id}')"
                            title="Edit product">
                            <i class="bi bi-pencil-square"></i>
                        </button>
                        <button
                            type="button"
                            class="delete-product-btn"
                            onclick="deleteProduct('${product.id}')"
                            title="Delete product">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </div>

                    <div class="product-icon">
                        <i class="bi bi-basket2"></i>
                    </div>

                    <h6 class="product-name" title="${product.name}">
                        ${product.name}
                    </h6>

                    <div class="product-info">
                        <div>
                            <i class="bi bi-tags"></i>
                            <span>${product.category || 'N/A'}</span>
                        </div>
                        <div>
                            <i class="bi bi-currency-rupee"></i>
                            <span>₹${product.price}</span>
                        </div>
                        <div>
                            <i class="bi bi-box"></i>
                            <span>${product.quantity} ${product.unit || ''}</span>
                        </div>
                        <div>
                            <i class="bi bi-geo-alt"></i>
                            <span title="${product.location || 'N/A'}">
                                ${product.location || 'N/A'}
                            </span>
                        </div>
                        <div>
                            <i class="bi bi-calendar-event"></i>
                            <span>${product.harvestDate || 'N/A'}</span>
                        </div>
                    </div>

                    ${product.description ? `
                        <p class="product-description" title="${product.description}">
                            ${product.description}
                        </p>
                    ` : ''}
                </div>
            `).join('');
        }

        // =========================
        // Revenue
        // =========================
        totalRevenueEl.textContent = `₹${revenue.totalRevenue.toFixed(2)}`;

        monthlyRevenueEl.innerHTML = revenue.monthly.length > 0
            ? revenue.monthly.map(item =>
                `<li>${item.month}: ₹${item.total.toFixed(2)}</li>`
            ).join('')
            : '<li>No monthly revenue yet.</li>';

        yearlyRevenueEl.innerHTML = revenue.yearly.length > 0
            ? revenue.yearly.map(item =>
                `<li>${item.year}: ₹${item.total.toFixed(2)}</li>`
            ).join('')
            : '<li>No yearly revenue yet.</li>';

        // =========================
        // Buyer Reviews
        // =========================
        if (buyerReviewEl) {
            if (!reviews || reviews.length === 0) {
                buyerReviewEl.innerHTML = `
                    <div class="text-center py-4">
                        <i class="bi bi-chat-square-text fs-1 text-muted"></i>
                        <p class="mt-2 mb-0 text-muted">
                            No reviews received yet.
                        </p>
                    </div>
                `;
            } else {
                buyerReviewEl.innerHTML = reviews.map(review => {
                    const rating = Number(review.rating) || 0;
                    const stars = Array.from({ length: 5 }, (_, index) =>
                        index < rating
                            ? '<i class="bi bi-star-fill text-warning"></i>'
                            : '<i class="bi bi-star text-muted"></i>'
                    ).join('');

                    return `
                        <div class="card border-0 shadow-sm mb-2">
                            <div class="card-body py-3">
                                <div class="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h6 class="mb-1 fw-semibold">
                                            <i class="bi bi-person-circle text-success me-1"></i>
                                            ${review.buyerName || 'Buyer'}
                                        </h6>

                                        <small class="text-muted">
                                            ${review.productName || 'Product'}
                                        </small>
                                    </div>

                                    <div class="small">
                                        ${stars}
                                    </div>
                                </div>

                                <p class="mb-0 mt-2 text-secondary">
                                    ${review.review || review.comment || 'No review message.'}
                                </p>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }

    } catch (error) {
        console.error('Failed to load farmer dashboard data:', error);

        productsContainer.innerHTML = `
            <div class="text-center py-4">
                <i class="bi bi-exclamation-circle fs-1 text-danger"></i>
                <p class="mt-2 text-danger">
                    Unable to load products at this time.
                </p>
            </div>
        `;

        totalRevenueEl.textContent = '₹0';
        monthlyRevenueEl.innerHTML = '<li>Unable to load data.</li>';
        yearlyRevenueEl.innerHTML = '<li>Unable to load data.</li>';

        if (buyerReviewEl) {
            buyerReviewEl.innerHTML = `
                <div class="text-center py-4">
                    <i class="bi bi-exclamation-circle fs-1 text-danger"></i>
                    <p class="mt-2 text-danger">
                        Unable to load reviews.
                    </p>
                </div>
            `;
        }
    } finally {
        hideLoader();
    }
}

async function deleteProduct(productId) {
    const confirmed = confirm('Are you sure you want to delete this product?');
    if (!confirmed) {
        return;
    }
    showLoader();
    try {
        await window.deleteFarmerProduct(productId);
        showAlert('Product deleted successfully.', 'success');
        await renderFarmerDashboard();
    } catch (error) {
        showAlert('Unable to delete product. Please try again.', 'error');
    } finally {
        hideLoader();
    }
}

async function editProduct(productId) {
    try {
        showLoader();

        const products = await window.getFarmerProducts();
        const product = products.find(item => item.id === productId);

        if (!product) {
            throw new Error('Product not found.');
        }

        document.getElementById('editProductId').value = product.id;
        document.getElementById('editProductName').value = product.name || '';
        document.getElementById('editProductCategory').value = product.category || '';
        document.getElementById('editProductPrice').value = product.price || '';
        document.getElementById('editProductQuantity').value = product.quantity || '';
        document.getElementById('editProductUnit').value = product.unit || '';
        document.getElementById('editProductLocation').value = product.location || '';
        document.getElementById('editProductHarvestDate').value = product.harvestDate || '';
        document.getElementById('editProductDescription').value = product.description || '';

        const modalElement = document.getElementById('editProductModal');
        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

        modal.show();

    } catch (error) {
        console.error('Failed to load product:', error);
        showAlert(error.message || 'Unable to load product.', 'error');
    } finally {
        hideLoader();
    }
}

async function updateProductFromModal() {
    const productId = document.getElementById('editProductId').value;

    if (!productId) {
        showAlert('Product ID is missing.', 'error');
        return;
    }

    const productData = {
        name: document.getElementById('editProductName').value.trim(),
        category: document.getElementById('editProductCategory').value,
        price: document.getElementById('editProductPrice').value,
        quantity: document.getElementById('editProductQuantity').value,
        unit: document.getElementById('editProductUnit').value,
        location: document.getElementById('editProductLocation').value.trim(),
        harvestDate: document.getElementById('editProductHarvestDate').value,
        description: document.getElementById('editProductDescription').value.trim()
    };

    if (!productData.name) {
        showAlert('Please enter product name.', 'error');
        return;
    }

    if (!productData.category) {
        showAlert('Please select a category.', 'error');
        return;
    }

    if (!productData.price || Number(productData.price) <= 0) {
        showAlert('Please enter a valid price.', 'error');
        return;
    }

    if (!productData.quantity || Number(productData.quantity) <= 0) {
        showAlert('Please enter a valid quantity.', 'error');
        return;
    }

    try {
        showLoader();

        await window.updateFarmerProduct(productId, productData);

        const modalElement = document.getElementById('editProductModal');
        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);

        modal.hide();

        await renderFarmerDashboard();

        showAlert('Product updated successfully.', 'sucess');


    } catch (error) {
        console.error('Failed to update product:', error);
        showAlert(error.message || 'Unable to update product.', 'error');
    } finally {
        hideLoader();
    }
}



function getProductById(productId) {
    return allProducts.find(
        product => product.id === productId
    );
}

function updateCartQuantityUI(productId, quantity) {

    const quantityElement = document.getElementById(
        `cart-quantity-${productId}`
    );

    if (quantityElement) {
        quantityElement.textContent = quantity;
    }
}

async function renderMyCart() {

    const cartContainer = document.getElementById('buyerCart');
    const totalPriceElement = document.getElementById('cartTotal');

    if (!cartContainer) {
        return;
    }

    showLoader();

    try {

        allProducts = await window.getFarmerProducts(true);

        const cart = await window.getUserCart();


        state.cartCount = cart?.length || 0;
        updateHeader();

        // Empty cart
        if (!cart || cart.length === 0) {

            cartContainer.innerHTML = `
                <div class="cart-card">

                    <div class="empty-cart">
                        <i class="bi bi-cart-x"></i>
                        <h4>Your cart is empty</h4>
                        <p>Add some products to your cart.</p>
                    </div>

                </div>
            `;

            if (totalPriceElement) {
                totalPriceElement.innerHTML = '₹0.00';
            }

            return;
        }

        // Calculate total
        let totalPrice = 0;

        cart.forEach((product) => {
            totalPrice += Number(product.totalPrice || 0);
        });

        if (totalPriceElement) {
            totalPriceElement.innerHTML = `₹${totalPrice.toFixed(2)}`;
        }

        // Single cart card
        cartContainer.innerHTML = `
            <div class="cart-card">

                <!-- Header -->
                <div class="cart-header">

                    <div>
                        <h3>
                            <i class="bi bi-cart3"></i>
                            My Cart
                        </h3>

                       
                    </div>

                  

                </div>


                <!-- Products -->
                <div class="cart-products">

                    ${cart.map((product, index) => `

                        <div class="cart-product">

                            <div class="product-number">
                                ${index + 1}
                            </div>

                            <div class="product-info">

                                <h4>
                                    ${product.name || 'Product'}
                                </h4>

                                <div class="product-meta">

                                    <span>
                                        <i class="bi bi-box"></i>
                                        Quantity:
                                        <strong>${product.quantity || 0}</strong>
                                    </span>

                                    <span>
                                        <i class="bi bi-currency-rupee"></i>
                                        Price:
                                        <strong>
                                            ₹${Number(product.totalPrice || 0).toFixed(2)}
                                        </strong>
                                    </span>

                                </div>

                            </div>

                           

                        </div>

                    `).join('')}

                </div>


                <!-- Cart Summary -->
                <div class="cart-summary">

                    <div class="summary-row">
                        <span>Total Items</span>
                        <strong>${cart.length}</strong>
                    </div>

                    <div class="summary-row total-row">
                        <span>Grand Total</span>

                        <strong>
                            ₹${totalPrice.toFixed(2)}
                        </strong>

                        <button class="btn btn-success" onclick="handleCheckout('${cart[0]?.productId || ''}', '${totalPrice.toFixed(2)}', '${cart.length}')">Checkout</button>

                    </div>

                </div>

            </div>
        `;

    } catch (error) {

        console.error('Failed to load cart:', error);

        cartContainer.innerHTML = `
            <div class="cart-card cart-error">

                <i class="bi bi-exclamation-triangle"></i>

                <h4>Unable to load cart</h4>

                <p>Please try again later.</p>

            </div>
        `;

        if (totalPriceElement) {
            totalPriceElement.innerHTML = '₹0.00';
        }

    } finally {

        hideLoader();

    }
}

function handleCheckout(productId, totalPrice, itemCount) {
    renderView('confirm_order', () => {
        document.getElementById('confirmProductId').innerHTML = productId;

        const totalPriceElement =
            document.getElementById('confirmGrandTotal');

        const itemCountElement =
            document.getElementById('confirmTotalItems');


        if (totalPriceElement) {
            totalPriceElement.textContent =
                `₹${Number(totalPrice).toFixed(2)}`;
        }


        if (itemCountElement) {
            itemCountElement.textContent = itemCount;
        }

    });
}


async function placeOrder() {

    // Delivery details
    const deliveryName =
        document.getElementById('deliveryName')?.value.trim();

    const deliveryMobile =
        document.getElementById('deliveryMobile')?.value.trim();

    const deliveryAddress =
        document.getElementById('deliveryAddress')?.value.trim();

    const deliveryCity =
        document.getElementById('deliveryCity')?.value.trim();

    const deliveryState =
        document.getElementById('deliveryState')?.value.trim();

    const deliveryPincode =
        document.getElementById('deliveryPincode')?.value.trim();


    // Payment method
    const paymentMethod =
        document.querySelector(
            'input[name="paymentMethod"]:checked'
        )?.value;


    // Order summary
    const totalItems =
        document.getElementById('confirmTotalItems')?.textContent.trim();

    const grandTotalText =
        document.getElementById('confirmGrandTotal')?.textContent.trim();

    // Remove ₹ and convert to number
    const grandTotal =
        Number(grandTotalText.replace(/[₹,]/g, ''));


    // Create order object
    const order = {

        delivery: {
            name: deliveryName,
            mobile: deliveryMobile,
            address: deliveryAddress,
            city: deliveryCity,
            state: deliveryState,
            pincode: deliveryPincode
        },

        payment: {
            method: paymentMethod
        },

        summary: {
            totalItems: Number(totalItems),
            grandTotal: grandTotal
        },
        productId: document.getElementById('confirmProductId')?.textContent.trim() || null
    };

    await saveOrder(order)
        .then(() => {
            showAlert('Order placed successfully!', 'success', 2500);
        })
        .catch((error) => {
            showAlert('Order placement failed. Please try again.', 'error', 2000);
        })
        .finally(() => {
            renderView('home');
        });
}

async function renderOrders() {
    const ordersContainer = document.getElementById("ordersContainer");
    if (!ordersContainer) {
        return;
    }
    try {
        const orders = await getOrders();
        orders[0].status = 'delivered';
        // orders[1].status = 'cancelled'
        // orders[2].status = 'shipped'

        if (!orders.length) {
            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <div class="empty-orders-icon">
                        <i class="bi bi-box-seam"></i>
                    </div>
                    <h5>No orders yet</h5>
                    <p>Start shopping and your orders will appear here.</p>
                    <button class="btn btn-success btn-sm" data-view="products">
                        <i class="bi bi-bag me-1"></i>Start Shopping
                    </button>
                </div>
            `;
            return;
        }
        ordersContainer.innerHTML = `
    <div class="row g-3">
        ${orders.map(order => `
            <div class="col-xl-3 col-lg-4 col-md-6 col-12">
                <div class="order-card h-100 d-flex flex-column">
                    <div class="order-card-header">
                        <div>
                            <small class="order-label">ORDER</small>
                            <h6 class="order-id mb-0">#${order.id}</h6>
                        </div>
                        <span class="order-status ${getOrderStatusClass(order.status)}">
                            <i class="bi bi-circle-fill"></i>
                            ${order.status || "Pending"}
                        </span>
                    </div>

                    <div class="order-divider"></div>

                    <div class="order-info flex-grow-1">
                        <div class="order-info-item">
                            <div class="order-icon">
                                <i class="bi bi-person"></i>
                            </div>
                            <div>
                                <small>Delivery To</small>
                                <p>${order.delivery?.name || "N/A"}</p>
                            </div>
                        </div>

                        <div class="order-info-item">
                            <div class="order-icon">
                                <i class="bi bi-geo-alt"></i>
                            </div>
                            <div>
                                <small>Address</small>
                                <p>
                                    ${order.delivery?.address || "N/A"},
                                    ${order.delivery?.city || ""},
                                    ${order.delivery?.state || ""}
                                    - ${order.delivery?.pincode || ""}
                                </p>
                            </div>
                        </div>

                        <div class="order-info-item">
                            <div class="order-icon">
                                <i class="bi bi-credit-card"></i>
                            </div>
                            <div>
                                <small>Payment</small>
                                <p>${order.payment?.method || "N/A"}</p>
                            </div>
                        </div>
                    </div>

                    <div class="order-summary">
                        <div>
                            <small>Items</small>
                            <strong>
                                <i class="bi bi-bag me-1"></i>
                                ${order.summary?.totalItems || 0}
                            </strong>
                        </div>
                        <div class="text-end">
                            <small>Total Amount</small>
                            <strong class="order-total">
                                ₹${Number(order.summary?.grandTotal || 0).toFixed(2)}
                            </strong>
                        </div>
                    </div>

                <button class="btn btn-success btn-sm w-100 mt-3"
                onclick="openReviewModal('${order.id}','${order.productId}')">
                <i class="bi bi-star-fill me-1"></i>
                Review Order
            </button>
            
                </div>
            </div>
        `).join("")}
    </div>
`;
    } catch (error) {
        console.error(error);
        ordersContainer.innerHTML = `
            <div class="alert alert-danger d-flex align-items-center gap-2">
                <i class="bi bi-exclamation-circle"></i>
                Unable to load your orders.
            </div>
        `;
    }
}
function getOrderStatusClass(status) {
    const value = String(status || "").toLowerCase();
    if (value === "delivered" || value === "completed") {
        return "status-success";
    }
    if (value === "cancelled" || value === "canceled") {
        return "status-danger";
    }
    if (value === "shipped" || value === "out for delivery") {
        return "status-primary";
    }
    return "status-warning";
}

function searchProducts(value) {
    const searchInput = document.getElementById("productSearch");
    const searchTerm = (value ?? searchInput?.value ?? "").trim().toLowerCase();
    const filteredProducts = allProducts.filter(product =>
        product.name?.toLowerCase().includes(searchTerm) ||
        product.category?.toLowerCase().includes(searchTerm)
    );
    renderProductCards(filteredProducts);
}

function renderProductCards(products) {
    const productsContainer = document.getElementById('buyerProducts');
    if (!productsContainer) {
        return;
    }

    productsContainer.innerHTML = products.map(product => {
        const cartItem = userCart.find(item => item.productId === product.id);
        const quantity = cartItem ? Number(cartItem.quantity) : 0;

        return `
            <div class="product-card" data-product-id="${product.id}">
                <div class="cart-actions">
                    <button class="cart-btn quantity-btn" title="Decrease Quantity" onclick="decreaseCartQuantity('${product.id}')" ${quantity === 0 ? 'disabled' : ''}>
                        <i class="bi bi-dash"></i>
                    </button>
                    <span class="cart-quantity" id="cart-quantity-${product.id}">
                        ${quantity}
                    </span>
                    <button class="cart-btn quantity-btn" title="Increase Quantity" onclick="addToCart('${product.id}')">
                        <i class="bi bi-plus"></i>
                    </button>
                    <button class="cart-btn remove-cart-btn" title="Remove from Cart" onclick="removeFromCart('${product.id}')" ${quantity === 0 ? 'disabled' : ''}>
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
                <div class="product-content">
                    <div class="product-details">
                        <h4>${product.name}</h4>
                        <p>
                            <strong>Category:</strong>
                            ${product.category || 'N/A'}
                        </p>
                        <p>
                            <strong>Price:</strong>
                            ₹${product.price}
                        </p>
                        <p>
                            <strong>Harvest on:</strong>
                            ${product.harvestDate || 'N/A'}
                        </p>
                    </div>
                    <div class="product-image"> 
                        <img src="${mapProductImage(product.name)}" alt="${product?.name || 'Product'}" onerror="this.src='assets/img2.jpg'">
                    </div>
                </div>
            </div>
        `;
    }).join('');

    if (!products.length) {
        productsContainer.innerHTML = `
            <div class="text-center py-4 text-muted">
                <i class="bi bi-search fs-3"></i>
                <p class="mt-2 mb-0">No products found.</p>
            </div>
        `;
    }
}

async function renderAllProducts() {
    const productsContainer = document.getElementById('buyerProducts');

    if (!productsContainer) {
        return;
    }

    showLoader();

    try {
        allProducts = await window.getFarmerProducts(true);
        userCart = await window.getUserCart();
        renderProductCards(allProducts);
    } catch (error) {
        console.error('Failed to load Products:', error);
        productsContainer.innerHTML = '<p>Unable to load products at this time.</p>';
    } finally {
        hideLoader();
    }
}

function onProductSelect(select) {
    const selectedCategory = select.value;
    const productName = document.getElementById("productName");
    const price = document.getElementById("price");

    const productList = allProductCatList.flat();
    const categoryObj = productList.find(item => item[selectedCategory]);

    if (!categoryObj) {
        productName.innerHTML = '<option value="">No products available</option>';
        price.value = "";
        updatePriceComparison();
        return;
    }

    const products = categoryObj[selectedCategory];

    productName.innerHTML = Object.entries(products)
        .map(([product, productPrice]) => `
            <option value="${product}" data-price="${productPrice}">
                ${product}
            </option>
        `)
        .join("");

    // Set price for first product
    const firstProduct = productName.options[0];

    if (firstProduct) {
        price.value = firstProduct.dataset.price;
    }
    updatePriceComparison();
}

function onProductNameSelect(select) {
    const selectedOption = select.options[select.selectedIndex];
    const price = document.getElementById("price");

    price.value = selectedOption.dataset.price || "";
    updatePriceComparison();
}

function updatePriceComparison() {
    const categorySelect = document.getElementById("category");
    const productSelect = document.getElementById("productName");
    const priceInput = document.getElementById("price");
    const unitSelect = document.getElementById("unit");
    const productDisplay = document.getElementById("priceComparisonProduct");
    const marketPriceDisplay = document.getElementById("marketPriceValue");
    const farmerPriceDisplay = document.getElementById("farmerPriceValue");
    const summaryDisplay = document.getElementById("priceComparisonSummary");

    if (!productSelect || !priceInput || !productDisplay || !marketPriceDisplay
        || !farmerPriceDisplay || !summaryDisplay) {
        return;
    }

    const productName = productSelect.value;
    const selectedOption = productSelect.options[productSelect.selectedIndex];
    const marketPriceValue = selectedOption?.dataset.price;
    const marketPrice = marketPriceValue === undefined || marketPriceValue === ""
        ? NaN
        : Number(marketPriceValue);
    const farmerPrice = priceInput.value === "" ? NaN : Number(priceInput.value);
    const unit = unitSelect?.value || "unit";
    const formatAmount = value => new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2
    }).format(value);

    if (!productName) {
        productDisplay.textContent = categorySelect?.value
            ? "Choose a product to compare prices"
            : "Select a product to compare prices";
        marketPriceDisplay.textContent = "Select a product";
        farmerPriceDisplay.textContent = "Enter your price";
        summaryDisplay.textContent = "Your price will be compared with the market.";
        return;
    }

    productDisplay.textContent = productName;
    marketPriceDisplay.textContent = Number.isFinite(marketPrice)
        ? `₹${formatAmount(marketPrice)} / ${unit}`
        : "Market price unavailable";
    farmerPriceDisplay.textContent = Number.isFinite(farmerPrice)
        ? `₹${formatAmount(farmerPrice)} / ${unit}`
        : "Enter your price";

    if (!Number.isFinite(marketPrice)) {
        summaryDisplay.textContent = "No market reference is available for this product.";
    } else if (!Number.isFinite(farmerPrice)) {
        summaryDisplay.textContent = "Enter your price to compare it with the market.";
    } else {
        const difference = farmerPrice - marketPrice;
        summaryDisplay.textContent = Math.abs(difference) < 0.005
            ? "Your price matches the market price."
            : `Your price is ₹${formatAmount(Math.abs(difference))} ${difference > 0 ? "above" : "below"} the market price.`;
    }
}

function mapProductImage(productName) {
    switch (productName.toLowerCase()) {
        case "cucumber":
            return "assets/product_image/cucumber.webp";
        case "onion":
            return "assets/product_image/onion.webp";
        case "tamato":
            return "assets/product_image/tamato.webp";
        case "milk":
            return "assets/product_image/milk.webp";
        case "banana":
            return "assets/product_image/banana.webp";
        case "carrot":
            return "assets/product_image/carrot.webp";
        case "guava":
            return "assets/product_image/gauva.webp";
        case "potato":
            return "assets/product_image/potato.webp";
        case "mango":
            return "assets/product_image/mango.webp";
        default:
            return "assets/img2.jpg";
    }
}


let selectedOrderId = null;
let selectedProductId = null;
let selectedRating = 0;

function openReviewModal(orderId, productId) {
    selectedOrderId = orderId;
    selectedProductId = productId;
    selectedRating = 0;

    document.getElementById("reviewOrderId").textContent = `Order #${orderId}`;
    document.getElementById("reviewText").value = "";
    document.getElementById("reviewCharCount").textContent = "0";
    document.getElementById("ratingText").textContent = "Select a rating";

    document.querySelectorAll(".review-star").forEach(star => {
        star.classList.remove("bi-star-fill");
        star.classList.add("bi-star");
    });

    const modal = new bootstrap.Modal(
        document.getElementById("reviewModal")
    );

    modal.show();
}

document.querySelectorAll(".review-star").forEach(star => {
    star.addEventListener("click", function () {
        selectedRating = Number(this.dataset.rating);

        document.querySelectorAll(".review-star").forEach(item => {
            const rating = Number(item.dataset.rating);

            if (rating <= selectedRating) {
                item.classList.remove("bi-star");
                item.classList.add("bi-star-fill");
            } else {
                item.classList.remove("bi-star-fill");
                item.classList.add("bi-star");
            }
        });

        const ratingLabels = {
            1: "Poor",
            2: "Fair",
            3: "Good",
            4: "Very Good",
            5: "Excellent"
        };

        document.getElementById("ratingText").textContent =
            ratingLabels[selectedRating];
    });
});

document.getElementById("reviewText").addEventListener("input", function () {
    document.getElementById("reviewCharCount").textContent = this.value.length;
});

document.getElementById("submitReviewBtn").addEventListener("click", async function () {
    const review = document.getElementById("reviewText").value.trim();

    if (selectedRating === 0) {
        showAlert("Please select a rating.", "warning");
        return;
    }

    if (!review) {
        showAlert("Please write a review.", "warning");
        return;
    }

    if (!selectedProductId) {
        showAlert("Product ID is missing.", "danger");
        return;
    }

    const reviewData = {
        orderId: selectedOrderId,
        productId: selectedProductId,
        rating: selectedRating,
        review: review,
        createdAt: new Date().toISOString()
    };

    try {
        const submitButton = document.getElementById("submitReviewBtn");

        submitButton.disabled = true;
        submitButton.innerHTML = `
            <span class="spinner-border spinner-border-sm me-1"></span>
            Submitting...
        `;

        console.log("Review:", reviewData);

        await addProductReview(selectedProductId, reviewData);

        bootstrap.Modal.getInstance(
            document.getElementById("reviewModal")
        ).hide();

        showAlert("Thank you for your review!", "success");

    } catch (error) {
        console.error("Review submission error:", error);

        showAlert(
            error.message || "Failed to submit review.",
            "danger"
        );

    } finally {
        const submitButton = document.getElementById("submitReviewBtn");

        submitButton.disabled = false;
        submitButton.innerHTML = `
            <i class="bi bi-send-fill me-1"></i>
            Submit Review
        `;
    }
});

// farmer registration form submission
function openFarmerRegisterModal() {
    const modal = new bootstrap.Modal(document.getElementById('farmerRegisterModal'), {
        backdrop: 'static', // Prevent closing when clicking outside
        keyboard: false     // Disable ESC key
    });
    modal.show();
}

function farmerRegister() {
    const farmer = {
        fullName: document.getElementById("fullName").value.trim(),
        mobile: document.getElementById("mobile").value.trim(),
        email: document.getElementById("farmer_email").value.trim(),
        password: document.getElementById("farmer_password").value.trim(),
        village: document.getElementById("village").value.trim(),
        city: document.getElementById("city").value.trim(),
        pinCode: document.getElementById("pinCode").value.trim(),
        crop: document.getElementById("crop").value,
        address: document.getElementById("address").value.trim(),
        privacy: document.getElementById("privacy").checked
    };

    // Validation
    if (farmer.fullName === "") {
        return showAlert('Please enter Full Name.', 'error', 2000);
    }
    if (farmer.mobile === "") {
        return showAlert('Please enter Mobile Number.', 'error', 2000);
    }
    if (!/^[6-9]\d{9}$/.test(farmer.mobile)) {
        return showAlert('Please enter a valid 10-digit Mobile Number.', 'error', 2000);
    }
    if (farmer.email === "") {
        return showAlert('Please enter Email Address.', 'error', 2000);
    }
    if (!/^\S+@\S+\.\S+$/.test(farmer.email)) {
        return showAlert('Please enter a valid Email Address.', 'error', 2000);
    }
    if (farmer.password === "") {
        return showAlert('Please enter Password.', 'error', 2000);
    }
    if (farmer.password.length < 6) {
        return showAlert('Password must be at least 6 characters.', 'error', 2000);
    }
    if (farmer.village === "") {
        return showAlert('Please enter Village / Area.', 'error', 2000);
    }
    if (farmer.city === "") {
        return showAlert('Please enter City / District.', 'error', 2000);
    }

    if (farmer.pinCode === "") {
        return showAlert('Please enter PIN Code.', 'error', 2000);
    }

    if (!/^\d{6}$/.test(farmer.pinCode)) {
        return showAlert('PIN Code must be 6 digits.', 'error', 2000);
    }

    if (farmer.crop === "") {
        return showAlert('Please select Crop Production Type.', 'error', 2000);
    }

    if (farmer.address === "") {
        return showAlert('Please enter Postal Address.', 'error', 2000);
    }

    if (!farmer.privacy) {
        return showAlert('Please accept the Privacy Policy.', 'error', 2000);
    }

    // All validations passed
    registerFarmer(farmer)
        .then(() => {
            showAlert('Registration Successful!', 'success', 2500);

            const modal = bootstrap.Modal.getInstance(
                document.getElementById("farmerRegisterModal")
            );

            if (modal) {
                modal.hide();
            }
        })
        .catch((error) => {
            console.error("Registration failed:", error);
            showAlert('Registration failed. Please try again.', 'error', 2000);

        });





    // Send to API/Firebase here
}
