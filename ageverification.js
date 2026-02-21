function registerVoter() {
    const voterId = document.getElementById("voterId").value.trim();
    const dob = document.getElementById("dob").value;
    const message = document.getElementById("message");

    if (voterId === "" || dob === "") {
        message.innerText = "All fields are required.";
        return;
    }

    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    if (age < 18) {
        message.innerText = "You must be 18 or above to register.";
        return;
    }

    // Save voter
    localStorage.setItem("voter_" + voterId, dob);

    message.innerText = "Registration successful!";
}
