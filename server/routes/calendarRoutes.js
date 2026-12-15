const express = require("express");
const { syncToGoogleCalendar } = require("../controller/calendarController");
const { verifyUserAuth } = require("../middleware/userAuth");

const router = express.Router();

router.post("/sync", verifyUserAuth, syncToGoogleCalendar);

module.exports = router;
