const User = require("../model/userSchema");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const axios = require("axios");
const FacultyEmail = require("../model/facultyEmailSchema");


// 1. Manual Registration
const signup = async (req, res) => {
    try {
        const { fullName, emailId, password, collegeId, department } = req.body;

        if (!fullName || !fullName.trim() || !emailId || !emailId.trim() || !password) {
            return res.status(400).json({
                message: "Full name, email, and password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters long."
            });
        }

        const normalizedEmail = emailId.trim().toLowerCase();

        const existingUser = await User.findOne({ emailId: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        // Check whether email belongs to faculty
        const faculty = await FacultyEmail.findOne({
            emailId: normalizedEmail
        });

        // Automatically assign role
        const role = faculty ? "faculty" : "student";

        // Hash password
        const hashedPass = await bcrypt.hash(password, 11);

        // Create user
        const user = new User({
            fullName: fullName.trim(),
            emailId: normalizedEmail,
            password: hashedPass,
            collegeId: collegeId?.trim(),
            department: department?.trim(),
            role
        });

        await user.save();

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                fullName: user.fullName,
                emailId: user.emailId,
                role: user.role
            }
        });

    } catch (err) {
        console.error("Signup Error:", err.message);

        return res.status(500).json({
            message: "Registration failed"
        });
    }
};


// 2. Email & Password Login
const login = async (req, res) => {
  try {
    const { password, emailId } = req.body;
    const user = await User.findOne({ emailId: emailId });

    if (!user)
      return res.status(400).json({ error: "Email or Password is Incorrect" });

    if (!user.password)
      return res.status(400).json({ error: "Please sign in with Google or complete your password setup" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ error: "Email or Password is Incorrect" });


    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    });

    res.status(200).json({
      message: "Login Successfull",
      user: {
        id: user._id,
        name: user.fullName,
        role: user.role,
        department: user.department || "",
      },
    });
  } catch (err) {
    res.send(err.message);
  }
};



// 3. Google OAuth Login
const googleLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "No token Provided",
      });
    }
    //fetching user profile from google
    const googleRes = await axios.get(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const { email, name, sub: googleId, email_verified } = googleRes.data;

    if (!email_verified) {
      return res.status(400).json({
        success: false,
        message: "Email not verified by Google",
      });
    }
 
    const normalizedEmail = email.trim().toLowerCase();

    const faculty = await FacultyEmail.findOne({
      emailId: normalizedEmail
    });

    const role = faculty ? "faculty" : "student";


    let user = await User.findOne({ emailId: normalizedEmail });

    if (!user) {
      user = await User.create({
        fullName: name,
        emailId: normalizedEmail,
        googleId: googleId,
        role: role,
      });
    } else if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }

    const jwtToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.cookie("token", jwtToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });
    
    res.status(200).json({
      success: true,
      needsProfileCompletion: !user.collegeId || !user.department || !user.password,
      user: {
        id: user._id,
        name: user.fullName,
        email: user.emailId,
        role: user.role,
        collegeId: user.collegeId || "",
        department: user.department || "",
      },
    });
  } catch (err) {
    console.error("Google Auth Error:", err.message);
    res
      .status(500)
      .json({ success: false, message: "Google authentication failed" });
  }
};

// 4. Complete OAuth Profile (College ID, Department, Password)
const completeProfile = async (req, res) => {
  try {
    const { password, collegeId, department } = req.body;

    if (!collegeId || !collegeId.trim() || !department || !department.trim()) {
      return res.status(400).json({
        success: false,
        message: "College ID and Department are required.",
      });
    }

    const updateFields = {
      collegeId: collegeId.trim(),
      department: department.trim(),
    };

    if (!req.user.password) {
      if (!password || password.length < 6) {
        return res.status(400).json({
          success: false,
          message: "Password must be at least 6 characters long.",
        });
      }
      updateFields.password = await bcrypt.hash(password, 11);
    } else if (password && password.length >= 6) {
      updateFields.password = await bcrypt.hash(password, 11);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile completed successfully.",
      user: {
        id: updatedUser._id,
        name: updatedUser.fullName,
        email: updatedUser.emailId,
        role: updatedUser.role,
        collegeId: updatedUser.collegeId,
        department: updatedUser.department,
      },
    });
  } catch (err) {
    console.error("Complete Profile Error:", err.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update profile.",
    });
  }
};

// 5. Logout
const logout = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "None" : "Lax",
    });
    res.status(200).send("Logged Out Successfully");
  } catch (err) {
    res.status(500).send(err.message);
  }
}; 

module.exports = { signup, login, googleLogin, completeProfile, logout };
