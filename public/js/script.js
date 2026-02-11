const socket = io();

const markers = {};
let hasCentered = false;

// ----- GEOLOCATION -----
if (navigator.geolocation) {

    let lastEmit = 0;

    navigator.geolocation.watchPosition(
        (position) => {

            const now = Date.now();


            if (now - lastEmit < 2000) return;
            lastEmit = now;

            const { latitude, longitude } = position.coords;

            if (!isFinite(latitude) || !isFinite(longitude)) return;

            socket.emit("send-location", { latitude, longitude });

        },
        console.error,
        {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 1000,
        }
    );
}


// ----- MAP -----
const map = L.map("map").setView([20, 77], 5);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "DH4R4M"
}).addTo(map);


// ----- RECEIVE LOCATION -----
socket.on("receive-location", ({ id, latitude, longitude }) => {

    if (!markers[id]) {
        markers[id] = L.marker([latitude, longitude]).addTo(map);
    } else {
        markers[id].setLatLng([latitude, longitude]);
    }


    if (!hasCentered) {
        map.setView([latitude, longitude], 15);
        hasCentered = true;
    }

});


// ----- REMOVE MARKER -----
socket.on("user-disconnected", (id) => {
    if (markers[id]) {
        map.removeLayer(markers[id]);
        delete markers[id];
    }
});

navigator.geolocation.watchPosition(
    (position) => {
        console.log("LOCATION SUCCESS:", position.coords);

        const { latitude, longitude } = position.coords;
        socket.emit("send-location", { latitude, longitude });
    },
    (error) => {
        console.log("LOCATION ERROR:", error);
    }
);

