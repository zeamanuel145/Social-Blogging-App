const jwt = require('jsonwebtoken')

const generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.ACCESS_TOKEN_SECRET,{
        expiresIn: process.env.JWT_EXPIRE || "7d",
    }
)
}

const verifyToken = (token) => {
    return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
}

module.exports = {
    generateToken,
    verifyToken
}