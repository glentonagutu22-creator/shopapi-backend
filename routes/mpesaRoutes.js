const express = require("express");
const router = express.Router();

const {
  getAccessToken,
  stkPush,
  mpesaCallback,
} = require("../controllers/mpesaController");

router.get("/token", getAccessToken);
router.post("/stkpush", stkPush);
router.post("/callback", mpesaCallback);

module.exports = router;