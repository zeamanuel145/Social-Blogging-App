const {body, validationResult} = require('express-validator')

// Validation middleware to check for errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    })
  }
  next()
}

// User registration validation
const validateRegistration = [
  body("username")
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage("Username must be between 3 and 30 characters")
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage("Username can only contain letters, numbers, and underscores"),

  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),

  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 6 characters long")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage("Password must contain at least one uppercase letter, one lowercase letter, and one number"),

  body("firstName")
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("First name is required and must not exceed 50 characters"),

  body("lastName")
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage("Last name is required and must not exceed 50 characters"),

  handleValidationErrors,
]

// User login validation
const validateLogin = [
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),

  body("password").notEmpty().withMessage("Password is required"),

  handleValidationErrors,
]
// Post creation validation
const validatePost = [
  body("title")
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage("Title is required and must not exceed 200 characters"),

  body("content").trim().isLength({ min: 10 }).withMessage("Content must be at least 10 characters long"),

  body("summary").optional().trim().isLength({ max: 300 }).withMessage("Summary must not exceed 300 characters"),

  body("category")
    .optional()
    .isIn(["Technology", "Lifestyle", "Travel", "Food", "Health", "Business", "Other"])
    .withMessage("Invalid category"),

  body("tags").optional().isArray().withMessage("Tags must be an array"),

  handleValidationErrors,
]

// Comment validation
const validateComment = [
  body("content")
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage("Comment content is required and must not exceed 1000 characters"),

  handleValidationErrors,
]

module.exports = {
  validateRegistration,
  validateLogin,
  validatePost,
  validateComment,
  handleValidationErrors,
}