const express = require("express");
const { signup, login, logout, googleLogin, completeProfile } = require("../controller/authController");
const { verifyUserAuth } = require("../middleware/userAuth");

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/google", googleLogin);
router.patch("/complete-profile", verifyUserAuth, completeProfile);

module.exports = router;
