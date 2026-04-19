function calculateAge(dob) {
    const birth = new Date(dob);
    const today = new Date();

    let age = today.getFullYear() - birth.getFullYear();
    let monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }

    return age;
}

function ageVerification(req, res, next) {
    const { dob } = req.body;

    if (!dob) {
        return res.status(400).json({ message: "DOB is required" });
    }

    const age = calculateAge(dob);

    if (age < 18) {
        return res.status(403).json({
            message: "You must be 18+ to register or vote"
        });
    }

    req.age = age;
    next();
}

module.exports = ageVerification;