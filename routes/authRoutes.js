const express = require("express");

const router = express.Router();

const {
  signup,
  signin,
  logout,
} = require("../controllers/authController");

/*
|--------------------------------------------------------------------------
| AUTH ROUTES
|--------------------------------------------------------------------------
*/

// REGISTER
router.post("/signup", signup);

// LOGIN
router.post("/signin", signin);

// LOGOUT
router.post("/logout", logout);

module.exports = router;