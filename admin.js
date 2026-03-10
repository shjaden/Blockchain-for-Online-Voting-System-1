let web3;
let contract;
let account;

// Replace with your deployed contract address from Truffle
const CONTRACT_ADDRESS = "0x857436d0876B0A8B57eF66b0bE264bEBFBC30FEe";

// ABI must match your contract exactly
const ABI = [
    {
      "inputs": [],
      "stateMutability": "nonpayable",
      "type": "constructor"
    },
    {
      "inputs": [],
      "name": "admin",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function",
      "constant": true
    },
    {
      "inputs": [],
      "name": "electionActive",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function",
      "constant": true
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
    }
];

// Connect wallet
async function connectWallet() {
    if (!window.ethereum) { alert("MetaMask required"); return; }

    try {
        web3 = new Web3(window.ethereum);
        const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
        account = accounts[0];
        document.getElementById("account").innerText = "Connected: " + account;

        contract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);

        // Show admin controls
        document.getElementById("admin-controls").style.display = "block";

        // Update status immediately
        await updateStatus();

        // Keep updating every 3 seconds
        setInterval(updateStatus, 3000);

    } catch (err) {
        console.error("Wallet connection failed:", err);
        alert("Failed to connect wallet. Make sure MetaMask is on Ganache network.");
    }
}

// Start election
async function startElection() {
    if (!contract || !account) { alert("Connect wallet first"); return; }

    try {
        await contract.methods.startElection().send({ from: account, gas: 300000 });
        alert("Election started!");
        await updateStatus();
    } catch (err) {
        console.error("Failed to start election:", err);
        alert("Transaction failed. Make sure you are using the admin account.");
    }
}

// Stop election
async function stopElection() {
    if (!contract || !account) { alert("Connect wallet first"); return; }

    try {
        await contract.methods.stopElection().send({ from: account, gas: 300000 });
        alert("Election stopped!");
        await updateStatus();
    } catch (err) {
        console.error("Failed to stop election:", err);
        alert("Transaction failed. Make sure you are using the admin account.");
    }
}

// Update election status
async function updateStatus() {
    if (!contract) return;

    try {
        const active = await contract.methods.electionActive().call({ from: account });
        document.getElementById("status").innerText = active ? "Election Status: ACTIVE" : "Election Status: INACTIVE";
    } catch (err) {
        console.error("Failed to get election status:", err);
        document.getElementById("status").innerText = "Election Status: Unknown";
    }
}
