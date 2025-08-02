const express = require("express")
const { signup, login, getUser, resetPassword, updateProfile } = require("../controllers/authController")
const { authMiddleware } = require("../middleware/authMiddleware")

const router = express.Router()

// Public routes
router.post("/signup", signup)
router.post("/login", login)
router.post("/reset-password", resetPassword)

// Private routes
router.get("/user", authMiddleware, getUser)
router.put("/profile", authMiddleware, updateProfile)

module.exports = router
