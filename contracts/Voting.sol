// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Voting {

    address public admin;
    bool public electionActive;

    struct Candidate {
        string name;
        string party;
        uint voteCount;
    }

    Candidate[] public candidates;
    mapping(address => bool) public hasVoted;

    constructor() {
        admin = msg.sender;
        electionActive = false; // IMPORTANT FIX

        candidates.push(Candidate("Sapna Thapa", "Democratic", 0));
        candidates.push(Candidate("Sajan Shrestha", "Republican", 0));
        candidates.push(Candidate("Alex Sharma", "Progressive", 0));
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    function startElection() public onlyAdmin {
        electionActive = true;
    }

    function stopElection() public onlyAdmin {
        electionActive = false;
    }

    function addCandidate(string memory _name, string memory _party) public onlyAdmin {
        candidates.push(Candidate(_name, _party, 0));
    }

   function removeCandidate(uint index) public {
    require(msg.sender == admin, "Only admin");

    require(index < candidates.length, "Invalid index");

    for(uint i = index; i < candidates.length - 1; i++){
        candidates[i] = candidates[i + 1];
    }

    candidates.pop();
}

    function castVote(bytes32, bytes32, bytes32) public {
        require(electionActive, "Election not active");
        require(!hasVoted[msg.sender], "Already voted");

        hasVoted[msg.sender] = true;
    }

    function getCandidates() public view returns (Candidate[] memory) {
    return candidates;
    }
}