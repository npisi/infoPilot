const express = require("express");
const upload = require("../middleware/uploadMiddlware");
const { uploadNotice } = require("../controller/noticeController");
const { verifyUserAuth } = require("../middleware/userAuth");

const router = express.Router();

router.post("/upload", verifyUserAuth, upload.single("document"), uploadNotice);

module.exports = router;
