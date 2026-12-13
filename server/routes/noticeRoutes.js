const express = require("express");
const upload = require("../middleware/uploadMiddlware");
const {
  uploadNotice,
  getNotice,
  getAllNotices,
  updateNotice,
} = require("../controller/noticeController");
const { verifyUserAuth } = require("../middleware/userAuth");

const router = express.Router();

router.post("/upload", verifyUserAuth, upload.single("document"), uploadNotice);
router.get("/", verifyUserAuth, getAllNotices);
router.get("/:id", verifyUserAuth, getNotice);
router.patch("/:id", verifyUserAuth, updateNotice);

module.exports = router;
