let web3;
let contract;
let account;

// ------------ CONTRACT ADDRESS -----------------
const CONTRACT_ADDRESS = "0xDF61CE5ab8A4F4cEe421B68252B8f2aAc12a5c49";

// -------------- ABI --------------------------
const ABI =  [
  {
    "inputs": [],
    "name": "admin",
    "outputs": [{"internalType": "address", "name": "", "type": "address"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "electionActive",
    "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "startElection",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "stopElection",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {"internalType": "string","name":"_name","type":"string"},
      {"internalType": "string","name":"_party","type":"string"}
    ],
    "name": "addCandidate",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{"internalType":"uint256","name":"index","type":"uint256"}],
    "name": "removeCandidate",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getCandidates",
    "outputs": [
      {
        "components": [
          {"internalType":"string","name":"name","type":"string"},
          {"internalType":"string","name":"party","type":"string"},
          {"internalType":"uint256","name":"voteCount","type":"uint256"}
        ],
        "internalType":"struct Voting.Candidate[]",
        "name":"",
        "type":"tuple[]"
      }
    ],
    "stateMutability": "view",
    "type":"function"
  }
];


// -------------- ADMIN LOGIN ---------------
async function adminLogin() {
try {
  const username = document.getElementById("adminUser").value;
  const password = document.getElementById("adminPass").value;

  const res = await fetch("http://localhost:5000/admin-login", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({ username, password })
  });

  const data = await res.json();

  if (data.status === "success") {
    alert("Login Successful");

    const loginBox = document.getElementById("loginBox");
      if (loginBox) loginBox.style.display = "none";
    
    const connectSection = document.getElementById("connectSection");
      if (connectSection) {
        connectSection.style.display = "block";
      }else {
        console.log("connectSection not found");
      }

  } else {
    alert("Invalid admin credentials");
  }

  } catch (err) {
    console.error(err);
    alert("Login error");
  }
}


// --------------- Connect wallet ---------------
async function connectWallet() {
    if (!window.ethereum) { alert("MetaMask required"); return; }

        web3 = new Web3(window.ethereum);
        const accounts = (await window.ethereum.request({ method: "eth_requestAccounts" }));
        account = accounts[0];
        document.getElementById("account").innerText = "Connected: " + account;

        contract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);

// ------- CHECK ADMIN (Verify Admin Wallet) ------------
    const admin = await contract.methods.admin().call();

    if (admin.toLowerCase() !== account.toLowerCase()) {
        alert("You are not admin");
        return;
    }

// ------------ SHOW ADMIN CONTROLS -----------
        document.getElementById("admin-controls").style.display = "block";

// --------------- UPDATE STATUS IMMEDIATELY ---------------
        updateStatus();
        loadResults();
        loadChart();

// ------------- KEEPS UPDATING EVERY 3 SECONDS ----------------
        setInterval(() => {
            updateStatus();
            loadResults();
            loadChart();
        }, 3000);
    }

// ---------------- START ELECTION ----------------
async function startElection() {
  await contract.methods.startElection().send({ from: account, gas: 300000 });
  alert("Election started!");
  updateStatus();
}

// --------------- STOP ELECTION ----------------------
async function stopElection() {
  await contract.methods.stopElection().send({ from: account, gas: 300000 });
  alert("Election stopped!");
  updateStatus();
}

// ------------- UPDATE ELECTION STATUS -------
async function updateStatus() {
    if (!contract) return;

    try {
        const active = await contract.methods.electionActive().call();
        document.getElementById("status").innerText = active ? "Election Status: ACTIVE" : "Election Status: INACTIVE";
    } catch (err) {
        console.error(err);
        document.getElementById("status").innerText = "Election Status: Unknown";
    }
}

// ---------------- ADD CANDIDATE ----------------
async function addCandidate() {
    try {
        const name = document.getElementById("candidateName").value;
        const party = document.getElementById("candidateParty").value;

        if (!name || !party) {
            alert("Enter candidate details");
            return;
        }

        await contract.methods.addCandidate(name, party)
            .send({ from: account, gas: 300000 });

        alert("Candidate Added Successfully");

        loadResults();
        loadChart();

    } catch (err) {
        console.error(err);
        alert("Failed to add candidate");
    }
}


// ---------------REMOVE CANDIDATE ----------------- 
async function removeCandidate() {
  try {
    const index = document.getElementById("candidateIndex").value;

    if (index === "") {
      alert("Enter candidate index");
      return;
    }

    await contract.methods.removeCandidate(index)
      .send({ from: account, gas: 500000 });

    alert("Candidate Removed Successfully");

    loadResults();
    loadChart();

  } catch (err) {
    console.error(err);
    alert("Error: " + err.message);
  }
}

// ---------------- LOAD LIVE RESULTS (RESULTES TABLE) ----------------
async function loadResults() {
    const table = document.getElementById("resultsTable");
    table.innerHTML = "";

    try {
        const candidates = await contract.methods.getCandidates().call();
        console.log("Candidates:", candidates);

        const count = candidates.length;
        console.log("Candidate Count:", count);

        if (count == 0) {
            table.innerHTML = `
                <tr><td colspan="3">No candidates yet</td></tr>
            `;
            return;
        }

        candidates.forEach(c => {

                const row = `
                <tr>
                    <td>${c.name}</td>
                    <td>${c.party}</td>
                    <td>${c.voteCount}</td>
                </tr>
            `;
            table.innerHTML += row;
        });

    } catch (err) {
        console.error("Load results error:", err);
        document.getElementById("resultsTable").innerHTML =
            `<tr><td colspan="3">Error loading results (check contract)</td></tr>`;
    }
}


// ------------------- LOAD CHART ----------------
let chart;

async function loadChart() {
    try {
        const res = await fetch("http://localhost:5000/results");
        const data = await res.json();

        const labels = data.map(d => d.candidate);
        const votes = data.map(d => Number(d.votes));

        const ctx = document.getElementById("voteChart").getContext("2d");

        if (chart) chart.destroy();

        chart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Votes",
                    data: votes,
                    backgroundColor: "#8c4545"
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: true }
                }
            }
        });

    } catch (err) {
        console.error("Chart error:", err);
    }
}