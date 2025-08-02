const User = require('../models/User')
const { generateToken } = require('../utils/generateToken')


const signup = async (req, res) =>{
    try {
        const { username, email, password, firstName, lastName} = req.body

        //check if user already exists
        const existingUser = await User.findOne ({
            $or: [{email}, {username}],
        })

        if(existingUser){
            return res.status(400).json({
                success: false,
                message: existingUser.email === email 
                    ? "Email already registered" : "Username already taken",
            }
        )}

        // Create new user 
        const user = await User.create({
            username,
            email,
            password,
            firstName,
            lastName,
        })

        //Generate token
        const token = generateToken(user._id)

        //Update last login
        user.lastLogin = new Date()
        await user.save()

        res.status(201).json({
            success: true,
            message: "User registerd successfully",
            data:{
                user:{
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    fullName: user.fullName,
                    bio: user.bio,
                },
                token,
            },
        })

    } catch (error) {
        console.error("Signup error:", error)
        res.status(500).json({
        success: false,
        message: "Server error during registration",
    })
}
}

//Login user
const login = async (req, res) =>{
    try {
        const {email, password} = req.body

        //check if user exists
        const user = await User.findOne({email}).select("+password")

        if(!user){
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            })
        }

        //check if the account is active
        if(!user.isActive){
            return res.status(401).json({
                success: false,
                message: "Account is deactivated"
            })
        } 

        //check password
        const isPasswordValid = await user.comparePassword(password)

        if(!isPasswordValid){
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            })
        }

        //Generate token
        const token = generateToken(user._id)

        //update last login
        user.lastLogin = new Date()
        await user.save()

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                user:{
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    fullName: user.fullName,
                    bio: user.bio,
                },
                token,
            },
        })
    } catch (error) {
        console.error("Login error:", error)
        res.status(500).json({
        success: false,
        message: "Server error during login",
    })
  }
}


//Get current user

const getUser = async (req, res) =>{
    try {
        const user = await User.findById(req.user._id)

        res.status(200).json({
            success: true,
            data: {
                user:{
                    id: user._id,
                    username: user.username,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    fullName: user.fullName,
                    bio: user.bio,
                    lastLogin: user.lastLogin,
                },
            },
        })
    } catch (error) {
        console.error("Get user error:", error)
        res.status(500).json({
            success: false,
            message: "Server error fetching user data", 
        })
    }
}

//reset password 
const resetPassword = async (req, res) => {
  try {
    const { email } = req.body

    // Check if user exists
    const user = await User.findOne({ email })

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found with this email",
      })
    }

    res.status(200).json({
      success: true,
      message: "Password reset instructions sent to your email",
    })
  } catch (error) {
    console.error("Reset password error:", error)
    res.status(500).json({
      success: false,
      message: "Server error during password reset",
    })
  }
}


//update user profile
const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName, bio, avatar } = req.body

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        firstName,
        lastName,
        bio,
        avatar,
      },
      {
        new: true,
        runValidators: true,
      },
    )

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          fullName: user.fullName,
          avatar: user.avatar,
          bio: user.bio,
        },
      },
    })
  } catch (error) {
    console.error("Update profile error:", error)
    res.status(500).json({
      success: false,
      message: "Server error updating profile",
    })
  }
}


module.exports = {
    signup,
    login, 
    getUser,
    resetPassword,
    updateProfile,
}