
// Web3 / Blockchain Setup

let votingContract;
let accounts = [];

const contractAddress = " 0x1234567890AbcdEF1234567890aBcdef12345678"; // Your deployed contract
const contractABI = [
  {
    "inputs": [
      {"internalType":"bytes32","name":"_president","type":"bytes32"},
      {"internalType":"bytes32","name":"_primeMinister","type":"bytes32"},
      {"internalType":"bytes32","name":"_mayor","type":"bytes32"}
    ],
    "name": "castVote",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
];


// Initialize Web3 & Contract

async function initBlockchain() {
    if (window.ethereum) {
        window.web3 = new Web3(window.ethereum);

        try {
            accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            console.log("✅ Connected account:", accounts[0]);

            votingContract = new window.web3.eth.Contract(contractABI, contractAddress);

            // Listen for account changes
            window.ethereum.on('accountsChanged', function(acc) {
                accounts = acc;
                console.log('🔄 Account switched:', accounts[0]);
            });

            // Listen for network changes
            window.ethereum.on('chainChanged', () => { window.location.reload(); });

        } catch (err) {
            console.error("❌ MetaMask connection failed:", err);
            alert("MetaMask connection failed.");
        }
    } else {
        alert("❌ Install MetaMask to use this app");
    }
}

initBlockchain();


// SHA-256 Encryption

async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    return '0x' + Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2,'0')).join('');
}


// Submit Vote

async function submitVote() {
    if (!accounts || accounts.length === 0) { 
        alert("Please connect MetaMask first."); 
        return; 
    }

    const voteMsg = document.getElementById("voteMsg");

    if (!document.getElementById("acceptTerms").checked) {
        voteMsg.textContent = "You must accept Terms & Conditions";
        return;
    }

    if (!sessionVoter) { 
        alert("Please register/login first.");
        return;
    }

    if (localStorage.getItem('voted_'+sessionVoter)) {
        voteMsg.textContent = "You already voted!";
        return;
    }

    // Collect selected candidates
    const positions = ['President', 'PrimeMinister', 'Mayor'];
    const voteData = {};
    for (const pos of positions) {
        const choice = document.querySelector(`input[name="${pos}"]:checked`);
        if (!choice) { 
            voteMsg.textContent = `Select candidate for ${pos}`;
            return;
        }
        voteData[pos] = choice.value;
    }

    voteMsg.textContent = "⏳ Submitting vote... Confirm in MetaMask";

    try {
        const presHash = await sha256(voteData['President']);
        const primeHash = await sha256(voteData['PrimeMinister']);
        const mayorHash = await sha256(voteData['Mayor']);

        // Send transaction from the currently selected account
        await votingContract.methods.castVote(presHash, primeHash, mayorHash)
            .send({ from: accounts[0], gas: 500000 })
            .on('transactionHash', hash => console.log('Tx hash:', hash))
            .on('receipt', receipt => {
                console.log('✅ Vote recorded:', receipt);
                voteMsg.textContent = "✅ Vote submitted successfully on blockchain!";
                localStorage.setItem('voted_' + sessionVoter, 'true');

                // Update chart
                for (const pos in voteData) addVote(voteData[pos]);
                document.getElementById('logoutBtn').style.display = 'block';
            })
            .on('error', err => {
                console.error('❌ Transaction failed:', err);
                voteMsg.textContent = "❌ Transaction failed. Check account ETH balance and network.";
            });
    } catch (err) {
        console.error('❌ Error sending vote:', err);
        voteMsg.textContent = "❌ Transaction failed. Make sure MetaMask is connected to Localhost 8545.";
    }
}
