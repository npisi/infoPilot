const express = require("express");
const upload = require("../middleware/uploadMiddlware");
const {
  uploadNotice,
  getNotice,
  getNoticeFile,
  getAllNotices,
  updateNotice,
  deleteNotice,
  getNoticeReport,
} = require("../controller/noticeController");
const { verifyUserAuth, authorizeRoles } = require("../middleware/userAuth");

const router = express.Router();

router.post(
  "/upload",
  verifyUserAuth,
  authorizeRoles("faculty", "admin"),
  upload.single("document"),
  uploadNotice
);
router.get("/report", verifyUserAuth, authorizeRoles("faculty", "admin"), getNoticeReport);
router.get("/", verifyUserAuth, getAllNotices);
router.get("/:id/file", verifyUserAuth, getNoticeFile);
router.get("/:id", verifyUserAuth, getNotice);
router.patch("/:id", verifyUserAuth, authorizeRoles("faculty", "admin"), updateNotice);
router.delete("/:id", verifyUserAuth, authorizeRoles("faculty", "admin"), deleteNotice);

module.exports = router;
