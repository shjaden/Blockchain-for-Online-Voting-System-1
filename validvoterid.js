const client = require("../database");

async function validVoterId(req, res, next) {
    const { voter_id } = req.body;

    if (!voter_id) {
        return res.status(400).json({ message: "Voter ID required" });
    }

    try {
        const result = await client.query(
            "SELECT * FROM voters WHERE voter_id = $1",
            [voter_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Voter ID not registered. You cannot vote."
            });
        }

        req.voter = result.rows[0];
        next();

    } catch (err) {
        return res.status(500).json({ message: "Server error" });
    }
}

module.exports = validVoterId;