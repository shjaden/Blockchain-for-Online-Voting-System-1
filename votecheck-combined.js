function vote() {
    const dob = document.getElementById('dob').value;
    const voterId = document.getElementById('voterId').value;
    const selectedCandidate = document.getElementById('candidate').value;

    if (!dob || !voterId || !selectedCandidate) {
        alert('Please fill in all fields and select a candidate.');
        return;
    }

    // Age check
    if (!isEligible(dob)) {
        alert('You must be 18 or above to vote.');
        return;
    }

    // Voter ID check
    if (!isVoterIdValid(voterId)) {
        alert('Invalid Voter ID.');
        return;
    }

    // One-time vote check
    if (hasVoted(voterId)) {
        alert('You have already voted!');
        return;
    }

    // Mark as voted
    markVoted(voterId);

    // Record vote (dummy example)
    votes[selectedCandidate] = votes[selectedCandidate] ? votes[selectedCandidate]+1 : 1;
    alert(`You voted for ${selectedCandidate}`);

    // Update chart
    updateChart();
}
