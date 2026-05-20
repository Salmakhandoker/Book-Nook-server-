const express = require("express");

const router = express.Router();

const {
  createBooking,
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

/*
|--------------------------------------------------------------------------
| BOOKING ROUTES
|--------------------------------------------------------------------------
*/

// CREATE BOOKING
router.post("/", createBooking);

// GET MY BOOKINGS
router.get("/my", getMyBookings);

// CANCEL BOOKING
router.patch("/:id/cancel", cancelBooking);

module.exports = router;