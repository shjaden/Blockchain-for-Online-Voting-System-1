let votingContract;
let accounts = [];
let sessionVoter = localStorage.getItem("sessionVoter"); // IMPORTANT

const contractAddress = "0xDF61CE5ab8A4F4cEe421B68252B8f2aAc12a5c49";

const contractABI = [
  {
    "inputs": [
      { "internalType": "bytes32", "name": "_president", "type": "bytes32" },
      { "internalType": "bytes32", "name": "_primeMinister", "type": "bytes32" },
      { "internalType": "bytes32", "name": "_mayor", "type": "bytes32" }
    ],
    "name": "castVote",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
},
{
    "inputs":[{"internalType":"address","name":"","type":"address"}],
    "name":"hasVoted",
  "outputs":[{"internalType":"bool","name":"","type":"bool"}],
  "stateMutability":"view",
  "type":"function"
  }
];

// INIT BLOCKCHAIN
async function initBlockchain() {
    if (!window.ethereum) {
        alert("Install MetaMask");
        return;
    }

    window.web3 = new Web3(window.ethereum);

    accounts = await window.ethereum.request({ method: "eth_requestAccounts" });

    votingContract = new web3.eth.Contract(contractABI, contractAddress);

    console.log("Connected:", accounts[0]);
}

initBlockchain();


// SHA256 ENCRYPTION
async function sha256(msg) {
    const buffer = new TextEncoder().encode(msg);
    const hash = await crypto.subtle.digest("SHA-256", buffer);
    return "0x" + [...new Uint8Array(hash)]
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}


// SUBMIT VOTE (FINAL FIXED)
async function submitVote() {
    const voteMsg = document.getElementById("voteMsg");

    try {
        if (!accounts.length) {
            voteMsg.textContent = "❌ MetaMask not connected";
            return;
        }

        if (!sessionVoter) {
            voteMsg.textContent = "❌ Please login first";
            return;
        }

        if (!document.getElementById("acceptTerms").checked) {
            voteMsg.textContent = "❌ Accept Terms first";
            return;
        }

        if (localStorage.getItem("voted_" + sessionVoter)) {
            voteMsg.textContent = "❌ Already voted";
            return;
        }

        // FIXED MATCH WITH HTML NAMES
        const voteData = {
            President: document.querySelector('input[name="President"]:checked')?.value,
            "Prime Minister": document.querySelector('input[name="Prime Minister"]:checked')?.value,
            Mayor: document.querySelector('input[name="Mayor"]:checked')?.value
        };

        if (!voteData.President) return voteMsg.textContent = "❌ Select President";
        if (!voteData["Prime Minister"]) return voteMsg.textContent = "❌ Select Prime Minister";
        if (!voteData.Mayor) return voteMsg.textContent = "❌ Select Mayor";

        voteMsg.textContent = "⏳ Encrypting vote...";

        const presHash = await sha256(voteData.President);
        const primeHash = await sha256(voteData["Prime Minister"]);
        const mayorHash = await sha256(voteData.Mayor);

        voteMsg.textContent = "⏳ Sending to blockchain...";

        votingContract.methods.castVote(presHash, primeHash, mayorHash)
            .send({ from: accounts[0], gas: 500000 })

            .on("transactionHash", () => {
                voteMsg.textContent = "⏳ Transaction sent...";
            })

            .on("receipt", () => {
                voteMsg.textContent = "✅ Vote successfully submitted";

                document.getElementById("logoutBtn").style.display = "block";
            })

            .on("error", (err) => {
                console.error(err);
                voteMsg.textContent = "❌ Transaction failed";
            });

    } catch (err) {
        console.error("ERROR:", err);
        voteMsg.textContent = "❌ Something went wrong";
    }
}