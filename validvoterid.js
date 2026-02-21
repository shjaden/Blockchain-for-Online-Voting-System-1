const validVoterIds = ['123456789012','345678901234','567890123456'];

function isVoterIdValid(voterId) {
    return validVoterIds.includes(voterId);
}
