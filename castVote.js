const Web3 = require("web3");
const fs = require("fs");

// connect to Ganache
const web3 = new Web3("http://127.0.0.1:7545");

// load contract ABI
const votingABI = JSON.parse(
  fs.readFileSync("./build/contracts/Voting.json")
);

// contract address 
const contractAddress = "0x857436d0876B0A8B57eF66b0bE264bEBFBC30FEe";

const votingContract = new web3.eth.Contract(
  votingABI.abi,
  contractAddress
);

async function castVote() {
  const accounts = await web3.eth.getAccounts();

  // sample encrypted vote (hex string)
  const encryptedVote =
    " 0x1234567890AbcdEF1234567890aBcdef12345678"; // dummy encrypted data

  await votingContract.methods
    .vote(encryptedVote, 1)
    .send({ from: accounts[0], gas: 300000 });

  console.log("✅ Vote sent to blockchain");
}

castVote();
