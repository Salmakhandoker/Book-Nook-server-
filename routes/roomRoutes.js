const express = require("express");
const router = express.Router();

const {
  getAllRooms,
  getSingleRoom,
  addRoom,
  updateRoom,
  deleteRoom,
  getMyRooms,
} = require("../controllers/roomController");

// const verifyToken = require("../middleware/verifyToken");

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES
|--------------------------------------------------------------------------
*/

// Get all rooms (public)
router.get("/", getAllRooms);

// Get single room (public)
router.get("/:id", getSingleRoom);

/*
|--------------------------------------------------------------------------
| PRIVATE ROUTES
|--------------------------------------------------------------------------
*/

// Create room (logged-in user becomes owner)
router.post("/",  addRoom);

// Get my rooms (only logged-in user)
router.get("/my/:email",  getMyRooms);

// Update room (owner only check inside controller)
router.patch("/:id",  updateRoom);

// Delete room (owner only check inside controller)
router.delete("/:id", deleteRoom);

module.exports = router;