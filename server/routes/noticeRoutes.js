const express = require("express");
const upload = require("../middleware/uploadMiddlware");
const {
  uploadNotice,
  getNotice,
  getAllNotices,
  updateNotice,
  deleteNotice,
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
router.get("/", verifyUserAuth, getAllNotices);
router.get("/:id", verifyUserAuth, getNotice);
router.patch("/:id", verifyUserAuth, authorizeRoles("faculty", "admin"), updateNotice);
router.delete("/:id", verifyUserAuth, authorizeRoles("faculty", "admin"), deleteNotice);

module.exports = router;
