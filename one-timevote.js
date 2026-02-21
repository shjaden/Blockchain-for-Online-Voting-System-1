function selectCandidate(name) {
    document.getElementById("candidate").value = name;
}

function castVote() {
    const voterId = document.getElementById("voterId").value.trim();
    const candidate = document.getElementById("candidate").value;

    if (voterId === "" || candidate === "") {
        alert("Enter Voter ID and select a candidate.");
        return;
    }

    // Check registration
    if (!localStorage.getItem("voter_" + voterId)) {
        alert("Invalid Voter ID. Please register first.");
        return;
    }

    // One-time vote check
    if (localStorage.getItem("voted_" + voterId)) {
        alert("You have already voted.");
        return;
    }

    // Mark voted
    localStorage.setItem("voted_" + voterId, "true");

    alert("Vote cast successfully for " + candidate);
}
