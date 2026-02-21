// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Voting {
    address public admin;
    bool public electionActive;

    struct Candidate {
        string name;
        uint voteCount;
    }

    Candidate[] public candidates;
    mapping(address => bool) public hasVoted;

    modifier onlyAdmin() {
        require(msg.sender == admin, "You are not admin");
        _;
    }

    modifier electionIsActive() {
        require(electionActive, "Election not active");
        _;
    }

    constructor(string[] memory _candidates) {
        admin = msg.sender;
        electionActive = false;

        for (uint i = 0; i < _candidates.length; i++) {
            candidates.push(Candidate({
                name: _candidates[i],
                voteCount: 0
            }));
        }
    }

    function startElection() public onlyAdmin {
        electionActive = true;
    }

    function stopElection() public onlyAdmin {
        electionActive = false;
    }

    function vote(uint _candidateId) public electionIsActive {
        require(!hasVoted[msg.sender], "Already voted");
        require(_candidateId < candidates.length, "Invalid candidate");

        candidates[_candidateId].voteCount++;
        hasVoted[msg.sender] = true;
    }

    function getCandidate(uint _id) public view returns (string memory, uint) {
        Candidate memory c = candidates[_id];
        return (c.name, c.voteCount);
    }

    function getCandidateCount() public view returns (uint) {
        return candidates.length;
    }
}
