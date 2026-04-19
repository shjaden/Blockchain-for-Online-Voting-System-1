let contract;
let account;

async function loadWeb3() {
  if (window.ethereum) {
    window.web3 = new Web3(window.ethereum);
    await window.ethereum.enable();
  }
}

async function loadContract() {
  const abi = [/* your contract ABI */];
  const address = "YOUR_CONTRACT_ADDRESS";

  contract = new web3.eth.Contract(abi, address);

  const accounts = await web3.eth.getAccounts();
  account = accounts[0];
}

async function loadCandidates() {
  const count = await contract.methods.candidateCount().call();
  const list = document.getElementById("candidateList");

  list.innerHTML = "";

  for (let i = 1; i <= count; i++) {
    const c = await contract.methods.candidates(i).call();

    list.innerHTML += `
      <div class="candidate">
        <h3>${c.name}</h3>
        <p>${c.bio}</p>
        <button onclick="vote(${c.id})">Vote</button>
      </div>
    `;
  }
}

async function vote(id) {
  await contract.methods.vote(id).send({ from: account });
  alert("Vote cast successfully!");

  loadResults();
}

let voteChart;

function initChart() {
  const ctx = document.getElementById("voteChart").getContext("2d");

  voteChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: [],
      datasets: [{
        label: "Votes",
        data: []
      }]
    }
  });
}

async function loadResults() {
  const result = await contract.methods.getResults().call();

  const labels = ["President", "Prime Minister", "Mayor"];
  const data = [
    result.presidentVotes,
    result.pmVotes,
    result.mayorVotes
  ];

  updateChart(labels, data);
}

function updateChart(labels, data) {
  voteChart.data.labels = labels;
  voteChart.data.datasets[0].data = data;
  voteChart.update();
}

window.onload = async () => {
  await loadWeb3();
  await loadContract();
  initChart();
  loadCandidates();
  loadResults(); // 🔥 ADD THIS
};
