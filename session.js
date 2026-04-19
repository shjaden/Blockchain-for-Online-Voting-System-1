function startSession(voterId) {
    const expiry = Date.now() + (20*60*1000); // 20 min
    localStorage.setItem("sessionUser", voterId);
    localStorage.setItem("sessionExpiry", expiry);
}

function logout() {
    localStorage.removeItem("sessionUser");
    localStorage.removeItem("sessionExpiry");
    window.location.href = "index.html";
}

// Auto logout // 

setInterval(function() {
    const expiry = localStorage.getItem("sessionExpiry");
    if (expiry && Date.now() > expiry) {
        alert("Session expired. Logging out.");
        logout();
    }
}, 60000);
