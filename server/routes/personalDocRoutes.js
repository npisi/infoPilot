const express = require("express");
const upload = require("../middleware/uploadMiddlware");
const {
  uploadPersonalDoc,
  getPersonalDocs,
  updatePersonalDoc,
  deletePersonalDoc,
  getPersonalDocFile,
} = require("../controller/personalDocController");
const { verifyUserAuth, authorizeRoles } = require("../middleware/userAuth");

const router = express.Router();

router.use(verifyUserAuth, authorizeRoles("student"));

router.post("/upload", upload.single("document"), uploadPersonalDoc);
router.get("/", getPersonalDocs);
router.get("/:id/file", getPersonalDocFile);
router.patch("/:id", updatePersonalDoc);
router.delete("/:id", deletePersonalDoc);

module.exports = router;
