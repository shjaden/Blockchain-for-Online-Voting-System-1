const client = require("../database");

async function oneTimeVote(req, res, next) {
    const { voter_id } = req.body;

    try {
        const result = await client.query(
            "SELECT has_voted FROM voters WHERE voter_id = $1",
            [voter_id]
        );

        if (result.rows[0].has_voted) {
            return res.status(403).json({
                message: "You have already voted. Double voting is not allowed."
            });
        }

        next();

    } catch (err) {
        return res.status(500).json({ message: "Server error" });
    }
}

module.exports = oneTimeVote;